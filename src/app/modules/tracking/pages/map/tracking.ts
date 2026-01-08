// src/app/modules/tracking/tracking.component.ts
import { Component, OnInit, OnDestroy, AfterViewInit, inject, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';                    // ← For ngModel
import { RouterModule } from '@angular/router';                   // ← For routerLink
import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle'; // ← For mat-slide-toggle
import { Subject, takeUntil } from 'rxjs';

// Services
import { SocketService } from '../../../../core/services/socket.service';
import { DeliveryService } from '../../../../core/services/delivery.service';
import { DeliveryPersonService } from '../../../../core/services/delivery-person.service';

// Google Maps
import { GoogleMapsModule } from '@angular/google-maps';

// Models
import { DeliveryPerson } from '../../../../shared/models/delivery-person.model';
import { Delivery } from '../../../../shared/models/delivery.model';

@Component({
  selector: 'app-tracking',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,                 // ← Required for [(ngModel)]
    RouterModule,                // ← Required for routerLink
    MatCardModule,
    MatSelectModule,
    MatFormFieldModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,        // ← Required for mat-slide-toggle
    GoogleMapsModule,
  ],
  templateUrl: './tracking.html',
  styleUrls: ['./tracking.scss'],
})
export class TrackingComponent implements OnInit, AfterViewInit, OnDestroy {
  // Injected services
  private readonly socketService = inject(SocketService);
  private readonly deliveryService = inject(DeliveryService);
  private readonly deliveryPersonService = inject(DeliveryPersonService);

  private readonly destroy$ = new Subject<void>();

  // ViewChild
  @ViewChild('mapContainer', { static: false }) mapContainer!: ElementRef<HTMLDivElement>;

  // Map instance & related objects
  map!: google.maps.Map;
  private markers: google.maps.Marker[] = [];
  private routes: google.maps.DirectionsRenderer[] = []; // Fixed: use correct type
  private infoWindows: google.maps.InfoWindow[] = [];

  // Map configuration
  center: google.maps.LatLngLiteral = { lat: 48.8566, lng: 2.3522 }; // Paris default
  zoom = 12;

  markerIcons = {
    deliveryPerson: {
      url: 'assets/delivery-person.png',
      scaledSize: new google.maps.Size(40, 40),
    },
    customer: {
      url: 'assets/customer-location.png',
      scaledSize: new google.maps.Size(35, 35),
    },
  };

  // Data
  deliveryPersons: DeliveryPerson[] = [];
  activeDeliveries: Delivery[] = [];
  selectedDeliveryPerson: DeliveryPerson | null = null;
  selectedDelivery: Delivery | null = null;

  // UI state
  showAllMarkers = true;
  autoCenter = true;
  isLoading = false;

  // ==================== Lifecycle ====================

  ngOnInit(): void {
    this.loadData();
    this.setupRealTimeUpdates();
  }

  ngAfterViewInit(): void {
    this.initMap();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.clearMarkers();
    this.clearRoutes();
  }

  // ==================== Map Initialization ====================

  private initMap(): void {
    const mapOptions: google.maps.MapOptions = {
      center: this.center,
      zoom: this.zoom,
      mapTypeId: google.maps.MapTypeId.ROADMAP,
      styles: [
        { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
        { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
      ],
      disableDefaultUI: false,
      zoomControl: true,
      mapTypeControl: true,
      scaleControl: true,
      streetViewControl: false,
      rotateControl: true,
      fullscreenControl: true,
    };

    this.map = new google.maps.Map(this.mapContainer.nativeElement, mapOptions);
    this.refreshMarkers();
  }

  // ==================== Data Loading ====================

  private loadData(): void {
    this.isLoading = true;

    this.deliveryPersonService
      .getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.deliveryPersons = response.data.filter(
            (p) => p.status === 'busy' || p.status === 'available'
          );
          this.refreshMarkers();
        },
        error: (err) => {
          console.error('Error loading delivery persons:', err);
          this.isLoading = false;
        },
        complete: () => (this.isLoading = false),
      });

