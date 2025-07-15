import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  MessageSquare, 
  Plus, 
  Edit, 
  Trash2, 
  Upload, 
  FileText,
  Download,
  User,
  Clock,
  AlertTriangle,
  Info,
  CheckCircle
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { insertInternalNoteSchema } from "@shared/schema";

interface InternalNotesProps {
  deviceId: number;
}

interface InternalNote {
  id: number;
  deviceId: number;
  content: string;
  priority?: "high" | "medium" | "low";
  attachmentUrl?: string;
  attachmentType?: string;
  attachmentName?: string;
  createdById: string;
  createdAt: string;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  };
}

export function InternalNotes({ deviceId }: InternalNotesProps) {
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [editingNote, setEditingNote] = useState<InternalNote | null>(null);
  const [newNote, setNewNote] = useState({
    content: "",
    priority: "",
    attachmentUrl: "",
    attachmentType: "",
    attachmentName: "",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: notes = [], isLoading, error } = useQuery<InternalNote[]>({
    queryKey: [`/api/devices/${deviceId}/internal-notes`],
  });

  const createNoteMutation = useMutation({
    mutationFn: async (noteData: any) => {
      await apiRequest("POST", `/api/devices/${deviceId}/internal-notes`, noteData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/devices/${deviceId}/internal-notes`] });
      setNewNote({ content: "", priority: "", attachmentUrl: "", attachmentType: "", attachmentName: "" });
      setSelectedFile(null);
      setIsAddingNote(false);
      toast({
        title: "Success",
        description: "Internal note added successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add internal note",
        variant: "destructive",
      });
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: async ({ id, noteData }: { id: number; noteData: any }) => {
      await apiRequest("PUT", `/api/internal-notes/${id}`, noteData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/devices/${deviceId}/internal-notes`] });
      setEditingNote(null);
      toast({
        title: "Success",
        description: "Internal note updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update internal note",
        variant: "destructive",
      });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/internal-notes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/devices/${deviceId}/internal-notes`] });
      toast({
        title: "Success",
        description: "Internal note deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete internal note",
        variant: "destructive",
      });
    },
  });

  const handleAddNote = () => {
    if (!newNote.content.trim()) {
      toast({
        title: "Error",
        description: "Please enter note content",
        variant: "destructive",
      });
      return;
    }

    const noteData = {
      content: newNote.content,
      priority: newNote.priority || undefined,
      attachmentUrl: newNote.attachmentUrl || undefined,
      attachmentType: newNote.attachmentType || undefined,
      attachmentName: newNote.attachmentName || undefined,
    };

    createNoteMutation.mutate(noteData);
  };

  const handleUpdateNote = () => {
    if (!editingNote) return;

    updateNoteMutation.mutate({
      id: editingNote.id,
      noteData: {
        content: editingNote.content,
        priority: editingNote.priority || undefined,
        attachmentUrl: editingNote.attachmentUrl || undefined,
        attachmentType: editingNote.attachmentType || undefined,
        attachmentName: editingNote.attachmentName || undefined,
      },
    });
  };

  const handleDeleteNote = (id: number) => {
    if (confirm("Are you sure you want to delete this internal note?")) {
      deleteNoteMutation.mutate(id);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: "Error",
          description: "Only PDF, JPG, and PNG files are allowed",
          variant: "destructive",
        });
        return;
      }

      // Validate file size (10MB limit)
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        toast({
          title: "Error",
          description: "File size must be less than 10MB",
          variant: "destructive",
        });
        return;
      }

      setSelectedFile(file);
      setNewNote(prev => ({
        ...prev,
        attachmentName: file.name,
        attachmentType: file.type,
        attachmentUrl: URL.createObjectURL(file), // Temporary URL for preview
      }));
    }
  };

  const getPriorityIcon = (priority?: string) => {
    switch (priority) {
      case "high":
        return <AlertTriangle className="h-4 w-4" />;
      case "medium":
        return <Info className="h-4 w-4" />;
      case "low":
        return <CheckCircle className="h-4 w-4" />;
      default:
        return null;
    }
  };

  const getPriorityBadge = (priority?: string) => {
    switch (priority) {
      case "high":
        return <Badge variant="destructive" className="text-xs">High Priority</Badge>;
      case "medium":
        return <Badge variant="outline" className="text-xs bg-yellow-100 text-yellow-800 border-yellow-300">Medium Priority</Badge>;
      case "low":
        return <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">Low Priority</Badge>;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Internal Notes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-sm text-gray-600">Loading internal notes...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Internal Notes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-sm text-red-600">Error loading internal notes</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Internal Notes
            <Badge variant="secondary" className="text-xs">
              {notes.length} note{notes.length !== 1 ? 's' : ''}
            </Badge>
          </div>
          <Button
            onClick={() => setIsAddingNote(true)}
            disabled={isAddingNote}
            size="sm"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Note
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Add Note Form */}
        {isAddingNote && (
          <Card className="mb-4 border-2 border-blue-200 bg-blue-50">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Add Internal Note</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="note-content">Content *</Label>
                <Textarea
                  id="note-content"
                  value={newNote.content}
                  onChange={(e) => setNewNote(prev => ({ ...prev, content: e.target.value }))}
                  placeholder="Enter your internal note here..."
                  className="min-h-[100px]"
                />
              </div>
              
              <div>
                <Label htmlFor="note-priority">Priority (Optional)</Label>
                <Select onValueChange={(value) => setNewNote(prev => ({ ...prev, priority: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">High Priority</SelectItem>
                    <SelectItem value="medium">Medium Priority</SelectItem>
                    <SelectItem value="low">Low Priority</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="note-attachment">File Attachment (Optional)</Label>
                <Input
                  id="note-attachment"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="cursor-pointer"
                />
                {selectedFile && (
                  <p className="text-sm text-gray-600 mt-2">
                    Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <Button 
                  onClick={handleAddNote}
                  disabled={createNoteMutation.isPending}
                >
                  {createNoteMutation.isPending ? "Adding..." : "Add Note"}
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => {
                    setIsAddingNote(false);
                    setNewNote({ content: "", priority: "", attachmentUrl: "", attachmentType: "", attachmentName: "" });
                    setSelectedFile(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Notes List */}
        <ScrollArea className="h-[400px]">
          <div className="space-y-4">
            {notes.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No internal notes yet</p>
                <p className="text-sm text-gray-400">Add a note to start internal communication</p>
              </div>
            ) : (
              notes.map((note) => (
                <Card key={note.id} className="border-l-4 border-l-blue-500">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-gray-500" />
                        <span className="font-medium text-sm">
                          {note.createdBy.firstName} {note.createdBy.lastName}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {note.createdBy.role}
                        </Badge>
                        {note.priority && getPriorityBadge(note.priority)}
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Clock className="h-3 w-3" />
                          {formatDistanceToNow(new Date(note.createdAt), { addSuffix: true })}
                        </div>
                        <div className="flex gap-1">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => setEditingNote(note)}
                            className="h-8 w-8 p-0"
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDeleteNote(note.id)}
                            className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    
                    <div className="pl-6">
                      {editingNote?.id === note.id ? (
                        // Edit form
                        <div className="space-y-3">
                          <Textarea
                            value={editingNote.content}
                            onChange={(e) => setEditingNote(prev => prev ? { ...prev, content: e.target.value } : null)}
                            placeholder="Edit note content..."
                            className="min-h-[80px]"
                          />
                          
                          <Select 
                            value={editingNote.priority || "low"} 
                            onValueChange={(value) => setEditingNote(prev => prev ? { ...prev, priority: value as "high" | "medium" | "low" } : null)}
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue placeholder="Priority" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="high">High Priority</SelectItem>
                              <SelectItem value="medium">Medium Priority</SelectItem>
                              <SelectItem value="low">Low Priority</SelectItem>
                            </SelectContent>
                          </Select>

                          <div className="flex gap-2">
                            <Button 
                              size="sm"
                              onClick={handleUpdateNote}
                              disabled={updateNoteMutation.isPending}
                            >
                              {updateNoteMutation.isPending ? "Saving..." : "Save"}
                            </Button>
                            <Button 
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingNote(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        // Display mode
                        <div>
                          <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                          
                          {note.attachmentUrl && (
                            <div className="mt-2 flex items-center gap-2 text-sm text-blue-600">
                              <FileText className="h-4 w-4" />
                              <a 
                                href={note.attachmentUrl} 
                                download={note.attachmentName}
                                className="hover:underline"
                              >
                                <Download className="h-3 w-3 inline mr-1" />
                                {note.attachmentName || "Download Attachment"}
                              </a>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}