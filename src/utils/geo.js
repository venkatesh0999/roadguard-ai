/**
 * Calculates Haversine distance in meters between two GPS coordinates.
 */
export function calculateDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function isValidLatitude(lat) {
  const num = Number(lat);
  return Number.isFinite(num) && num >= -90 && num <= 90;
}

export function isValidLongitude(lng) {
  const num = Number(lng);
  return Number.isFinite(num) && num >= -180 && num <= 180;
}

export function formatCoords(lat, lng) {
  if (!isValidLatitude(lat) || !isValidLongitude(lng)) return 'Not set';
  return `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`;
}

export function formatDistance(meters) {
  if (!Number.isFinite(meters)) return '';
  if (meters < 1000) return `${Math.round(meters)} m away`;
  return `${(meters / 1000).toFixed(2)} km away`;
}

/**
 * Free OpenStreetMap Nominatim reverse geocoding (respecting fair-use).
 * Returns { address, city } or null on network failure.
 */
export async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1`,
      {
        headers: {
          Accept: 'application/json',
        },
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address || {};
    const city =
      addr.city || addr.town || addr.village || addr.municipality || addr.county || addr.state_district || '';
    return {
      address: data?.display_name || '',
      city,
    };
  } catch {
    return null;
  }
}

/**
 * Free OpenStreetMap Nominatim forward location search.
 */
export async function searchLocation(query) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 3) return [];
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(trimmed)}&limit=5&addressdetails=1`,
      {
        headers: {
          Accept: 'application/json',
        },
      }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (Array.isArray(data) ? data : []).map((item) => ({
      displayName: item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      city:
        item.address?.city ||
        item.address?.town ||
        item.address?.village ||
        item.address?.county ||
        '',
    }));
  } catch {
    return [];
  }
}

export function getGoogleMapsUrl(lat, lng) {
  if (!isValidLatitude(lat) || !isValidLongitude(lng)) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function getGoogleMapsDirectionsUrl(lat, lng) {
  if (!isValidLatitude(lat) || !isValidLongitude(lng)) return '';
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function getOpenStreetMapUrl(lat, lng) {
  if (!isValidLatitude(lat) || !isValidLongitude(lng)) return '';
  return `https://www.openstreetmap.org/?mlat=${encodeURIComponent(lat)}&mlon=${encodeURIComponent(
    lng
  )}#map=17/${encodeURIComponent(lat)}/${encodeURIComponent(lng)}`;
}
