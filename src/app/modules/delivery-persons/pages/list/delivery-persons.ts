// src/app/modules/delivery-persons/delivery-persons.component.ts
import { Component, OnInit, OnDestroy, AfterViewInit, inject, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';                    // ← Required for ngModel
import { RouterModule } from '@angular/router';                   // ← Required for routerLink
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Subject, takeUntil } from 'rxjs';

// Components
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';

// Services
import { DeliveryPersonService } from '../../../../core/services/delivery-person.service';

// Models
import { DeliveryPerson } from '../../../../shared/models/delivery-person.model';

@Component({
  selector: 'app-delivery-persons',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,                 // ← Critical for [(ngModel)]
    RouterModule,                // ← Critical for routerLink/queryParams
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatChipsModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './delivery-persons.html',
  styleUrls: ['./delivery-persons.scss'],
})
export class DeliveryPersonsComponent implements OnInit, OnDestroy, AfterViewInit {
  private deliveryPersonService = inject(DeliveryPersonService);
  private fb = inject(FormBuilder);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  private destroy$ = new Subject<void>();

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  dataSource = new MatTableDataSource<DeliveryPerson>([]);
  displayedColumns: string[] = ['select', 'name', 'contact', 'vehicle', 'status', 'metrics', 'actions'];

  personForm: FormGroup;
  isEditing = false;
  editingId: number | null = null;

  statusFilter = 'all';
  vehicleFilter = 'all';
  searchTerm = '';

  selection = new Set<number>();
  isLoading = false;

  vehicleTypes = [
    { value: 'motorcycle', label: 'Moto' },
    { value: 'car', label: 'Voiture' },
    { value: 'bicycle', label: 'Vélo' },
    { value: 'truck', label: 'Camion' },
    { value: 'van', label: 'Fourgonnette' },
    { value: 'scooter', label: 'Scooter' },
  ];

  statusOptions = [
    { value: 'available', label: 'Disponible' },
    { value: 'busy', label: 'Occupé' },
    { value: 'offline', label: 'Hors ligne' },
    { value: 'on_break', label: 'En pause' },
    { value: 'inactive', label: 'Inactif' },
  ];

