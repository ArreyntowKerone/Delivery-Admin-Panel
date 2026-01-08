// src/app/core/services/loading.service.ts
import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  private loading = signal<boolean>(false);
  loading$ = this.loading.asReadonly();

  setLoading(loading: boolean): void {
    this.loading.set(loading);
  }

  getLoading(): boolean {
    return this.loading();
  }
}