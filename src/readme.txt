🚀 6. Additional Utility Services
Notification Service:

typescript
// src/app/core/services/notification.service.ts
import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment } from '../../../environments/environment';

export interface Notification {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  title?: string;
  duration?: number;
  action?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private snackBar = inject(MatSnackBar);

  success(message: string, title?: string): void {
    this.show({
      type: 'success',
      message,
      title
    });
  }

  error(message: string, title?: string): void {
    this.show({
      type: 'error',
      message,
      title
    });
  }

  warning(message: string, title?: string): void {
    this.show({
      type: 'warning',
      message,
      title
    });
  }

  info(message: string, title?: string): void {
    this.show({
      type: 'info',
      message,
      title
    });
  }

  private show(notification: Notification): void {
    const duration = notification.duration || environment.notifications.timeout;
    
    this.snackBar.open(
      notification.message,
      notification.action || 'Fermer',
      {
        duration,
        panelClass: [`snackbar-${notification.type}`],
        horizontalPosition: 'right',
        verticalPosition: 'top'
      }
    );
  }
}
Export Service:

typescript
// src/app/core/services/export.service.ts
import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

@Injectable({
  providedIn: 'root'
})
export class ExportService {
  exportToExcel(data: any[], fileName: string): void {
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
    const workbook: XLSX.WorkBook = { 
      Sheets: { 'data': worksheet }, 
      SheetNames: ['data'] 
    };
    const excelBuffer: any = XLSX.write(workbook, { 
      bookType: 'xlsx', 
      type: 'array' 
    });
    this.saveAsExcelFile(excelBuffer, fileName);
  }

  exportToPDF(data: any[], columns: any[], fileName: string): void {
    const doc = new jsPDF();
    doc.text('Delivery Report', 14, 16);
    
    (doc as any).autoTable({
      head: [columns.map(col => col.header)],
      body: data.map(row => columns.map(col => row[col.field])),
      startY: 20,
    });
    
    doc.save(`${fileName}.pdf`);
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8'
    });
    saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  }
}
📦 7. Install Required Dependencies
bash
npm install socket.io-client xlsx file-saver jspdf jspdf-autotable
npm install @types/xlsx @types/file-saver --save-dev
These services provide:

Socket Service Features:
Real-time WebSocket communication

Automatic reconnection

Authentication handling

Room management

Event listeners for all real-time updates

Typed events and responses

Delivery Service Features:
Complete CRUD operations

Advanced filtering and pagination

Status management

Proof of delivery handling

Statistics and reporting

Bulk operations

Export functionality

Delivery Person Service Features:
Complete CRUD operations

Location tracking

Performance analytics

Workload management

Status management

Validation

Export functionality

All services include:

Proper error handling

TypeScript interfaces

Environment configuration

HTTP interceptors integration

Observable-based API

Comprehensive documentation

The services are designed to work with your Laravel backend API and provide a seamless integration between the Angular frontend and your delivery management system.