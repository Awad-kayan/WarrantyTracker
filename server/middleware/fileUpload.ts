import multer from 'multer';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

// File upload configuration
interface FileUploadConfig {
  maxFileSize: number;
  allowedMimeTypes: string[];
  uploadDir: string;
  enableCompression: boolean;
  enableChunkedUpload: boolean;
  chunkSize: number;
}

// Chunk upload tracking
interface ChunkUpload {
  id: string;
  filename: string;
  totalChunks: number;
  uploadedChunks: Set<number>;
  chunks: Buffer[];
  createdAt: Date;
  lastUpdated: Date;
}

class FileUploadManager {
  private config: FileUploadConfig;
  private chunkUploads: Map<string, ChunkUpload> = new Map();
  private cleanupInterval: NodeJS.Timer;

  constructor(config?: Partial<FileUploadConfig>) {
    this.config = {
      maxFileSize: 10 * 1024 * 1024, // 10MB
      allowedMimeTypes: [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/plain',
        'text/csv',
      ],
      uploadDir: path.join(process.cwd(), 'uploads'),
      enableCompression: true,
      enableChunkedUpload: true,
      chunkSize: 1024 * 1024, // 1MB chunks
      ...config,
    };

    this.ensureUploadDir();
    this.startCleanupTimer();
  }

  // Ensure upload directory exists
  private ensureUploadDir(): void {
    if (!fs.existsSync(this.config.uploadDir)) {
      fs.mkdirSync(this.config.uploadDir, { recursive: true });
      logger.info('Upload directory created', { dir: this.config.uploadDir });
    }
  }

