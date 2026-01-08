// src/app/modules/deliveries/deliveries.component.ts
import { Component, OnInit, OnDestroy, inject, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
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
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject, takeUntil } from 'rxjs';

// Components
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { AssignDeliveryDialogComponent } from '../../../../shared/components/assign-delivery-dialog/assign-delivery-dialog.component';

// Services
import { DeliveryService } from '../../../../core/services/delivery.service';
import { DeliveryPersonService } from '../../../../core/services/delivery-person.service';

// Models
import { Delivery } from '../../../../shared/models/delivery.model';
import { DeliveryPerson } from '../../../../shared/models/delivery-person.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-deliveries',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatCardModule,
    MatButtonModule,
    FormsModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatChipsModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  templateUrl: './deliveries.html',
  styleUrls: ['./deliveries.scss']
})
export class DeliveriesComponent implements OnInit, OnDestroy {
  // Inject services
  private deliveryService = inject(DeliveryService);
  private deliveryPersonService = inject(DeliveryPersonService);
  private fb = inject(FormBuilder);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  private destroy$ = new Subject<void>();

  // Table
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  dataSource = new MatTableDataSource<Delivery>();
  displayedColumns: string[] = ['orderId', 'customer', 'address', 'status', 'priority', 'deliveryPerson', 'time', 'actions'];

  // Form
  deliveryForm: FormGroup;
  isEditing = false;
  editingId: number | null = null;

  // Filters
  statusFilter = 'all';
  priorityFilter = 'all';
  dateRange = { start: null as Date | null, end: null as Date | null };
  searchTerm = '';

  // Data
  deliveryPersons: DeliveryPerson[] = [];
  isLoading = false;

  // Status options
  statusOptions = [
    { value: 'pending', label: 'En attente', color: 'warn' },
    { value: 'assigned', label: 'Assignée', color: 'accent' },
    { value: 'in_progress', label: 'En cours', color: 'primary' },
    { value: 'delivered', label: 'Livrée', color: 'success' },
    { value: 'failed', label: 'Échouée', color: 'error' },
    { value: 'cancelled', label: 'Annulée', color: '' }
  ];

  // Priority options
  priorityOptions = [
    { value: 'low', label: 'Basse', color: 'success' },
    { value: 'medium', label: 'Moyenne', color: 'accent' },
    { value: 'high', label: 'Haute', color: 'warn' }
  ];

  constructor() {
    this.deliveryForm = this.fb.group({
      orderId: ['', [Validators.required]],
      customerName: ['', [Validators.required, Validators.minLength(2)]],
      customerPhone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      customerAddress: ['', Validators.required],
      deliveryAddress: ['', Validators.required],
      priority: ['medium', Validators.required],
      notes: [''],
      estimatedDeliveryTime: ['']
    });
  }

