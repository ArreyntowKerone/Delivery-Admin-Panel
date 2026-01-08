// src/app/shared/components/confirm-dialog/confirm-dialog.component.ts
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmColor?: 'primary' | 'accent' | 'warn';
  showCancel?: boolean;
  icon?: string;
  iconColor?: string;
  dangerous?: boolean;
  width?: string;
  height?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule
  ],
  templateUrl: './confirm-dialog.component.html',
  styleUrls: ['./confirm-dialog.component.scss']
})
export class ConfirmDialogComponent {
  public dialogRef = inject(MatDialogRef<ConfirmDialogComponent>);
  public data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);

  // Default values
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  confirmColor: 'primary' | 'accent' | 'warn';
  showCancel: boolean;
  icon: string;
  iconColor: string;
  dangerous: boolean;

  constructor() {
    // Set values from data or use defaults
    this.title = this.data?.title || 'Confirmation';
    this.message = this.data?.message || 'Êtes-vous sûr de vouloir continuer ?';
    this.confirmText = this.data?.confirmText || 'Confirmer';
    this.cancelText = this.data?.cancelText || 'Annuler';
    this.confirmColor = this.data?.confirmColor || 'primary';
    this.showCancel = this.data?.showCancel !== false; // Default true
    this.icon = this.data?.icon || 'warning';
    this.iconColor = this.data?.iconColor || 'warn';
    this.dangerous = this.data?.dangerous || false;
  }

  onConfirm(): void {
    this.dialogRef.close(true);
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }

  onClose(): void {
    this.dialogRef.close();
  }

  getIconColor(): string {
    if (this.data?.iconColor) {
      return this.data.iconColor;
    }
    return this.dangerous ? 'warn' : 'primary';
  }

  getButtonColor(): string {
    if (this.data?.confirmColor) {
      return this.data.confirmColor;
    }
    return this.dangerous ? 'warn' : 'primary';
  }
}