  // Start cleanup timer for chunk uploads
  private startCleanupTimer(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredChunks();
    }, 5 * 60 * 1000); // 5 minutes
  }

  // Clean up expired chunk uploads
  private cleanupExpiredChunks(): void {
    const now = new Date();
    const expiredUploads: string[] = [];

    for (const [id, upload] of this.chunkUploads.entries()) {
      const timeSinceUpdate = now.getTime() - upload.lastUpdated.getTime();
      if (timeSinceUpdate > 30 * 60 * 1000) { // 30 minutes
        expiredUploads.push(id);
      }
    }

    expiredUploads.forEach(id => {
      this.chunkUploads.delete(id);
      logger.debug('Expired chunk upload cleaned up', { uploadId: id });
    });

    if (expiredUploads.length > 0) {
      logger.info('Chunk upload cleanup completed', { count: expiredUploads.length });
    }
  }

  // Create multer configuration
  private createMulterConfig(): multer.Options {
    return {
      storage: multer.memoryStorage(),
      limits: {
        fileSize: this.config.maxFileSize,
        files: 5, // Maximum 5 files per request
      },
      fileFilter: (req, file, cb) => {
        if (this.config.allowedMimeTypes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error(`File type not allowed: ${file.mimetype}`));
        }
      },
    };
  }

  // Get multer middleware
  getMulterMiddleware(): multer.Multer {
    return multer(this.createMulterConfig());
  }

  // Compress image if needed
  async compressImage(buffer: Buffer, mimetype: string): Promise<Buffer> {
    if (!this.config.enableCompression || !mimetype.startsWith('image/')) {
      return buffer;
    }

    try {
      const image = sharp(buffer);
      const metadata = await image.metadata();
      
      // Only compress if image is larger than 1MB
      if (buffer.length < 1024 * 1024) {
        return buffer;
      }

      let compressed = image;

      // Resize if too large
      if (metadata.width && metadata.width > 1920) {
        compressed = compressed.resize(1920, null, {
          withoutEnlargement: true,
        });
      }

      // Compress based on format
      switch (mimetype) {
        case 'image/jpeg':
          compressed = compressed.jpeg({ quality: 80 });
          break;
        case 'image/png':
          compressed = compressed.png({ compressionLevel: 8 });
          break;
        case 'image/webp':
          compressed = compressed.webp({ quality: 80 });
          break;
        default:
          // For other formats, convert to JPEG
          compressed = compressed.jpeg({ quality: 80 });
      }

      const compressedBuffer = await compressed.toBuffer();
      
      logger.debug('Image compressed', {
        originalSize: buffer.length,
        compressedSize: compressedBuffer.length,
        reduction: ((buffer.length - compressedBuffer.length) / buffer.length * 100).toFixed(1) + '%',
      });

      return compressedBuffer;
    } catch (error) {
      logger.error('Image compression failed', { error: error.message });
      return buffer;
    }
  }

  // Save file to disk
  async saveFile(buffer: Buffer, filename: string, mimetype: string): Promise<string> {
    try {
      // Generate unique filename
      const ext = path.extname(filename);
      const basename = path.basename(filename, ext);
      const uniqueFilename = `${basename}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}${ext}`;
      const filePath = path.join(this.config.uploadDir, uniqueFilename);

      // Compress image if needed
      const processedBuffer = await this.compressImage(buffer, mimetype);

      // Save to disk
      fs.writeFileSync(filePath, processedBuffer);

      logger.info('File saved successfully', {
        filename: uniqueFilename,
        size: processedBuffer.length,
        path: filePath,
      });

      return uniqueFilename;
    } catch (error) {
      logger.error('File save failed', { filename, error: error.message });
      throw error;
    }
  }

  // Initialize chunked upload
  initChunkedUpload(filename: string, totalChunks: number): string {
    const uploadId = `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const chunkUpload: ChunkUpload = {
      id: uploadId,
      filename,
      totalChunks,
      uploadedChunks: new Set(),
      chunks: new Array(totalChunks).fill(null),
      createdAt: new Date(),
      lastUpdated: new Date(),
    };

    this.chunkUploads.set(uploadId, chunkUpload);

    logger.info('Chunked upload initialized', {
      uploadId,
      filename,
      totalChunks,
    });

    return uploadId;
  }

  // Upload chunk
  async uploadChunk(uploadId: string, chunkIndex: number, chunkData: Buffer): Promise<{
    success: boolean;
    progress: number;
    completed: boolean;
    filename?: string;
  }> {
    const upload = this.chunkUploads.get(uploadId);
    if (!upload) {
      throw new Error('Upload session not found');
    }

    // Validate chunk index
    if (chunkIndex < 0 || chunkIndex >= upload.totalChunks) {
      throw new Error('Invalid chunk index');
    }

    // Store chunk
    upload.chunks[chunkIndex] = chunkData;
    upload.uploadedChunks.add(chunkIndex);
    upload.lastUpdated = new Date();

    const progress = (upload.uploadedChunks.size / upload.totalChunks) * 100;
    const completed = upload.uploadedChunks.size === upload.totalChunks;

    logger.debug('Chunk uploaded', {
      uploadId,
      chunkIndex,
      progress: progress.toFixed(1) + '%',
      completed,
    });

    let filename: string | undefined;

    if (completed) {
      try {
        // Combine all chunks
        const combinedBuffer = Buffer.concat(upload.chunks);
        
        // Save the complete file
        filename = await this.saveFile(combinedBuffer, upload.filename, 'application/octet-stream');
        
        // Clean up
        this.chunkUploads.delete(uploadId);

        logger.info('Chunked upload completed', {
          uploadId,
          filename,
          totalSize: combinedBuffer.length,
        });
      } catch (error) {
        logger.error('Chunked upload completion failed', {
          uploadId,
          error: error.message,
        });
        throw error;
      }
    }

    return {
      success: true,
      progress,
      completed,
      filename,
    };
  }

  // Get upload progress
  getUploadProgress(uploadId: string): { progress: number; completed: boolean } {
    const upload = this.chunkUploads.get(uploadId);
    if (!upload) {
      return { progress: 0, completed: false };
    }

    const progress = (upload.uploadedChunks.size / upload.totalChunks) * 100;
    const completed = upload.uploadedChunks.size === upload.totalChunks;

    return { progress, completed };
  }

  // Cancel chunked upload
  cancelChunkedUpload(uploadId: string): boolean {
    const deleted = this.chunkUploads.delete(uploadId);
    if (deleted) {
      logger.info('Chunked upload cancelled', { uploadId });
    }
    return deleted;
  }

  // Get file info
  getFileInfo(filename: string): {
    exists: boolean;
    size?: number;
    path?: string;
    mimetype?: string;
  } {
    const filePath = path.join(this.config.uploadDir, filename);
    
    if (!fs.existsSync(filePath)) {
      return { exists: false };
    }

    const stats = fs.statSync(filePath);
    const ext = path.extname(filename).toLowerCase();
    
    // Simple mimetype detection
    const mimetypes: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.xls': 'application/vnd.ms-excel',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.txt': 'text/plain',
      '.csv': 'text/csv',
    };

    return {
      exists: true,
      size: stats.size,
      path: filePath,
      mimetype: mimetypes[ext] || 'application/octet-stream',
    };
  }

  // Delete file
  deleteFile(filename: string): boolean {
    const filePath = path.join(this.config.uploadDir, filename);
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      logger.info('File deleted', { filename, path: filePath });
      return true;
    }
    
    return false;
  }

  // Get upload statistics
  getUploadStats(): {
    totalFiles: number;
    totalSize: number;
    activeChunkedUploads: number;
    uploadDir: string;
    maxFileSize: number;
  } {
    const files = fs.readdirSync(this.config.uploadDir);
    let totalSize = 0;

    files.forEach(file => {
      const filePath = path.join(this.config.uploadDir, file);
      const stats = fs.statSync(filePath);
      totalSize += stats.size;
    });

    return {
      totalFiles: files.length,
      totalSize,
      activeChunkedUploads: this.chunkUploads.size,
      uploadDir: this.config.uploadDir,
      maxFileSize: this.config.maxFileSize,
    };
  }

  // Cleanup resources
  cleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.chunkUploads.clear();
  }
}

// Create singleton instance
export const fileUploadManager = new FileUploadManager();

// Middleware for single file upload
export const uploadSingle = (fieldName: string) => {
  return fileUploadManager.getMulterMiddleware().single(fieldName);
};

// Middleware for multiple file upload
export const uploadMultiple = (fieldName: string, maxCount: number = 5) => {
  return fileUploadManager.getMulterMiddleware().array(fieldName, maxCount);
};

// Middleware for processing uploaded files
export const processUploadedFile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (req.file) {
      // Process single file
      const filename = await fileUploadManager.saveFile(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );
      
      (req as any).processedFile = {
        filename,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      };
    }

    if (req.files && Array.isArray(req.files)) {
      // Process multiple files
      const processedFiles = await Promise.all(
        req.files.map(async (file: Express.Multer.File) => {
          const filename = await fileUploadManager.saveFile(
            file.buffer,
            file.originalname,
            file.mimetype
          );
          
          return {
            filename,
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
          };
        })
      );
      
      (req as any).processedFiles = processedFiles;
    }

    next();
  } catch (error) {
    logger.error('File processing failed', { error: error.message });
    res.status(400).json({ 
      success: false, 
      message: 'File processing failed',
      error: error.message 
    });
  }
};

// Error handler middleware
export const handleUploadError = (error: any, req: Request, res: Response, next: NextFunction) => {
  if (error instanceof multer.MulterError) {
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        return res.status(400).json({
          success: false,
          message: 'File too large',
          maxSize: fileUploadManager['config'].maxFileSize,
        });
      case 'LIMIT_FILE_COUNT':
        return res.status(400).json({
          success: false,
          message: 'Too many files',
          maxFiles: 5,
        });
      case 'LIMIT_UNEXPECTED_FILE':
        return res.status(400).json({
          success: false,
          message: 'Unexpected file field',
        });
      default:
        return res.status(400).json({
          success: false,
          message: 'Upload error',
          error: error.message,
        });
    }
  }

  if (error.message.includes('File type not allowed')) {
    return res.status(400).json({
      success: false,
      message: 'File type not allowed',
      allowedTypes: fileUploadManager['config'].allowedMimeTypes,
    });
  }

  next(error);
};

export { fileUploadManager, FileUploadManager };