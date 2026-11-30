import { useCallback, useEffect, useRef, useState } from 'react';
import { GeoLocationData } from '../types/saheli';

export type GeoPermissionState = 'prompt' | 'granted' | 'denied' | 'iframe_blocked' | 'unknown';

function extractLocalityTag(displayName: string, lat: number, lon: number): string {
  const parts = displayName
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]}, ${parts[1]}`;
  }
  return parts[0] || `${lat.toFixed(3)}° N, ${lon.toFixed(3)}° E`;
}

export function useGeolocation(initial?: GeoLocationData) {
  const [location, setLocation] = useState<GeoLocationData | undefined>(initial);
  const [permissionState, setPermissionState] = useState<GeoPermissionState>('unknown');
  const [loading, setLoading] = useState(false);
  const [watching, setWatching] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'permissions' in navigator) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((res) => {
          setPermissionState(res.state as GeoPermissionState);
          res.onchange = () => setPermissionState(res.state as GeoPermissionState);
        })
        .catch(() => {});
    }
  }, []);

  const reverseGeocode = async (lat: number, lon: number): Promise<{ full: string; tag: string }> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`
      );
      if (!response.ok) throw new Error('Geocoder unavailable');
      const data = await response.json();
      const full = data.display_name || `${lat.toFixed(5)}° N, ${lon.toFixed(5)}° E`;
      return { full, tag: extractLocalityTag(full, lat, lon) };
    } catch {
      const fallback = `Exact GPS Pin (${lat.toFixed(5)}° N, ${lon.toFixed(5)}° E)`;
      return { full: fallback, tag: `${lat.toFixed(3)}° N, ${lon.toFixed(3)}° E` };
    }
  };

  const searchPlaceOrCoords = useCallback(async (query: string): Promise<boolean> => {
    const trimmed = query.trim();
    if (!trimmed) return false;
    setLoading(true);
    setStatusMessage(null);

    const coordMatch = trimmed.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
    if (coordMatch) {
      const lat = Number(coordMatch[1]);
      const lon = Number(coordMatch[2]);
      const geo = await reverseGeocode(lat, lon);
      setLocation((prev) => ({
        latitude: lat,
        longitude: lon,
        accuracyMeters: 10,
        addressLabel: geo.full,
        localityTag: geo.tag,
        landmarkNote: prev?.landmarkNote,
        source: 'place_search',
        updatedAt: new Date().toISOString(),
      }));
      setLoading(false);
      setStatusMessage('Locked onto exact coordinates.');
      return true;
    }

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(trimmed)}`
      );
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const lat = Number(data[0].lat);
        const lon = Number(data[0].lon);
        const full = data[0].display_name || trimmed;
        setLocation((prev) => ({
          latitude: lat,
          longitude: lon,
          accuracyMeters: 30,
          addressLabel: full,
          localityTag: extractLocalityTag(full, lat, lon),
          landmarkNote: prev?.landmarkNote,
          source: 'place_search',
          updatedAt: new Date().toISOString(),
        }));
        setLoading(false);
        setStatusMessage(`Pin set to ${extractLocalityTag(full, lat, lon)}.`);
        return true;
      }
      setLoading(false);
      setStatusMessage('No matching place found. Try adding district or state (e.g., "Paterhi Belsar, Bihar").');
      return false;
    } catch {
      setLoading(false);
      setStatusMessage('Place lookup unavailable right now. Use presets or tap the map grid.');
      return false;
    }
  }, []);

  const requestCurrentLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setStatusMessage('Browser geolocation is not supported. Search your town/landmark below.');
      return;
    }

    setLoading(true);
    setStatusMessage('Requesting browser location permission...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setPermissionState('granted');
        const { latitude, longitude, accuracy } = pos.coords;
        const geo = await reverseGeocode(latitude, longitude);
        setLocation((prev) => ({
          latitude,
          longitude,
          accuracyMeters: Math.round(accuracy),
          addressLabel: geo.full,
          localityTag: geo.tag,
          landmarkNote: prev?.landmarkNote,
          source: 'gps',
          updatedAt: new Date().toISOString(),
        }));
        setLoading(false);
        setStatusMessage(`Live GPS locked (±${Math.round(accuracy)}m accuracy).`);
      },
      (err) => {
        setLoading(false);
        const msg = (err.message || '').toLowerCase();
        if (msg.includes('permissions policy') || msg.includes('disallowed')) {
          setPermissionState('iframe_blocked');
          setStatusMessage(
            'Embedded preview iframe blocks GPS prompt. Open in a full browser tab for native GPS, or enter your exact town/village below.'
          );
        } else if (err.code === err.PERMISSION_DENIED) {
          setPermissionState('denied');
          setStatusMessage(
            'Location permission was blocked in browser site settings. Allow Location in your browser address bar, or enter your exact place below.'
          );
        } else {
          setStatusMessage('GPS signal timed out. Try again or enter your exact town/landmark below.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }, []);

  const toggleLiveWatch = useCallback(() => {
    if (!navigator.geolocation) return;

    if (watching && watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      setWatching(false);
      setStatusMessage('Live GPS watch stopped.');
      return;
    }

    setWatching(true);
    setStatusMessage('Starting continuous GPS tracking...');
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        setPermissionState('granted');
        const { latitude, longitude, accuracy } = pos.coords;
        const geo = await reverseGeocode(latitude, longitude);
        setLocation((prev) => ({
          latitude,
          longitude,
          accuracyMeters: Math.round(accuracy),
          addressLabel: geo.full,
          localityTag: geo.tag,
          landmarkNote: prev?.landmarkNote,
          source: 'gps',
          updatedAt: new Date().toISOString(),
        }));
      },
      () => {
        setWatching(false);
        setStatusMessage('Continuous GPS watch unavailable in this window. Use manual pin or search.');
      },
      { enableHighAccuracy: true, maximumAge: 3000 }
    );
  }, [watching]);

  return {
    location,
    setLocation,
    permissionState,
    loading,
    watching,
    statusMessage,
    requestCurrentLocation,
    toggleLiveWatch,
    searchPlaceOrCoords,
  };
}
