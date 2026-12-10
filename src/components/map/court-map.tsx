import { useEffect, useRef } from 'react';
import { Platform, StyleSheet } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';

import { CITY_CENTER } from '@/data/mock';
import { useTheme } from '@/theme';

import { CourtPin } from './court-pin';
import { darkMapStyle } from './dark-map-style';
import type { CourtMapProps } from './types';

/**
 * Native map: Apple Maps on iOS, Google Maps on Android, with custom pins.
 * Selecting a court eases the camera so the pin sits in the visible area above
 * the sheet, not under it.
 */
export function CourtMap({ courts, selectedId, onSelect, topInset, bottomInset }: CourtMapProps) {
  const ref = useRef<MapView>(null);
  const { scheme } = useTheme();

  useEffect(() => {
    const court = courts.find((c) => c.id === selectedId);
    if (!court || !ref.current) return;
    ref.current.animateToRegion(
      {
        latitude: court.coordinate.latitude - 0.0045, // nudge up, above the preview card
        longitude: court.coordinate.longitude,
        latitudeDelta: 0.03,
        longitudeDelta: 0.03,
      },
      450,
    );
  }, [selectedId, courts]);

  return (
    <MapView
      ref={ref}
      provider={PROVIDER_DEFAULT}
      style={StyleSheet.absoluteFill}
      initialRegion={{ ...CITY_CENTER, latitudeDelta: 0.06, longitudeDelta: 0.06 }}
      mapPadding={{ top: topInset, bottom: bottomInset, left: 0, right: 0 }}
      userInterfaceStyle={scheme}
      customMapStyle={Platform.OS === 'android' && scheme === 'dark' ? darkMapStyle : []}
      showsPointsOfInterests={false}
      showsCompass={false}
      toolbarEnabled={false}
      onPress={(e) => {
        if (e.nativeEvent.action !== 'marker-press') onSelect(null);
      }}>
      {courts.map((c) => (
        <Marker
          key={`${c.id}-${c.id === selectedId}`}
          coordinate={c.coordinate}
          anchor={{ x: 0.5, y: 1 }}
          zIndex={c.id === selectedId ? 10 : 1}
          tracksViewChanges={Platform.OS === 'ios'}
          onPress={(e) => {
            e.stopPropagation();
            onSelect(c.id);
          }}>
          <CourtPin court={c} selected={c.id === selectedId} animated={Platform.OS === 'ios'} />
        </Marker>
      ))}
    </MapView>
  );
}
