// src/app/modules/dashboard/dashboard.component.ts
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { Subject, takeUntil, interval } from 'rxjs';

// Services
import { DeliveryService } from '../../../../core/services/delivery.service';
import { DeliveryPersonService } from '../../../../core/services/delivery-person.service';
import { SocketService } from '../../../../core/services/socket.service';

// Models
import { Delivery } from '../../../../shared/models/delivery.model';
import { DeliveryPerson } from '../../../../shared/models/delivery-person.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatGridListModule,
    MatIconModule,
    MatButtonModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    NgxChartsModule,
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss'],
})
export class DashboardComponent implements OnInit, OnDestroy {
  private deliveryService = inject(DeliveryService);
  private deliveryPersonService = inject(DeliveryPersonService);
  private socketService = inject(SocketService);

  private destroy$ = new Subject<void>();

  // Current time for "Dernière mise à jour"
  now: Date = new Date();

  // Dashboard Stats
  stats = {
    totalOrders: 0,
    pending: 0,
    inProgress: 0,
    delivered: 0,
    failed: 0,
    activeDeliveryPersons: 0,
    totalRevenue: 0,
    avgDeliveryTime: 0,
  };

  // Recent Deliveries
  recentDeliveries: Delivery[] = [];
  displayedColumns: string[] = ['orderId', 'customer', 'status', 'deliveryPerson', 'time'];

  // Active Delivery Persons
  activeDeliveryPersons: DeliveryPerson[] = [];

  // Chart Data - Using correct ngx-charts input names
  deliveryStatusChart: any = {
    data: [],
    view: [700, 400] as [number, number],
    scheme: { domain: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF'] },
    gradient: false,
    legend: true,
    labels: true,
    doughnut: false,
  };

  dailyDeliveriesChart: any = {
    data: [],
    view: [700, 300] as [number, number],
    scheme: { domain: ['#5AA454'] },
    gradient: false,
    legend: false,
    xAxis: true,
    yAxis: true,
    showXAxisLabel: true,
    xAxisLabel: 'Jour',
    showYAxisLabel: true,
    yAxisLabel: 'Livraisons',
  };

  isLoading = false;

  ngOnInit(): void {
    // Update clock every second
    interval(1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.now = new Date();
      });

    this.loadDashboardData();
    this.setupRealTimeUpdates();
  }

  loadDashboardData(): void {
    this.isLoading = true;

    this.deliveryService.getDashboardStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats) => {
          Object.assign(this.stats, stats);
          this.updateCharts();
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading dashboard stats:', error);
          this.isLoading = false;
        },
      });

    this.deliveryService.getRecentDeliveries(10)
      .pipe(takeUntil(this.destroy$))
      .subscribe(deliveries => {
        this.recentDeliveries = deliveries;
      });

    this.deliveryPersonService.getActive()
      .pipe(takeUntil(this.destroy$))
      .subscribe(persons => {
        this.activeDeliveryPersons = persons;
        this.stats.activeDeliveryPersons = persons.length;
      });
  }

  setupRealTimeUpdates(): void {
    this.socketService.onDeliveryUpdate()
      .pipe(takeUntil(this.destroy$))
      .subscribe(update => this.handleDeliveryUpdate(update));

    this.socketService.onDeliveryPersonUpdate()
      .pipe(takeUntil(this.destroy$))
      .subscribe(update => this.handleDeliveryPersonUpdate(update));
  }

  handleDeliveryUpdate(update: any): void {
    // Update stats
    if (update.status === 'pending') {
      this.stats.pending++;
      this.stats.totalOrders++;
    } else if (update.status === 'assigned') {
      this.stats.pending--;
      this.stats.inProgress++;
    } else if (update.status === 'delivered') {
      this.stats.inProgress--;
      this.stats.delivered++;
      this.stats.totalRevenue += update.total || 0;
    } else if (update.status === 'failed') {
      this.stats.inProgress--;
      this.stats.failed++;
    }

    // Update recent deliveries list
    const index = this.recentDeliveries.findIndex(d => d.id === update.id || d.id === update.deliveryId);
    if (index !== -1) {
      this.recentDeliveries[index] = { ...this.recentDeliveries[index], ...update };
    } else if (this.recentDeliveries.length < 10) {
      this.recentDeliveries.unshift(update);
    }

    this.updateCharts();
  }

  handleDeliveryPersonUpdate(update: any): void {
    const index = this.activeDeliveryPersons.findIndex(p => p.id === update.id);
    if (index !== -1) {
      this.activeDeliveryPersons[index] = { ...this.activeDeliveryPersons[index], ...update };
    }
  }

  updateCharts(): void {
    this.deliveryStatusChart.data = [
      { name: 'En attente', value: this.stats.pending },
      { name: 'En cours', value: this.stats.inProgress },
      { name: 'Livrées', value: this.stats.delivered },
      { name: 'Échouées', value: this.stats.failed },
    ];

    // Mock daily data - replace with real API later
    this.dailyDeliveriesChart.data = [
      { name: 'Lun', value: 15 },
      { name: 'Mar', value: 20 },
      { name: 'Mer', value: 18 },
      { name: 'Jeu', value: 22 },
      { name: 'Ven', value: 25 },
      { name: 'Sam', value: 30 },
      { name: 'Dim', value: 12 },
    ];
  }

  getStatusColor(status: string): string {
    const map: Record<string, string> = {
      pending: 'warn',
      in_progress: 'accent',
      inProgress: 'accent',
      delivered: 'primary',
      failed: 'warn',
    };
    return map[status] || '';
  }

  getStatusText(status: string): string {
    const map: Record<string, string> = {
      pending: 'En attente',
      in_progress: 'En cours',
      inProgress: 'En cours',
      delivered: 'Livrée',
      failed: 'Échouée',
    };
    return map[status] || status;
  }

  refreshDashboard(): void {
    this.loadDashboardData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}