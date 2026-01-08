// src/environments/environment.ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api',
  socketUrl: 'http://localhost:8000',
  googleMapsApiKey: 'YOUR_GOOGLE_MAPS_API_KEY',
  appVersion: '1.0.0',
  defaultPageSize: 20,
  maxFileSize: 5 * 1024 * 1024, // 5MB
  allowedFileTypes: ['image/jpeg', 'image/png', 'application/pdf'],
  sessionTimeout: 30 * 60 * 1000, // 30 minutes
  refreshTokenInterval: 15 * 60 * 1000, // 15 minutes
  map: {
    defaultZoom: 12,
    defaultCenter: { lat: 48.8566, lng: 2.3522 }, // Paris
    maxZoom: 18,
    minZoom: 8
  },
  notifications: {
    position: 'top-right',
    timeout: 5000,
    maxNotifications: 5
  }
};