  ngOnInit(): void {
    this.loadDeliveries();
    this.loadDeliveryPersons();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  loadDeliveries(): void {
    this.isLoading = true;
    
    this.deliveryService.getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (deliveries) => {
          //this.dataSource.data = deliveries;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading deliveries:', error);
          this.snackBar.open('Erreur lors du chargement des livraisons', 'Fermer', { duration: 3000 });
          this.isLoading = false;
        }
      });
  }

  loadDeliveryPersons(): void {
    this.deliveryPersonService.getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe(response => {
        this.deliveryPersons = response.data || response;
      });
  }

  applyFilter(): void {
    this.dataSource.filter = JSON.stringify({
      search: this.searchTerm.toLowerCase(),
      status: this.statusFilter,
      priority: this.priorityFilter,
      dateStart: this.dateRange.start,
      dateEnd: this.dateRange.end
    });

    this.dataSource.filterPredicate = (data: Delivery, filter: string) => {
      const filters = JSON.parse(filter);
      let matches = true;

      // Search filter
      if (filters.search) {
        matches = matches && (
          data.orderId.toLowerCase().includes(filters.search) ||
          data.customerName.toLowerCase().includes(filters.search) ||
          data.customerPhone.includes(filters.search)
        );
      }

      // Status filter
      if (filters.status !== 'all') {
        matches = matches && data.status === filters.status;
      }

      // Priority filter
      if (filters.priority !== 'all') {
        matches = matches && data.priority === filters.priority;
      }

      // Date range filter
      if (filters.dateStart && filters.dateEnd) {
        const deliveryDate = new Date(data.createdAt);
        matches = matches && (
          deliveryDate >= new Date(filters.dateStart) &&
          deliveryDate <= new Date(filters.dateEnd)
        );
      }

      return matches;
    };
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.statusFilter = 'all';
    this.priorityFilter = 'all';
    this.dateRange = { start: null, end: null };
    this.applyFilter();
  }

  getStatusText(status: string): string {
    const option = this.statusOptions.find(s => s.value === status);
    return option ? option.label : status;
  }

  getStatusColor(status: string): string {
    const option = this.statusOptions.find(s => s.value === status);
    return option ? option.color : '';
  }

  getPriorityText(priority: string): string {
    const option = this.priorityOptions.find(p => p.value === priority);
    return option ? option.label : priority;
  }

  getPriorityColor(priority: string): string {
    const option = this.priorityOptions.find(p => p.value === priority);
    return option ? option.color : '';
  }

  // CRUD Operations
  createDelivery(): void {
    if (this.deliveryForm.valid) {
      this.isLoading = true;
      const deliveryData = this.deliveryForm.value;

      this.deliveryService.create(deliveryData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (newDelivery) => {
            this.dataSource.data = [...this.dataSource.data, newDelivery];
            this.resetForm();
            this.snackBar.open('Livraison créée avec succès', 'Fermer', { duration: 3000 });
            this.isLoading = false;
          },
          error: (error) => {
            console.error('Error creating delivery:', error);
            this.snackBar.open('Erreur lors de la création', 'Fermer', { duration: 3000 });
            this.isLoading = false;
          }
        });
    }
  }

  editDelivery(delivery: Delivery): void {
    this.isEditing = true;
    this.editingId = delivery.id;
    this.deliveryForm.patchValue({
      orderId: delivery.orderId,
      customerName: delivery.customerName,
      customerPhone: delivery.customerPhone,
      customerAddress: delivery.customerAddress,
      deliveryAddress: delivery.deliveryAddress,
      priority: delivery.priority,
      notes: delivery.notes || '',
      estimatedDeliveryTime: delivery.estimatedDeliveryTime
    });
  }

  updateDelivery(): void {
    if (this.deliveryForm.valid && this.editingId) {
      this.isLoading = true;
      const deliveryData = this.deliveryForm.value;

      this.deliveryService.update(this.editingId, deliveryData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (updatedDelivery) => {
            const index = this.dataSource.data.findIndex(d => d.id === this.editingId);
            if (index !== -1) {
              this.dataSource.data[index] = updatedDelivery;
              this.dataSource.data = [...this.dataSource.data];
            }
            this.resetForm();
            this.snackBar.open('Livraison mise à jour avec succès', 'Fermer', { duration: 3000 });
            this.isLoading = false;
          },
          error: (error) => {
            console.error('Error updating delivery:', error);
            this.snackBar.open('Erreur lors de la mise à jour', 'Fermer', { duration: 3000 });
            this.isLoading = false;
          }
        });
    }
  }

  deleteDelivery(delivery: Delivery): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Supprimer la livraison',
        message: `Êtes-vous sûr de vouloir supprimer la commande ${delivery.orderId} ?`,
        confirmText: 'Supprimer',
        cancelText: 'Annuler'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.isLoading = true;
        
        this.deliveryService.delete(delivery.id)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              this.dataSource.data = this.dataSource.data.filter(d => d.id !== delivery.id);
              this.snackBar.open('Livraison supprimée avec succès', 'Fermer', { duration: 3000 });
              this.isLoading = false;
            },
            error: (error) => {
              console.error('Error deleting delivery:', error);
              this.snackBar.open('Erreur lors de la suppression', 'Fermer', { duration: 3000 });
              this.isLoading = false;
            }
          });
      }
    });
  }

  assignDelivery(delivery: Delivery): void {
    const dialogRef = this.dialog.open(AssignDeliveryDialogComponent, {
      width: '500px',
      data: {
        delivery,
        deliveryPersons: this.deliveryPersons.filter(p => p.status === 'available')
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.isLoading = true;
        
        this.deliveryService.assign(delivery.id, result.deliveryPersonId, result.notes)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (updatedDelivery) => {
              const index = this.dataSource.data.findIndex(d => d.id === delivery.id);
              if (index !== -1) {
                this.dataSource.data[index] = updatedDelivery;
                this.dataSource.data = [...this.dataSource.data];
              }
              this.snackBar.open('Livraison assignée avec succès', 'Fermer', { duration: 3000 });
              this.isLoading = false;
            },
            error: (error) => {
              console.error('Error assigning delivery:', error);
              this.snackBar.open('Erreur lors de l\'assignation', 'Fermer', { duration: 3000 });
              this.isLoading = false;
            }
          });
      }
    });
  }

  updateDeliveryStatus(delivery: Delivery, status: string): void {
    this.isLoading = true;
    
    this.deliveryService.updateStatus(delivery.id, status)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedDelivery) => {
          const index = this.dataSource.data.findIndex(d => d.id === delivery.id);
          if (index !== -1) {
            this.dataSource.data[index] = updatedDelivery;
            this.dataSource.data = [...this.dataSource.data];
          }
          this.snackBar.open('Statut mis à jour', 'Fermer', { duration: 3000 });
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error updating status:', error);
          this.snackBar.open('Erreur lors de la mise à jour', 'Fermer', { duration: 3000 });
          this.isLoading = false;
        }
      });
  }

  viewDeliveryDetails(delivery: Delivery): void {
    // Navigate to delivery details page
    console.log('View delivery details:', delivery);
  }

  resetForm(): void {
    this.deliveryForm.reset({
      orderId: '',
      customerName: '',
      customerPhone: '',
      customerAddress: '',
      deliveryAddress: '',
      priority: 'medium',
      notes: '',
      estimatedDeliveryTime: ''
    });
    this.isEditing = false;
    this.editingId = null;
  }

  exportToExcel(): void {
    // Implement export functionality
    this.snackBar.open('Export en cours...', 'Fermer', { duration: 3000 });
  }

  getDeliveryPersonName(deliveryPersonId: number): string {
    const person = this.deliveryPersons.find(p => p.id === deliveryPersonId);
    return person ? person.name : 'Non assigné';
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}