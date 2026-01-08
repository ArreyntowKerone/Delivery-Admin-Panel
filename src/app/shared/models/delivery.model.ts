// src/app/shared/models/delivery.model.ts
export interface Delivery {
  id: number;
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  deliveryAddress: string;
  deliveryPersonId?: number;
  deliveryPersonName?: string;
  status: 'pending' | 'assigned' | 'in_progress' | 'delivered' | 'failed' | 'cancelled';
  priority: 'low' | 'medium' | 'high';
  estimatedDeliveryTime?: Date;
  actualDeliveryTime?: Date;
  proofOfDelivery?: {
    type: 'signature' | 'photo' | 'qr_code';
    data: string;
    timestamp: Date;
  };
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryUpdate {
  deliveryId: number;
  status: Delivery['status'];
  deliveryPersonId?: number;
  deliveryPersonName?: string;
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
  timestamp: Date;
  metadata?: any;
}

export interface DeliveryStatusUpdate {
  deliveryId: number;
  status: Delivery['status'];
  notes?: string;
  proof?: any;
}

export interface DeliveryAssignment {
  deliveryId: number;
  deliveryPersonId: number;
  notes?: string;
  estimatedDeliveryTime?: Date;
}

export interface DeliveryStats {
  total: number;
  delivered: number;
  inProgress: number;
  pending: number;
  failed: number;
  cancelled: number;
  totalRevenue: number;
  avgDeliveryTime: number;
  dailyAverage: number;
  weeklyAverage: number;
}