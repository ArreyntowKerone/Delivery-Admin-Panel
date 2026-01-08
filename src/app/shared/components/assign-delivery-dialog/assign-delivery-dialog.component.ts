// src/app/shared/components/assign-delivery-dialog/assign-delivery-dialog.component.ts
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

// Models
import { Delivery } from '../../models/delivery.model';
import { DeliveryPerson } from '../../models/delivery-person.model';

export interface AssignDeliveryDialogData {
  delivery: Delivery;
  deliveryPersons: DeliveryPerson[];
  title?: string;
  confirmText?: string;
  cancelText?: string;
}

@Component({
  selector: 'app-assign-delivery-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  templateUrl: './assign-delivery-dialog.component.html',
  styleUrls: ['./assign-delivery-dialog.component.scss']
})
export class AssignDeliveryDialogComponent {
  private fb = inject(FormBuilder);
  public dialogRef = inject(MatDialogRef<AssignDeliveryDialogComponent>);
  public data = inject<AssignDeliveryDialogData>(MAT_DIALOG_DATA);

  assignForm: FormGroup;
  delivery: Delivery;
  deliveryPersons: DeliveryPerson[];
  
  // Default values
  title: string;
  confirmText: string;
  cancelText: string;

  constructor() {
    // Set values from data
    this.delivery = this.data.delivery;
    this.deliveryPersons = this.data.deliveryPersons || [];
    
    // Set dialog text
    this.title = this.data.title || `Assigner la livraison ${this.delivery.orderId}`;
    this.confirmText = this.data.confirmText || 'Assigner';
    this.cancelText = this.data.cancelText || 'Annuler';

    // Initialize form
    this.assignForm = this.fb.group({
      deliveryPersonId: ['', [Validators.required]],
      estimatedDeliveryTime: ['', [Validators.required]],
      notes: [''],
      priority: [this.delivery.priority || 'medium', [Validators.required]]
    });

    // Set default estimated time (current time + 1 hour)
    const defaultTime = new Date();
    defaultTime.setHours(defaultTime.getHours() + 1);
    this.assignForm.patchValue({
      estimatedDeliveryTime: defaultTime
    });
  }

  onAssign(): void {
    if (this.assignForm.valid) {
      const formData = this.assignForm.value;
      const result = {
        deliveryId: this.delivery.id,
        deliveryPersonId: formData.deliveryPersonId,
        estimatedDeliveryTime: formData.estimatedDeliveryTime,
        notes: formData.notes,
        priority: formData.priority
      };
      this.dialogRef.close(result);
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  getDeliveryPersonName(id: number): string {
    const person = this.deliveryPersons.find(p => p.id === id);
    return person ? person.name : 'Inconnu';
  }

  getVehicleIcon(vehicleType: string): string {
    switch (vehicleType) {
      case 'motorcycle': return 'motorcycle';
      case 'car': return 'directions_car';
      case 'bicycle': return 'pedal_bike';
      case 'truck': return 'local_shipping';
      case 'van': return 'local_shipping';
      case 'scooter': return 'electric_scooter';
      default: return 'directions_car';
    }
  }

  getFormattedDeliveryInfo(): string {
    return `
      <strong>Commande:</strong> ${this.delivery.orderId}<br>
      <strong>Client:</strong> ${this.delivery.customerName}<br>
      <strong>Adresse:</strong> ${this.delivery.deliveryAddress}<br>
      <strong>Téléphone:</strong> ${this.delivery.customerPhone}
    `;
  }

  getAvailableDeliveryPersons(): DeliveryPerson[] {
    return this.deliveryPersons.filter(person => 
      person.status === 'available' && person.isActive
    );
  }

  getNoAvailablePersonsMessage(): string {
    return this.deliveryPersons.length === 0 
      ? 'Aucun livreur disponible'
      : 'Tous les livreurs sont actuellement occupés';
  }
}