import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '../../config/constants';
import { isValidLatitude, isValidLongitude } from '../../utils/geo';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function Recenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (isValidLatitude(lat) && isValidLongitude(lng)) {
      map.flyTo([Number(lat), Number(lng)], Math.max(map.getZoom(), 15), { duration: 0.6 });
    }
  }, [lat, lng, map]);
  return null;
}

function PickerEvents({ onChange }) {
  useMapEvents({
    click(e) {
      onChange?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export function LocationPickerMap({ latitude, longitude, onChange, height = '280px' }) {
  const hasCoords = isValidLatitude(latitude) && isValidLongitude(longitude);
  const center = hasCoords ? [Number(latitude), Number(longitude)] : DEFAULT_MAP_CENTER;
  const zoom = hasCoords ? 16 : DEFAULT_MAP_ZOOM;

  return (
    <div
      style={{ height }}
      className="overflow-hidden rounded-2xl border border-slate-200 dark:border-navy-700"
    >
      <MapContainer center={center} zoom={zoom} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <PickerEvents onChange={onChange} />
        {hasCoords && (
          <>
            <Recenter lat={latitude} lng={longitude} />
            <Marker
              draggable
              position={[Number(latitude), Number(longitude)]}
              eventHandlers={{
                dragend(e) {
                  const pos = e.target.getLatLng();
                  onChange?.(pos.lat, pos.lng);
                },
              }}
            />
          </>
        )}
      </MapContainer>
    </div>
  );
}