  constructor() {
    this.personForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9]{9,12}$/)]],
      vehicleType: ['', Validators.required],
      licensePlate: [''],
      isActive: [true],
    });
  }

  ngOnInit(): void {
    this.loadDeliveryPersons();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  loadDeliveryPersons(): void {
    this.isLoading = true;

    this.deliveryPersonService
      .getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.dataSource.data = response.data || [];
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading delivery persons:', error);
          this.snackBar.open('Erreur lors du chargement des livreurs', 'Fermer', { duration: 5000 });
          this.isLoading = false;
        },
      });
  }

  applyFilter(): void {
    const filterValue = {
      search: this.searchTerm.toLowerCase().trim(),
      status: this.statusFilter,
      vehicle: this.vehicleFilter,
    };

    this.dataSource.filter = JSON.stringify(filterValue);

    this.dataSource.filterPredicate = (data: DeliveryPerson, filter: string) => {
      const filters = JSON.parse(filter);

      if (filters.search) {
        const searchMatch =
          data.name.toLowerCase().includes(filters.search) ||
          data.email.toLowerCase().includes(filters.search) ||
          data.phone.includes(filters.search);
        if (!searchMatch) return false;
      }

      if (filters.status !== 'all' && data.status !== filters.status) return false;
      if (filters.vehicle !== 'all' && data.vehicleType !== filters.vehicle) return false;

      return true;
    };
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.statusFilter = 'all';
    this.vehicleFilter = 'all';
    this.applyFilter();
  }

  getStatusText(status: string): string {
    const option = this.statusOptions.find((s) => s.value === status);
    return option ? option.label : status;
  }

  getVehicleText(vehicle: string): string {
    const option = this.vehicleTypes.find((v) => v.value === vehicle);
    return option ? option.label : vehicle;
  }

  // Added missing method
  getVehicleIcon(vehicleType: string): string {
    const icons: Record<string, string> = {
      motorcycle: 'motorcycle',
      car: 'directions_car',
      bicycle: 'pedal_bike',
      truck: 'local_shipping',
      van: 'local_shipping',
      scooter: 'electric_scooter',
    };
    return icons[vehicleType] || 'directions_car';
  }

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      available: 'primary',
      busy: 'accent',
      offline: 'warn',
      on_break: '',
      inactive: 'warn',
    };
    return colors[status] || '';
  }

  createPerson(): void {
    if (this.personForm.invalid) return;

    this.isLoading = true;
    const personData = this.personForm.value;

    this.deliveryPersonService.create(personData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (newPerson) => {
          this.dataSource.data = [...this.dataSource.data, newPerson];
          this.resetForm();
          this.snackBar.open('Livreur créé avec succès', 'OK', { duration: 3000 });
          this.isLoading = false;
        },
        error: (err) => {
          this.snackBar.open('Erreur lors de la création', 'OK', { duration: 5000 });
          this.isLoading = false;
        },
      });
  }

  editPerson(person: DeliveryPerson): void {
    this.isEditing = true;
    this.editingId = person.id;
    this.personForm.patchValue({
      name: person.name,
      email: person.email,
      phone: person.phone,
      vehicleType: person.vehicleType,
      licensePlate: person.licensePlate || '',
      isActive: person.isActive ?? true,
    });
  }

  updatePerson(): void {
    if (this.personForm.invalid || !this.editingId) return;

    this.isLoading = true;
    const personData = this.personForm.value;

    this.deliveryPersonService.update(this.editingId, personData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updated) => {
          const index = this.dataSource.data.findIndex((p) => p.id === this.editingId);
          if (index !== -1) {
            this.dataSource.data[index] = updated;
            this.dataSource.data = [...this.dataSource.data];
          }
          this.resetForm();
          this.snackBar.open('Livreur mis à jour', 'OK', { duration: 3000 });
          this.isLoading = false;
        },
        error: () => {
          this.snackBar.open('Erreur lors de la mise à jour', 'OK', { duration: 5000 });
          this.isLoading = false;
        },
      });
  }

  deletePerson(person: DeliveryPerson): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Supprimer le livreur',
        message: `Supprimer définitivement ${person.name} ?`,
        confirmText: 'Supprimer',
      },
    });

    dialogRef.afterClosed().subscribe((confirmed) => {
      if (confirmed && person.id) {
        this.isLoading = true;
        this.deliveryPersonService.delete(person.id)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              this.dataSource.data = this.dataSource.data.filter((p) => p.id !== person.id);
              this.selection.delete(person.id);
              this.snackBar.open('Livreur supprimé', 'OK', { duration: 3000 });
              this.isLoading = false;
            },
            error: () => {
              this.snackBar.open('Erreur suppression', 'OK', { duration: 5000 });
              this.isLoading = false;
            },
          });
      }
    });
  }

  deleteSelected(): void {
    if (this.selection.size === 0) return;

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Suppression multiple',
        message: `Supprimer ${this.selection.size} livreur(s) ?`,
        confirmText: 'Supprimer',
      },
    });

    dialogRef.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.isLoading = true;
        const ids = Array.from(this.selection);

        // Sequential deletion for better UX
        const deleteNext = (index: number) => {
          if (index >= ids.length) {
            this.dataSource.data = this.dataSource.data.filter((p) => !this.selection.has(p.id));
            this.selection.clear();
            this.snackBar.open('Suppression terminée', 'OK', { duration: 3000 });
            this.isLoading = false;
            return;
          }

          this.deliveryPersonService.delete(ids[index])
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: () => deleteNext(index + 1),
              error: () => {
                this.snackBar.open('Erreur sur certains éléments', 'OK', { duration: 5000 });
                deleteNext(index + 1);
              },
            });
        };

        deleteNext(0);
      }
    });
  }

  resetForm(): void {
    this.personForm.reset({
      name: '',
      email: '',
      phone: '',
      vehicleType: '',
      licensePlate: '',
      isActive: true,
    });
    this.isEditing = false;
    this.editingId = null;
  }

  toggleSelection(id: number): void {
    this.selection.has(id) ? this.selection.delete(id) : this.selection.add(id);
  }

  isSelected(id: number): boolean {
    return this.selection.has(id);
  }

  toggleAllSelection(): void {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.dataSource.data.forEach((p) => p.id && this.selection.add(p.id));
    }
  }

  isAllSelected(): boolean {
    return this.dataSource.data.length > 0 && this.dataSource.data.every((p) => p.id && this.selection.has(p.id));
  }

  get selectedCount(): number {
    return this.selection.size;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}