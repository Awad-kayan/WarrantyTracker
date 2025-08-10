import { db } from './db';
import { devices, customers, vendors } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export interface TrackingInfo {
  device: {
    id: number;
    serialNumber: string;
    brand: string;
    model: string;
    issueDescription: string;
    status: string;
    receivedDate: string | null;
    estimatedCompletion: string | null;
  };
  customer: {
    name: string;
    phone: string;
    email: string;
  };
  vendor: {
    name: string;
    address: string;
  } | null;
  timeline: {
    step: string;
    date: string | null;
    completed: boolean;
    description: string;
  }[];
  statusMessage: string;
  nextStep: string;
  estimatedDays: number;
}

class CustomerTrackingService {
  
  async getTrackingInfo(serialNumber: string): Promise<TrackingInfo | null> {
    try {
      // Get device with customer and vendor data
      const deviceData = await db.select({
        device: devices,
        customer: customers,
        vendor: vendors
      })
      .from(devices)
      .leftJoin(customers, eq(devices.customerId, customers.id))
      .leftJoin(vendors, eq(devices.vendorId, vendors.id))
      .where(eq(devices.serialNumber, serialNumber));

      if (!deviceData.length || !deviceData[0].device) {
        return null;
      }

      const { device, customer, vendor } = deviceData[0];

      if (!customer) {
        throw new Error('Customer data not found');
      }

      // Generate timeline based on device status
      const timeline = this.generateTimeline(device);
      
      // Generate status message in Arabic
      const statusMessage = this.getStatusMessage(device.status);
      
      // Get next step and estimated days
      const { nextStep, estimatedDays } = this.getNextStepInfo(device.status);

      return {
        device: {
          id: device.id,
          serialNumber: device.serialNumber,
          brand: device.brand,
          model: device.model,
          issueDescription: device.issueDescription,
          status: device.status,
          receivedDate: device.receivedDate?.toISOString() || null,
          estimatedCompletion: device.estimatedCompletion?.toISOString() || null,
        },
        customer: {
          name: customer.name,
          phone: customer.phone,
          email: customer.email || '',
        },
        vendor: vendor ? {
          name: vendor.name,
          address: vendor.address || '',
        } : null,
        timeline,
        statusMessage,
        nextStep,
        estimatedDays
      };
    } catch (error) {
      console.error('Error getting tracking info:', error);
      return null;
    }
  }

  async getCustomerDevices(phone: string): Promise<any[]> {
    try {
      const customerDevices = await db.select({
        device: devices,
        customer: customers
      })
      .from(devices)
      .leftJoin(customers, eq(devices.customerId, customers.id))
      .where(eq(customers.phone, phone));

      return customerDevices.map(({ device, customer }) => ({
        id: device.id,
        serialNumber: device.serialNumber,
        brand: device.brand,
        model: device.model,
        status: device.status,
        statusMessage: this.getStatusMessage(device.status),
        receivedDate: device.receivedDate?.toISOString() || null,
      }));
    } catch (error) {
      console.error('Error getting customer devices:', error);
      return [];
    }
  }

  async generateTrackingLink(deviceId: number): Promise<string> {
    try {
      const device = await db.select()
        .from(devices)
        .where(eq(devices.id, deviceId));

      if (!device.length) {
        throw new Error('Device not found');
      }

      // Generate a public tracking link
      const baseUrl = process.env.PUBLIC_URL || 'http://localhost:5000';
      return `${baseUrl}/public/track?serial=${device[0].serialNumber}`;
    } catch (error) {
      console.error('Error generating tracking link:', error);
      throw error;
    }
  }

  private generateTimeline(device: any) {
    const timeline = [
      {
        step: 'استلام الجهاز',
        date: device.receivedDate?.toISOString() || null,
        completed: ['received_from_customer', 'sent_to_vendor', 'received_from_vendor', 'delivered_to_customer'].includes(device.status),
        description: 'تم استلام الجهاز من العميل وتسجيله في النظام'
      },
      {
        step: 'إرسال للمورد',
        date: device.sentToVendorDate?.toISOString() || null,
        completed: ['sent_to_vendor', 'received_from_vendor', 'delivered_to_customer'].includes(device.status),
        description: 'تم إرسال الجهاز للمورد المختص للفحص والإصلاح'
      },
      {
        step: 'استلام من المورد',
        date: device.receivedFromVendorDate?.toISOString() || null,
        completed: ['received_from_vendor', 'delivered_to_customer'].includes(device.status),
        description: 'تم استلام الجهاز من المورد بعد الإصلاح'
      },
      {
        step: 'تسليم للعميل',
        date: device.deliveredDate?.toISOString() || null,
        completed: device.status === 'delivered_to_customer',
        description: 'تم تسليم الجهاز للعميل بعد إتمام الإصلاح'
      }
    ];

    return timeline;
  }

  private getStatusMessage(status: string): string {
    const statusMessages = {
      'received_from_customer': 'تم استلام الجهاز',
      'sent_to_vendor': 'قيد الفحص والإصلاح',
      'received_from_vendor': 'جاهز للتسليم',
      'delivered_to_customer': 'تم التسليم',
    };

    return statusMessages[status] || 'حالة غير محددة';
  }

  private getNextStepInfo(status: string): { nextStep: string; estimatedDays: number } {
    const nextSteps = {
      'received_from_customer': {
        nextStep: 'سيتم إرسال الجهاز للمورد المختص خلال يومين عمل',
        estimatedDays: 2
      },
      'sent_to_vendor': {
        nextStep: 'جاري فحص وإصلاح الجهاز لدى المورد (5-10 أيام عمل)',
        estimatedDays: 7
      },
      'received_from_vendor': {
        nextStep: 'الجهاز جاهز للاستلام، يرجى المراجعة',
        estimatedDays: 0
      },
      'delivered_to_customer': {
        nextStep: 'تم إنهاء الخدمة بنجاح',
        estimatedDays: 0
      }
    };

    return nextSteps[status] || {
      nextStep: 'يرجى التواصل مع خدمة العملاء',
      estimatedDays: 0
    };
  }

  async generateTrackingLink(deviceId: number): Promise<string> {
    try {
      // Get device details
      const deviceData = await db.select()
        .from(devices)
        .where(eq(devices.id, deviceId))
        .limit(1);

      if (!deviceData.length) {
        throw new Error('Device not found');
      }

      const device = deviceData[0];
      
      // Create tracking link using serial number for public access
      const baseUrl = process.env.REPLIT_DOMAINS ? 
        `https://${process.env.REPLIT_DOMAINS.split(',')[0]}` : 
        'http://localhost:3000';
      
      const trackingLink = `${baseUrl}/public/track?serial=${device.serialNumber}`;
      
      return trackingLink;
    } catch (error) {
      console.error('Error generating tracking link:', error);
      throw error;
    }
  }
}

export const customerTracking = new CustomerTrackingService();