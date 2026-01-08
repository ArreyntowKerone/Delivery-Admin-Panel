// src/app/core/services/delivery.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

// Models
import { 
  Delivery, 
  DeliveryStatusUpdate, 
  DeliveryAssignment,
  DeliveryStats 
} from '../../shared/models/delivery.model';

// Types
export interface DeliveryFilters {
  status?: string;
  priority?: string;
  deliveryPersonId?: number;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
}

export interface DeliveryPagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface DeliveryResponse {
  data: Delivery[];
  pagination: DeliveryPagination;
}

@Injectable({
  providedIn: 'root'
})
export class DeliveryService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/deliveries`;

  // CRUD Operations
  getAll(filters?: DeliveryFilters, page: number = 1, limit: number = 20): Observable<DeliveryResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (value instanceof Date) {
            params = params.set(key, value.toISOString());
          } else {
            params = params.set(key, value.toString());
          }
        }
      });
    }

    return this.http.get<DeliveryResponse>(this.apiUrl, { params });
  }

  getById(id: number): Observable<Delivery> {
    return this.http.get<Delivery>(`${this.apiUrl}/${id}`);
  }

  create(delivery: Partial<Delivery>): Observable<Delivery> {
    return this.http.post<Delivery>(this.apiUrl, delivery);
  }

  update(id: number, delivery: Partial<Delivery>): Observable<Delivery> {
    return this.http.put<Delivery>(`${this.apiUrl}/${id}`, delivery);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // Specific Operations
  assign(deliveryId: number, deliveryPersonId: number, notes?: string): Observable<Delivery> {
    return this.http.post<Delivery>(`${this.apiUrl}/${deliveryId}/assign`, {
      deliveryPersonId,
      notes
    });
  }

  unassign(deliveryId: number): Observable<Delivery> {
    return this.http.post<Delivery>(`${this.apiUrl}/${deliveryId}/unassign`, {});
  }

  updateStatus(deliveryId: number, status: string, notes?: string): Observable<Delivery> {
    return this.http.patch<Delivery>(`${this.apiUrl}/${deliveryId}/status`, {
      status,
      notes
    });
  }

  addProofOfDelivery(deliveryId: number, proof: {
    type: 'signature' | 'photo' | 'qr_code';
    data: string;
  }): Observable<Delivery> {
    return this.http.post<Delivery>(`${this.apiUrl}/${deliveryId}/proof`, proof);
  }

  // Dashboard & Statistics
  getDashboardStats(dateRange?: { start: Date; end: Date }): Observable<DeliveryStats> {
    let params = new HttpParams();
    if (dateRange) {
      params = params
        .set('start', dateRange.start.toISOString())
        .set('end', dateRange.end.toISOString());
    }

    return this.http.get<DeliveryStats>(`${this.apiUrl}/stats/dashboard`, { params });
  }

  getRecentDeliveries(limit: number = 10): Observable<Delivery[]> {
    return this.http.get<Delivery[]>(`${this.apiUrl}/recent`, {
      params: new HttpParams().set('limit', limit.toString())
    });
  }

  getActiveDeliveries(): Observable<Delivery[]> {
    return this.http.get<Delivery[]>(`${this.apiUrl}/active`);
  }

  getPendingDeliveries(): Observable<Delivery[]> {
    return this.http.get<Delivery[]>(`${this.apiUrl}/pending`);
  }

  getDeliveryStats(dateRange?: { start: Date; end: Date }): Observable<{
    total: number;
    delivered: number;
    inProgress: number;
    pending: number;
    failed: number;
    cancelled: number;
    avgDeliveryTime: number;
    revenue: number;
    }> {
    let params = new HttpParams();
    if (dateRange) {
        params = params
        .set('start', dateRange.start.toISOString())
        .set('end', dateRange.end.toISOString());
    }

    return this.http.get<{
        total: number;
        delivered: number;
        inProgress: number;
        pending: number;
        failed: number;
        cancelled: number;
        avgDeliveryTime: number;
        revenue: number;
    }>(`${this.apiUrl}/stats`, { params });
    }

  // Reports & Analytics
  getDailyDeliveriesReport(days: number = 7): Observable<Array<{ date: string; count: number }>> {
    return this.http.get<Array<{ date: string; count: number }>>(
      `${this.apiUrl}/reports/daily`,
      { params: new HttpParams().set('days', days.toString()) }
    );
  }

  getDeliveryPersonPerformance(deliveryPersonId?: number, dateRange?: { start: Date; end: Date }): 
    Observable<Array<{ name: string; deliveries: number; avgTime: number; rating: number }>> {
    
    let params = new HttpParams();
    if (deliveryPersonId) {
      params = params.set('deliveryPersonId', deliveryPersonId.toString());
    }
    if (dateRange) {
      params = params
        .set('start', dateRange.start.toISOString())
        .set('end', dateRange.end.toISOString());
    }

    return this.http.get<Array<{ name: string; deliveries: number; avgTime: number; rating: number }>>(
      `${this.apiUrl}/reports/performance`,
      { params }
    );
  }

  // Search
  search(query: string): Observable<Delivery[]> {
    return this.http.get<Delivery[]>(`${this.apiUrl}/search`, {
      params: new HttpParams().set('q', query)
    });
  }

  // Bulk Operations
  bulkAssign(deliveryIds: number[], deliveryPersonId: number): Observable<{ success: number; failed: number }> {
    return this.http.post<{ success: number; failed: number }>(
      `${this.apiUrl}/bulk/assign`,
      { deliveryIds, deliveryPersonId }
    );
  }

  bulkUpdateStatus(deliveryIds: number[], status: string): Observable<{ success: number; failed: number }> {
    return this.http.post<{ success: number; failed: number }>(
      `${this.apiUrl}/bulk/status`,
      { deliveryIds, status }
    );
  }

  // Export
  exportToExcel(filters?: DeliveryFilters): Observable<Blob> {
    let params = new HttpParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (value instanceof Date) {
            params = params.set(key, value.toISOString());
          } else {
            params = params.set(key, value.toString());
          }
        }
      });
    }

    return this.http.get(`${this.apiUrl}/export/excel`, {
      params,
      responseType: 'blob'
    });
  }

  exportToPDF(deliveryId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${deliveryId}/export/pdf`, {
      responseType: 'blob'
    });
  }

  // Utility Methods
  getStatusOptions(): Array<{ value: string; label: string; color: string }> {
    return [
      { value: 'pending', label: 'En attente', color: 'warn' },
      { value: 'assigned', label: 'Assignée', color: 'accent' },
      { value: 'in_progress', label: 'En cours', color: 'primary' },
      { value: 'delivered', label: 'Livrée', color: 'success' },
      { value: 'failed', label: 'Échouée', color: 'error' },
      { value: 'cancelled', label: 'Annulée', color: '' }
    ];
  }

  getPriorityOptions(): Array<{ value: string; label: string; color: string }> {
    return [
      { value: 'low', label: 'Basse', color: 'success' },
      { value: 'medium', label: 'Moyenne', color: 'accent' },
      { value: 'high', label: 'Haute', color: 'warn' }
    ];
  }

  // Error handling
  private handleError(error: any): Observable<never> {
    console.error('Delivery Service Error:', error);
    let errorMessage = 'Une erreur est survenue';
    
    if (error.error?.message) {
      errorMessage = error.error.message;
    } else if (error.status === 0) {
      errorMessage = 'Impossible de se connecter au serveur';
    } else if (error.status === 404) {
      errorMessage = 'Ressource non trouvée';
    } else if (error.status === 403) {
      errorMessage = 'Accès non autorisé';
    } else if (error.status === 401) {
      errorMessage = 'Session expirée. Veuillez vous reconnecter';
    }

    return throwError(() => new Error(errorMessage));
  }
}