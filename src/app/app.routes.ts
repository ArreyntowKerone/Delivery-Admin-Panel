// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

/**
 * Centralized route configuration for the entire application.
 * Uses lazy loading for all feature modules to optimize initial bundle size.
 */
export const routes: Routes = [
  // Public Routes (no auth required)
  {
    path: 'login',
    loadComponent: () =>
      import('./modules/auth/pages/login/login').then(
        (m) => m.LoginComponent
      ),
    title: 'Connexion - Delivery Admin Panel',
  },

  // Protected Routes (require authentication)
  {
    path: '',
    canActivate: [authGuard],
    children: [
      // Default route after login
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./modules/dashboard/pages/main/dashboard').then(
            (m) => m.DashboardComponent
          ),
        title: 'Tableau de bord',
        data: { roles: ['admin', 'manager', 'supervisor'], breadcrumb: 'Accueil' },
      },

      {
        path: 'delivery-persons',
        loadComponent: () =>
          import('./modules/delivery-persons/pages/list/delivery-persons').then(
            (m) => m.DeliveryPersonsComponent
          ),
        title: 'Livreurs',
        data: {
          roles: ['admin', 'manager'],
          breadcrumb: 'Livreurs',
        },
      },

      {
        path: 'deliveries',
        loadComponent: () =>
          import('./modules/deliveries/pages/assign/deliveries').then(
            (m) => m.DeliveriesComponent
          ),
        title: 'Livraisons',
        data: {
          roles: ['admin', 'manager', 'supervisor'],
          breadcrumb: 'Livraisons',
        },
      },

      {
        path: 'tracking',
        loadComponent: () =>
          import('./modules/tracking/pages/map/tracking').then(
            (m) => m.TrackingComponent
          ),
        title: 'Suivi en temps réel',
        data: {
          roles: ['admin', 'manager', 'supervisor'],
          breadcrumb: 'Suivi',
        },
      },

      {
        path: 'reports',
        loadComponent: () =>
          import('./modules/reports/pages/analytics/reports').then(
            (m) => m.ReportsComponent
          ),
        title: 'Rapports & Statistiques',
        data: {
          roles: ['admin', 'manager'],
          breadcrumb: 'Rapports',
        },
      },

      // Default redirect inside protected area
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
    ],
  },

  // Global redirects
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full',
  },

  // Wildcard - always last
//   {
//     path: '**',
//     redirectTo: '/dashboard',
//   },
];