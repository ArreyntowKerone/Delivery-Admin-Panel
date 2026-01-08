// src/app/core/services/delivery-person.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

// Models
import {
  DeliveryPerson,
  DeliveryPersonUpdate,
  DeliveryPersonPerformance,
} from '../../shared/models/delivery-person.model';

// Types
export interface DeliveryPersonFilters {
  status?: string;
  vehicleType?: string;
  isActive?: boolean;
  search?: string;
}

export interface DeliveryPersonPagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface DeliveryPersonResponse {
  data: DeliveryPerson[];
  pagination: DeliveryPersonPagination;
}

@Injectable({
  providedIn: 'root',
})
export class DeliveryPersonService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/delivery-persons`;

  // ==================== CRUD Operations ====================

  getAll(
    filters?: DeliveryPersonFilters,
    page: number = 1,
    limit: number = 20
  ): Observable<DeliveryPersonResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<DeliveryPersonResponse>(this.apiUrl, { params });
  }

  getById(id: number): Observable<DeliveryPerson> {
    return this.http.get<DeliveryPerson>(`${this.apiUrl}/${id}`);
  }

  create(person: Partial<DeliveryPerson>): Observable<DeliveryPerson> {
    return this.http.post<DeliveryPerson>(this.apiUrl, person);
  }

  update(id: number, person: Partial<DeliveryPerson>): Observable<DeliveryPerson> {
    return this.http.put<DeliveryPerson>(`${this.apiUrl}/${id}`, person);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // ==================== Specific Operations ====================

  updateStatus(id: number, status: string): Observable<DeliveryPerson> {
    return this.http.patch<DeliveryPerson>(`${this.apiUrl}/${id}/status`, { status });
  }

  updateLocation(
    id: number,
    location: { lat: number; lng: number; address?: string }
  ): Observable<DeliveryPerson> {
    return this.http.patch<DeliveryPerson>(`${this.apiUrl}/${id}/location`, location);
  }

  updateRating(id: number, rating: number, feedback?: string): Observable<DeliveryPerson> {
    return this.http.patch<DeliveryPerson>(`${this.apiUrl}/${id}/rating`, { rating, feedback });
  }

  assignDelivery(id: number, deliveryId: number): Observable<DeliveryPerson> {
    return this.http.post<DeliveryPerson>(`${this.apiUrl}/${id}/assign-delivery`, { deliveryId });
  }

  completeDelivery(id: number, deliveryId: number, proof?: any): Observable<DeliveryPerson> {
    return this.http.post<DeliveryPerson>(`${this.apiUrl}/${id}/complete-delivery`, {
      deliveryId,
      proof,
    });
  }

  // ==================== Dashboard & Statistics ====================

  getActive(): Observable<DeliveryPerson[]> {
    return this.http.get<DeliveryPerson[]>(`${this.apiUrl}/active`);
  }

  getAvailable(): Observable<DeliveryPerson[]> {
    return this.http.get<DeliveryPerson[]>(`${this.apiUrl}/available`);
  }

  getBusy(): Observable<DeliveryPerson[]> {
    return this.http.get<DeliveryPerson[]>(`${this.apiUrl}/busy`);
  }

  getStatistics(): Observable<{
    total: number;
    available: number;
    busy: number;
    offline: number;
    averageRating: number;
    totalDeliveries: number;
    averageDeliveriesPerPerson: number;
  }> {
    return this.http.get<{
      total: number;
      available: number;
      busy: number;
      offline: number;
      averageRating: number;
      totalDeliveries: number;
      averageDeliveriesPerPerson: number;
    }>(`${this.apiUrl}/stats`);
  }

  // ==================== Performance & Reports ====================

  getPerformanceReport(
    dateRange?: { start: Date; end: Date }
  ): Observable<DeliveryPersonPerformance[]> {
    let params = new HttpParams();
    if (dateRange) {
      params = params
        .set('start', dateRange.start.toISOString())
        .set('end', dateRange.end.toISOString());
    }

    return this.http.get<DeliveryPersonPerformance[]>(
      `${this.apiUrl}/reports/performance`,
      { params }
    );
  }

  getDeliveryPersonPerformance(
    id: number,
    dateRange?: { start: Date; end: Date }
  ): Observable<{
    totalDeliveries: number;
    completedDeliveries: number;
    failedDeliveries: number;
    averageDeliveryTime: number;
    averageRating: number;
    revenueGenerated: number;
    performanceHistory: Array<{
      date: string;
      deliveries: number;
      avgTime: number;
    }>;
  }> {
    let params = new HttpParams();
    if (dateRange) {
      params = params
        .set('start', dateRange.start.toISOString())
        .set('end', dateRange.end.toISOString());
    }

    return this.http.get<{
      totalDeliveries: number;
      completedDeliveries: number;
      failedDeliveries: number;
      averageDeliveryTime: number;
      averageRating: number;
      revenueGenerated: number;
      performanceHistory: Array<{
        date: string;
        deliveries: number;
        avgTime: number;
      }>;
    }>(`${this.apiUrl}/${id}/performance`, { params });
  }

  // ==================== Search ====================

  search(query: string): Observable<DeliveryPerson[]> {
    return this.http.get<DeliveryPerson[]>(`${this.apiUrl}/search`, {
      params: new HttpParams().set('q', query),
    });
  }

  // ==================== Vehicle & Status Helpers ====================

  getVehicleTypes(): Array<{ value: string; label: string; icon: string }> {
    return [
      { value: 'motorcycle', label: 'Moto', icon: 'motorcycle' },
      { value: 'car', label: 'Voiture', icon: 'directions_car' },
      { value: 'bicycle', label: 'Vélo', icon: 'pedal_bike' },
      { value: 'truck', label: 'Camion', icon: 'local_shipping' },
      { value: 'van', label: 'Fourgonnette', icon: 'local_shipping' },
      { value: 'scooter', label: 'Scooter', icon: 'electric_scooter' },
    ];
  }

  getVehicleIcon(vehicleType: string): string {
    const vehicle = this.getVehicleTypes().find((v) => v.value === vehicleType);
    return vehicle ? vehicle.icon : 'directions_car';
  }

  getStatusOptions(): Array<{ value: string; label: string; color: string }> {
    return [
      { value: 'available', label: 'Disponible', color: 'primary' },
      { value: 'busy', label: 'Occupé', color: 'accent' },
      { value: 'offline', label: 'Hors ligne', color: 'warn' },
      { value: 'on_break', label: 'En pause', color: '' },
      { value: 'inactive', label: 'Inactif', color: '' },
    ];
  }

  getStatusColor(status: string): string {
    const option = this.getStatusOptions().find((s) => s.value === status);
    return option ? option.color : '';
  }

  getStatusText(status: string): string {
    const option = this.getStatusOptions().find((s) => s.value === status);
    return option ? option.label : status;
  }

  // ==================== Location & Assignments ====================

  getLocationHistory(
    id: number,
    hours: number = 24
  ): Observable<
    Array<{
      lat: number;
      lng: number;
      address?: string;
      timestamp: Date;
      accuracy?: number;
      speed?: number;
    }>
  > {
    return this.http.get<
      Array<{
        lat: number;
        lng: number;
        address?: string;
        timestamp: Date;
        accuracy?: number;
        speed?: number;
      }>
    >(`${this.apiUrl}/${id}/location-history`, {
      params: new HttpParams().set('hours', hours.toString()),
    });
  }

  getCurrentAssignments(
    id: number
  ): Observable<
    Array<{
      deliveryId: number;
      orderId: string;
      customerName: string;
      deliveryAddress: string;
      priority: string;
      estimatedDeliveryTime: Date;
    }>
  > {
    return this.http.get<
      Array<{
        deliveryId: number;
        orderId: string;
        customerName: string;
        deliveryAddress: string;
        priority: string;
        estimatedDeliveryTime: Date;
      }>
    >(`${this.apiUrl}/${id}/assignments`);
  }

  getWorkload(id: number): Observable<{
    currentAssignments: number;
    maxCapacity: number;
    dailyAverage: number;
    weeklyAverage: number;
    efficiencyScore: number;
  }> {
    return this.http.get<{
      currentAssignments: number;
      maxCapacity: number;
      dailyAverage: number;
      weeklyAverage: number;
      efficiencyScore: number;
    }>(`${this.apiUrl}/${id}/workload`);
  }

  // ==================== Bulk Operations ====================

  bulkUpdateStatus(ids: number[], status: string): Observable<{ success: number; failed: number }> {
    return this.http.post<{ success: number; failed: number }>(`${this.apiUrl}/bulk/status`, {
      ids,
      status,
    });
  }

  bulkAssignDeliveries(
    deliveryPersonId: number,
    deliveryIds: number[]
  ): Observable<{ success: number; failed: number }> {
    return this.http.post<{ success: number; failed: number }>(`${this.apiUrl}/bulk/assign-deliveries`, {
      deliveryPersonId,
      deliveryIds,
    });
  }

  // ==================== Export ====================

  exportToExcel(filters?: DeliveryPersonFilters): Observable<Blob> {
    let params = new HttpParams();
    if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            params = params.set(key, value.toString());
        }
        });
    }

    return this.http.get(this.apiUrl + '/export/excel', {
        params,
        responseType: 'blob', // No need for 'as "json"'
    });
    }

 exportPerformanceReport(dateRange?: { start: Date; end: Date }): Observable<Blob> {
    let params = new HttpParams();
    if (dateRange) {
        params = params
        .set('start', dateRange.start.toISOString())
        .set('end', dateRange.end.toISOString());
    }

    return this.http.get(this.apiUrl + '/export/performance-report', {
        params,
        responseType: 'blob',
    });
}

  // ==================== Validation ====================

  validateEmail(email: string): Observable<{ valid: boolean; message?: string }> {
    return this.http.post<{ valid: boolean; message?: string }>(`${this.apiUrl}/validate/email`, {
      email,
    });
  }

  validatePhone(phone: string): Observable<{ valid: boolean; message?: string }> {
    return this.http.post<{ valid: boolean; message?: string }>(`${this.apiUrl}/validate/phone`, {
      phone,
    });
  }

  // ==================== Permissions ====================

  getPermissions(id: number): Observable<{
    canAssignDeliveries: boolean;
    canUpdateLocation: boolean;
    canAccessReports: boolean;
    canManageProfile: boolean;
    roles: string[];
  }> {
    return this.http.get<{
      canAssignDeliveries: boolean;
      canUpdateLocation: boolean;
      canAccessReports: boolean;
      canManageProfile: boolean;
      roles: string[];
    }>(`${this.apiUrl}/${id}/permissions`);
  }

  // ==================== Error Handling (Optional Usage) ====================

  private handleError(error: any): Observable<never> {
    console.error('Delivery Person Service Error:', error);
    let errorMessage = 'Une erreur est survenue';

    if (error.error?.message) {
      errorMessage = error.error.message;
    } else if (error.status === 0) {
      errorMessage = 'Impossible de se connecter au serveur';
    } else if (error.status === 404) {
      errorMessage = 'Livreur non trouvé';
    } else if (error.status === 403) {
      errorMessage = 'Accès non autorisé';
    } else if (error.status === 401) {
      errorMessage = 'Session expirée. Veuillez vous reconnecter';
    }

    return throwError(() => new Error(errorMessage));
  }
}