    this.deliveryService
      .getActiveDeliveries()
      .pipe(takeUntil(this.destroy$))
      .subscribe((deliveries) => {
        this.activeDeliveries = deliveries;
        this.addDeliveryMarkers();
      });
  }

  refreshData(): void {
    this.loadData();
  }

  // ==================== Real-time Updates ====================

  private setupRealTimeUpdates(): void {
    this.socketService
      .onLocationUpdate()
      .pipe(takeUntil(this.destroy$))
      .subscribe((update) => this.updateDeliveryPersonLocation(update));

    this.socketService
      .onDeliveryUpdate()
      .pipe(takeUntil(this.destroy$))
      .subscribe((update) => this.updateDeliveryStatus(update));
  }

  private updateDeliveryPersonLocation(update: any): void {
    const marker = this.markers.find((m) => m.getTitle() === update.deliveryPersonName);
    if (!marker) return;

    const newPosition = new google.maps.LatLng(update.lat, update.lng);
    marker.setPosition(newPosition);

    if (this.selectedDeliveryPerson?.name === update.deliveryPersonName) {
      const literalPosition: google.maps.LatLngLiteral = {
        lat: newPosition.lat(),
        lng: newPosition.lng(),
      };
      this.drawRouteToSelectedDelivery(literalPosition);
    }

    if (this.autoCenter && this.selectedDeliveryPerson?.name === update.deliveryPersonName) {
      this.map.panTo(newPosition);
    }
  }

  private updateDeliveryStatus(update: any): void {
    const index = this.activeDeliveries.findIndex((d) => d.id === update.deliveryId);
    if (index !== -1) {
      this.activeDeliveries[index] = { ...this.activeDeliveries[index], ...update };
    }
  }

  // ==================== Marker Management ====================

  private refreshMarkers(): void {
    if (!this.map) return;
    this.clearMarkers();
    this.addDeliveryPersonMarkers();
    this.addDeliveryMarkers();

    if (this.autoCenter && this.markers.length > 0) {
      this.fitMapToMarkers();
    }
  }

  private addDeliveryPersonMarkers(): void {
    this.deliveryPersons.forEach((person) => {
      if (!person.currentLocation) return;

      const marker = new google.maps.Marker({
        position: { lat: person.currentLocation.lat, lng: person.currentLocation.lng },
        map: this.map,
        title: person.name,
        icon: this.markerIcons.deliveryPerson,
        animation: google.maps.Animation.DROP,
      });

      const infoWindow = new google.maps.InfoWindow({
        content: this.getDeliveryPersonInfo(person),
      });

      marker.addListener('click', () => {
        this.closeAllInfoWindows();
        infoWindow.open(this.map, marker);
        this.selectDeliveryPerson(person);
      });

      this.markers.push(marker);
      this.infoWindows.push(infoWindow);
    });
  }

  private addDeliveryMarkers(): void {
    this.activeDeliveries.forEach((delivery) => {
      if (!delivery.deliveryAddress) return;

      const coordinates = this.parseAddressToCoordinates(delivery.deliveryAddress);
      if (!coordinates) return;

      const marker = new google.maps.Marker({
        position: coordinates,
        map: this.showAllMarkers ? this.map : null,
        title: `Livraison ${delivery.orderId}`,
        icon: this.markerIcons.customer,
        animation: google.maps.Animation.DROP,
      });

      const infoWindow = new google.maps.InfoWindow({
        content: this.getDeliveryInfo(delivery),
      });

      marker.addListener('click', () => {
        this.closeAllInfoWindows();
        infoWindow.open(this.map, marker);
        this.selectDelivery(delivery);
      });

      this.markers.push(marker);
      this.infoWindows.push(infoWindow);
    });
  }

  private clearMarkers(): void {
    this.markers.forEach((m) => m.setMap(null));
    this.markers = [];
    this.infoWindows = [];
  }

  toggleMarkersVisibility(): void {
    this.showAllMarkers = !this.showAllMarkers;
    this.markers.forEach((marker) => {
      if (marker.getTitle()?.startsWith('Livraison')) {
        marker.setMap(this.showAllMarkers ? this.map : null);
      }
    });
  }

  // ==================== Selection & Routing ====================

  selectDeliveryPerson(person: DeliveryPerson): void {
    this.selectedDeliveryPerson = person;
    this.selectedDelivery =
      this.activeDeliveries.find((d) => d.deliveryPersonId === person.id) || null;

    if (person.currentLocation) {
      const position = { lat: person.currentLocation.lat, lng: person.currentLocation.lng };
      this.map.panTo(position);
      this.map.setZoom(14);

      if (this.selectedDelivery) {
        this.drawRouteToSelectedDelivery(position);
      }
    }
  }

  selectDelivery(delivery: Delivery): void {
    this.selectedDelivery = delivery;
    this.selectedDeliveryPerson =
      this.deliveryPersons.find((p) => p.id === delivery.deliveryPersonId) || null;

    const coordinates = this.parseAddressToCoordinates(delivery.deliveryAddress);
    if (coordinates) {
      this.map.panTo(coordinates);
      this.map.setZoom(14);
    }
  }

  // Added method used in template
  centerOnDelivery(): void {
    if (this.selectedDelivery) {
      this.selectDelivery(this.selectedDelivery);
    } else if (this.selectedDeliveryPerson?.currentLocation) {
      this.map.panTo({
        lat: this.selectedDeliveryPerson.currentLocation.lat,
        lng: this.selectedDeliveryPerson.currentLocation.lng,
      });
      this.map.setZoom(15);
    }
  }

  private drawRouteToSelectedDelivery(origin: google.maps.LatLngLiteral): void {
    this.clearRoutes();

    if (!this.selectedDelivery?.deliveryAddress) return;

    const destination = this.parseAddressToCoordinates(this.selectedDelivery.deliveryAddress);
    if (!destination) return;

    const directionsService = new google.maps.DirectionsService();
    const directionsRenderer = new google.maps.DirectionsRenderer({
      map: this.map,
      suppressMarkers: true,
      polylineOptions: {
        strokeColor: '#4285F4',
        strokeWeight: 4,
        strokeOpacity: 0.8,
      },
    });

    const request: google.maps.DirectionsRequest = {
      origin,
      destination,
      travelMode: google.maps.TravelMode.DRIVING,
    };

    directionsService.route(request, (result, status) => {
      if (status === 'OK' && result) {
        directionsRenderer.setDirections(result);
        this.routes.push(directionsRenderer);
      }
    });
  }

  private clearRoutes(): void {
    this.routes.forEach((route) => route.setMap(null));
    this.routes = [];
  }

  // ==================== Map Utilities ====================

  toggleAutoCenter(): void {
    this.autoCenter = !this.autoCenter;

    if (this.autoCenter && this.selectedDeliveryPerson?.currentLocation) {
      this.map.panTo({
        lat: this.selectedDeliveryPerson.currentLocation.lat,
        lng: this.selectedDeliveryPerson.currentLocation.lng,
      });
    }
  }

  private fitMapToMarkers(): void {
    if (this.markers.length === 0) return;

    const bounds = new google.maps.LatLngBounds();
    this.markers.forEach((marker) => {
      const position = marker.getPosition();
      if (position) bounds.extend(position);
    });
    this.map.fitBounds(bounds);
  }

  private closeAllInfoWindows(): void {
    this.infoWindows.forEach((iw) => iw.close());
  }

  // ==================== Helper Methods (used in template) ====================

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      available: 'primary',
      busy: 'accent',
      offline: 'warn',
      completed: 'primary',
      'in-progress': 'accent',
      pending: 'accent',
      failed: 'warn',
      cancelled: 'warn',
    };
    return colors[status] || '';
  }

  getStatusText(status: string): string {
    const texts: Record<string, string> = {
      available: 'Disponible',
      busy: 'Occupé',
      offline: 'Hors ligne',
      completed: 'Livrée',
      'in-progress': 'En cours',
      pending: 'En attente',
      failed: 'Échouée',
      cancelled: 'Annulée',
    };
    return texts[status] || status;
  }

  // ==================== Info Window Content ====================

  private getDeliveryPersonInfo(person: DeliveryPerson): string {
    return `
      <div class="info-window">
        <h3>${person.name}</h3>
        <p><strong>Véhicule:</strong> ${person.vehicleType}</p>
        <p><strong>Statut:</strong> ${this.getStatusText(person.status)}</p>
        <p><strong>Livraisons assignées:</strong> ${person.assignedDeliveries ?? 0}</p>
        <p><strong>Téléphone:</strong> ${person.phone}</p>
        <p><strong>Note:</strong> ${person.rating ?? 'N/A'}</p>
      </div>
    `;
  }

  private getDeliveryInfo(delivery: Delivery): string {
    return `
      <div class="info-window">
        <h3>Commande ${delivery.orderId}</h3>
        <p><strong>Client:</strong> ${delivery.customerName}</p>
        <p><strong>Adresse:</strong> ${delivery.deliveryAddress}</p>
        <p><strong>Statut:</strong> ${this.getStatusText(delivery.status)}</p>
        <p><strong>Priorité:</strong> ${delivery.priority}</p>
        <p><strong>Heure estimée:</strong> ${delivery.estimatedDeliveryTime}</p>
      </div>
    `;
  }

  // ==================== Mock Geocoding ====================

  private parseAddressToCoordinates(address: string): google.maps.LatLngLiteral | null {
    const mockCoordinates: Record<string, google.maps.LatLngLiteral> = {
      paris: { lat: 48.8566, lng: 2.3522 },
      lyon: { lat: 45.7640, lng: 4.8357 },
      marseille: { lat: 43.2965, lng: 5.3698 },
      toulouse: { lat: 43.6047, lng: 1.4442 },
      nice: { lat: 43.7102, lng: 7.2620 },
    };

    const lowerAddress = address.toLowerCase();
    for (const [city, coords] of Object.entries(mockCoordinates)) {
      if (lowerAddress.includes(city)) {
        return coords;
      }
    }

    return { lat: 48.8566, lng: 2.3522 };
  }
}