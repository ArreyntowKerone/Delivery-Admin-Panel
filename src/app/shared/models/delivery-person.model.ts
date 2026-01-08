// src/app/shared/models/delivery-person.model.ts
export interface DeliveryPerson {
  id: number;
  name: string;
  email: string;
  phone: string;
  vehicleType: 'motorcycle' | 'car' | 'bicycle' | 'truck' | 'van' | 'scooter';
  licensePlate?: string;
  status: 'available' | 'busy' | 'offline' | 'on_break' | 'inactive';
  currentLocation?: {
    lat: number;
    lng: number;
    address?: string;
    timestamp: Date;
  };
  assignedDeliveries: number;
  completedDeliveries: number;
  rating?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryPersonUpdate {
  deliveryPersonId: number;
  status: DeliveryPerson['status'];
  location?: {
    lat: number;
    lng: number;
    address?: string;
    accuracy?: number;
    speed?: number;
  };
  assignedDeliveries?: number;
  completedDeliveries?: number;
  timestamp: Date;
  metadata?: any;
}

export interface DeliveryPersonPerformance {
  deliveryPersonId: number;
  name: string;
  vehicleType: string;
  totalDeliveries: number;
  completedDeliveries: number;
  failedDeliveries: number;
  successRate: number;
  averageDeliveryTime: number;
  averageRating: number;
  revenueGenerated: number;
  efficiencyScore: number;
  lastActive: Date;
}