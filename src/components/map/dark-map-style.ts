/** Google Maps night style tuned to the Rally dark palette (Android only; iOS follows the system). */
export const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#141A17' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#7C857F' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0A0E0C' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ visibility: 'on' }, { color: '#16271B' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#222B27' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#2B3530' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0F2233' }] },
];
