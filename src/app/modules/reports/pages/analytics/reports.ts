// src/app/modules/reports/reports.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatChipsModule } from '@angular/material/chips';
import { NgxChartsModule } from '@swimlane/ngx-charts';

// Services
import { DeliveryService } from '../../../../core/services/delivery.service';
import { DeliveryPersonService } from '../../../../core/services/delivery-person.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatChipsModule,
    NgxChartsModule,
  ],
  templateUrl: './reports.html',
  styleUrls: ['./reports.scss'],
})
export class ReportsComponent implements OnInit {
  // Inject services
  private deliveryService = inject(DeliveryService);
  private deliveryPersonService = inject(DeliveryPersonService);
  private fb = inject(FormBuilder);

  // Form
  reportForm: FormGroup;
  customExportForm: FormGroup; // ← Added for custom export section

  // State
  isLoading = false;
  selectedTab = 0;

  // Overview Stats (used in cards)
  overviewStats: any = {
    timeTrend: 12.5,
    avgSuccessRate: 94.2,
    avgDeliveryTime: 28,
    avgRating: 4.6,
    efficiency: 92
  };

  // Charts - ngx-charts configuration
  deliveryStatsChart: any = {
    data: [],
    view: [700, 400],
    colorScheme: { domain: ['#5AA454', '#E8981D', '#C7B42C', '#A10A28'] },
    gradient: false,
    labels: true
  };

  dailyDeliveriesChart: any = {
    data: [],
    view: [700, 400],
    colorScheme: { domain: ['#1976D2', '#42A5F5'] },
    xAxis: true,
    yAxis: true,
    legend: true,
    showXAxisLabel: true,
    showYAxisLabel: true,
    xAxisLabel: 'Date',
    yAxisLabel: 'Nombre de livraisons',
  };

  deliveryTimeChart: any = {
    data: [],
    view: [700, 400],
    colorScheme: { domain: ['#4CAF50', '#FF9800', '#F44336'] },
    xAxis: true,
    yAxis: true,
    legend: true,
    showXAxisLabel: true,
    showYAxisLabel: true,
    xAxisLabel: 'Temps (minutes)',
    yAxisLabel: 'Nombre',
  };

  priorityChart: any = {
    data: [],
    view: [500, 400],
    colorScheme: { domain: ['#FF5722', '#FFC107', '#8BC34A'] },
    labels: true,
  };

  performanceChart: any = {
    data: [],
    view: [700, 400],
    colorScheme: { domain: ['#1976D2', '#42A5F5', '#90CAF9'] },
    xAxis: true,
    yAxis: true,
    legend: true,
    showXAxisLabel: true,
    showYAxisLabel: true,
    xAxisLabel: 'Livreur',
    yAxisLabel: 'Nombre de livraisons',
    gradient: false,
  };

  // Table data
  topPerformers: any[] = []; // Will be filled from performance report
  performanceData: any[] = [];

  // Performance stats (for bottom cards)
  performanceStats: any = {
    avgSuccessRate: 94,
    avgDeliveryTime: 28,
    avgRating: 4.6,
    efficiency: 92
  };

  constructor() {
    this.reportForm = this.fb.group({
      reportType: ['overview'],
      dateRange: this.fb.group({
        start: [new Date(new Date().setMonth(new Date().getMonth() - 1))],
        end: [new Date()],
      }),
      deliveryPerson: ['all'],
    });

    this.customExportForm = this.fb.group({
      format: ['excel'],
      includeCharts: [true],
      includeTables: [true],
    });
  }

  ngOnInit(): void {
    this.loadReports();
  }

  loadReports(): void {
    this.isLoading = true;
    const { reportType, dateRange } = this.reportForm.value;

    switch (reportType) {
      case 'overview':
        this.loadOverviewReport(dateRange);
        break;
      case 'performance':
        this.loadPerformanceReport(dateRange);
        break;
      case 'financial':
        this.loadFinancialReport(dateRange);
        break;
      default:
        this.isLoading = false;
    }
  }

