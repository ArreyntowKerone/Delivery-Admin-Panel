// src/app/core/services/socket.service.ts
import { Injectable, inject } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

// Models
import { DeliveryUpdate } from '../../shared/models/delivery.model';
import { DeliveryPersonUpdate } from '../../shared/models/delivery-person.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  private socket: Socket;
  private authService = inject(AuthService); // Assuming you have AuthService

  constructor() {
    this.socket = io(environment.socketUrl, {
      auth: {
        token: localStorage.getItem('token')
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    this.setupConnectionHandlers();
  }

  private setupConnectionHandlers(): void {
    // Connection events
    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket.id);
      this.authenticateSocket();
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    this.socket.on('reconnect_attempt', (attemptNumber) => {
      console.log('Reconnection attempt:', attemptNumber);
    });
  }

  private authenticateSocket(): void {
    const token = this.authService.getToken();
    if (token) {
      this.socket.emit('authenticate', { token });
    }
  }

  // Delivery Events
  onDeliveryUpdate(): Observable<DeliveryUpdate> {
    return new Observable(observer => {
      this.socket.on('delivery-update', (data: DeliveryUpdate) => {
        observer.next(data);
      });
    });
  }

  onDeliveryCreated(): Observable<DeliveryUpdate> {
    return new Observable(observer => {
      this.socket.on('delivery-created', (data: DeliveryUpdate) => {
        observer.next(data);
      });
    });
  }

  onDeliveryAssigned(): Observable<{ deliveryId: number, deliveryPersonId: number }> {
    return new Observable(observer => {
      this.socket.on('delivery-assigned', (data) => {
        observer.next(data);
      });
    });
  }

  onDeliveryStatusChanged(): Observable<{ deliveryId: number, status: string }> {
    return new Observable(observer => {
      this.socket.on('delivery-status-changed', (data) => {
        observer.next(data);
      });
    });
  }

  // Delivery Person Events
  onDeliveryPersonUpdate(): Observable<DeliveryPersonUpdate> {
    return new Observable(observer => {
      this.socket.on('delivery-person-update', (data: DeliveryPersonUpdate) => {
        observer.next(data);
      });
    });
  }

  onLocationUpdate(): Observable<{
    deliveryPersonId: number;
    deliveryPersonName: string;
    lat: number;
    lng: number;
    accuracy?: number;
    speed?: number;
    timestamp: Date;
  }> {
    return new Observable(observer => {
      this.socket.on('location-update', (data) => {
        observer.next(data);
      });
    });
  }

  onDeliveryPersonStatusChanged(): Observable<{ deliveryPersonId: number, status: string }> {
    return new Observable(observer => {
      this.socket.on('delivery-person-status-changed', (data) => {
        observer.next(data);
      });
    });
  }

  // Notification Events
  onNotification(): Observable<{
    type: 'info' | 'warning' | 'error' | 'success';
    title: string;
    message: string;
    timestamp: Date;
  }> {
    return new Observable(observer => {
      this.socket.on('notification', (data) => {
        observer.next(data);
      });
    });
  }

  // Dashboard Events
  onDashboardUpdate(): Observable<{
    pending: number;
    inProgress: number;
    delivered: number;
    failed: number;
    activeDeliveryPersons: number;
    revenue: number;
  }> {
    return new Observable(observer => {
      this.socket.on('dashboard-update', (data) => {
        observer.next(data);
      });
    });
  }

  // Emit Events (Client to Server)
  emitDeliveryUpdate(deliveryId: number, updates: Partial<DeliveryUpdate>): void {
    this.socket.emit('update-delivery', { deliveryId, ...updates });
  }

  emitAssignDelivery(deliveryId: number, deliveryPersonId: number, notes?: string): void {
    this.socket.emit('assign-delivery', { deliveryId, deliveryPersonId, notes });
  }

  emitUpdateDeliveryStatus(deliveryId: number, status: string, notes?: string): void {
    this.socket.emit('update-delivery-status', { deliveryId, status, notes });
  }

  emitUpdateDeliveryPersonStatus(deliveryPersonId: number, status: string): void {
    this.socket.emit('update-delivery-person-status', { deliveryPersonId, status });
  }

  emitRequestActiveDeliveryPersons(): void {
    this.socket.emit('get-active-delivery-persons');
  }

  // Room Management
  joinRoom(room: string): void {
    this.socket.emit('join-room', room);
  }

  leaveRoom(room: string): void {
    this.socket.emit('leave-room', room);
  }

  // Typed response methods for specific requests
  getActiveDeliveryPersons(): Observable<any[]> {
    return new Observable(observer => {
      this.socket.emit('get-active-delivery-persons');
      this.socket.once('active-delivery-persons', (data) => {
        observer.next(data);
      });
    });
  }

  getDeliveryPersonLocationHistory(deliveryPersonId: number, hours: number = 24): Observable<any[]> {
    return new Observable(observer => {
      this.socket.emit('get-location-history', { deliveryPersonId, hours });
      this.socket.once('location-history', (data) => {
        observer.next(data);
      });
    });
  }

  // Connection management
  connect(): void {
    if (!this.socket.connected) {
      this.socket.connect();
    }
  }

  disconnect(): void {
    if (this.socket.connected) {
      this.socket.disconnect();
    }
  }

  isConnected(): boolean {
    return this.socket.connected;
  }

  getSocketId(): string | null {
    return this.socket.id || null;
  }

  // Error handling
  onError(): Observable<{ message: string; code: string }> {
    return new Observable(observer => {
      this.socket.on('error', (data) => {
        observer.next(data);
      });
    });
  }

  // Reconnection
  reconnect(): void {
    this.socket.connect();
  }
}