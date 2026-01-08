// src/environments/environment.prod.ts
export const environment = {
  production: true,
  apiUrl: 'https://api.yourdomain.com/api',
  socketUrl: 'https://api.yourdomain.com',
  googleMapsApiKey: 'YOUR_PRODUCTION_GOOGLE_MAPS_API_KEY',
  appVersion: '1.0.0',
  defaultPageSize: 20,
  maxFileSize: 5 * 1024 * 1024,
  allowedFileTypes: ['image/jpeg', 'image/png', 'application/pdf'],
  sessionTimeout: 30 * 60 * 1000,
  refreshTokenInterval: 15 * 60 * 1000,
  map: {
    defaultZoom: 12,
    defaultCenter: { lat: 48.8566, lng: 2.3522 },
    maxZoom: 18,
    minZoom: 8
  },
  notifications: {
    position: 'top-right',
    timeout: 5000,
    maxNotifications: 5
  }
};