  loadOverviewReport(dateRange: any): void {
    this.deliveryService.getDeliveryStats(dateRange).subscribe((stats) => {
      // Pie chart: delivery status
      this.deliveryStatsChart.data = [
        { name: 'Livrées', value: stats.delivered },
        { name: 'En cours', value: stats.inProgress },
        { name: 'En attente', value: stats.pending },
        { name: 'Échouées', value: stats.failed },
        { name: 'Annulées', value: stats.cancelled },
      ];

      // Mock daily deliveries line chart
      this.dailyDeliveriesChart.data = [
        { name: 'Livrées', series: this.generateMockDailyData(stats.delivered) },
        { name: 'Planifiées', series: this.generateMockDailyData(stats.pending + stats.inProgress) },
      ];

      // Mock delivery time distribution
      this.deliveryTimeChart.data = [
        { name: '< 20 min', value: Math.floor(stats.delivered * 0.3) },
        { name: '20-40 min', value: Math.floor(stats.delivered * 0.5) },
        { name: '> 40 min', value: Math.floor(stats.delivered * 0.2) },
      ];

      // Priority pie chart (mock)
      this.priorityChart.data = [
        { name: 'Haute', value: 120 },
        { name: 'Normale', value: 280 },
        { name: 'Basse', value: 80 },
      ];

      this.isLoading = false;
    });
  }

  loadPerformanceReport(dateRange: any): void {
    this.deliveryPersonService.getPerformanceReport(dateRange).subscribe((performance) => {
      this.performanceChart.data = performance.map((p: any) => ({
        name: p.name || p.deliveryPersonName,
        value: p.completedDeliveries || p.totalDeliveries,
      }));

      // Top performers table
      this.topPerformers = performance
        .sort((a: any, b: any) => (b.completedDeliveries || b.totalDeliveries) - (a.completedDeliveries || a.totalDeliveries))
        .slice(0, 10)
        .map((p: any, index: number) => ({
          position: index + 1,
          name: p.name || p.deliveryPersonName,
          deliveries: p.completedDeliveries || p.totalDeliveries,
          rating: p.averageRating || 4.5,
          avgTime: p.averageDeliveryTime || 32,
          status: p.status || 'available',
        }));

      this.performanceData = this.topPerformers;

      // Update performance stats cards
      const avgRating = performance.reduce((sum: number, p: any) => sum + (p.averageRating || 0), 0) / performance.length || 0;
      this.performanceStats = {
        avgSuccessRate: 94.2,
        avgDeliveryTime: 28,
        avgRating: avgRating.toFixed(1),
        efficiency: 92,
      };

      this.isLoading = false;
    });
  }

  loadFinancialReport(dateRange: any): void {
    // TODO: Implement when you have financial stats endpoint
    this.isLoading = false;
  }

  // Helper methods for template
  getStars(rating: number): number[] {
    return Array(Math.floor(rating || 0)).fill(0);
  }

  getEmptyStars(rating: number): number[] {
    return Array(5 - Math.floor(rating || 0)).fill(0);
  }

  getStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      available: 'primary',
      busy: 'accent',
      offline: 'warn',
      completed: 'primary',
      pending: 'accent',
      failed: 'warn',
    };
    return colors[status] || '';
  }

  getStatusText(status: string): string {
    const texts: { [key: string]: string } = {
      available: 'Disponible',
      busy: 'Occupé',
      offline: 'Hors ligne',
      completed: 'Livrée',
      pending: 'En attente',
      failed: 'Échouée',
    };
    return texts[status] || status;
  }

  getTimeRating(time: number): string {
    if (time < 25) return 'Excellent';
    if (time < 35) return 'Bon';
    return 'À améliorer';
  }

  // Mock data generator
  private generateMockDailyData(total: number): any[] {
    const days = 7;
    return Array.from({ length: days }, (_, i) => ({
      name: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'][i],
      value: Math.floor(total / days + Math.random() * 10),
    }));
  }

  // Export
  exportReport(format: 'pdf' | 'excel' | 'csv' | 'json'): void {
    console.log(`Exporting report as ${format}`);
    // Implement actual export later
  }

  customExport(): void {
    const values = this.customExportForm.value;
    console.log('Custom export:', values);
    // Implement custom export
  }
}