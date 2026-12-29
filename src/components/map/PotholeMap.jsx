import { useEffect, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Circle,
  Popup,
  Marker,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, SEVERITY_META } from '../../config/constants';
import { SeverityBadge, StatusBadge } from '../common/Badges';
import { formatDate } from '../../utils/sanitize';
import { isValidLatitude, isValidLongitude } from '../../utils/geo';

// Fix default Leaflet marker icon paths in Vite builds
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function MapViewportController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && isValidLatitude(center[0]) && isValidLongitude(center[1])) {
      map.flyTo(center, zoom ?? map.getZoom(), { duration: 0.7 });
    }
  }, [center, zoom, map]);
  return null;
}

function ClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

const SEVERITY_WEIGHT = { Low: 1, Medium: 2, High: 3, Critical: 4 };

export function PotholeMap({
  reports = [],
  center = DEFAULT_MAP_CENTER,
  zoom = DEFAULT_MAP_ZOOM,
  height = '520px',
  showHeatmap = false,
  userLocation = null,
  pickedLocation = null,
  onPickLocation = null,
  interactive = true,
}) {
  const [mapCenter, setMapCenter] = useState(center);

  useEffect(() => {
    setMapCenter(center);
  }, [center]);

  const validReports = reports.filter(
    (r) => isValidLatitude(r.latitude) && isValidLongitude(r.longitude)
  );

  return (
    <div
      style={{ height }}
      className="relative w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-navy-800"
    >
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        scrollWheelZoom={interactive}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapViewportController center={center} zoom={zoom} />
        {onPickLocation && <ClickHandler onMapClick={onPickLocation} />}

        {/* Optional lightweight damage density heatmap overlay using translucent Leaflet circles */}
        {showHeatmap &&
          validReports.map((r) => {
            const weight = SEVERITY_WEIGHT[r.severity] || 2;
            const color = SEVERITY_META[r.severity]?.color || '#f97316';
            return (
              <Circle
                key={`heat-${r.id}`}
                center={[r.latitude, r.longitude]}
                radius={180 * weight}
                pathOptions={{
                  color: 'transparent',
                  fillColor: color,
                  fillOpacity: 0.2,
                }}
              />
            );
          })}

        {/* Report severity markers */}
        {validReports.map((r) => {
          const color =
            r.report_status === 'Resolved'
              ? '#10b981'
              : SEVERITY_META[r.severity]?.color || '#f97316';
          return (
            <CircleMarker
              key={r.id}
              center={[r.latitude, r.longitude]}
              radius={r.severity === 'Critical' ? 10 : 8}
              pathOptions={{
                color: '#ffffff',
                weight: 2,
                fillColor: color,
                fillOpacity: 0.92,
              }}
            >
              <Popup minWidth={230} maxWidth={280}>
                <div className="space-y-2 text-slate-900 dark:text-slate-100">
                  {r.image_url && (
                    <img
                      src={r.image_url}
                      alt={r.title}
                      className="h-28 w-full rounded-lg object-cover"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-electric-600 dark:text-electric-400">
                      {r.report_code}
                    </span>
                    <StatusBadge status={r.report_status} />
                  </div>
                  <h4 className="text-sm font-bold leading-snug">{r.title}</h4>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SeverityBadge severity={r.severity} />
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-navy-800 dark:text-slate-300">
                      {r.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {r.address || `${Number(r.latitude).toFixed(4)}, ${Number(r.longitude).toFixed(4)}`}
                  </p>
                  <p className="text-[11px] text-slate-400">Reported {formatDate(r.created_at)}</p>
                  <div className="flex gap-2 pt-1">
                    <Link
                      to={`/reports/${r.id}`}
                      className="text-xs font-semibold text-electric-600 hover:underline dark:text-electric-400"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

        {/* User current GPS location dot */}
        {userLocation &&
          isValidLatitude(userLocation.lat) &&
          isValidLongitude(userLocation.lng) && (
            <CircleMarker
              center={[userLocation.lat, userLocation.lng]}
              radius={8}
              pathOptions={{
                color: '#1562f5',
                weight: 3,
                fillColor: '#59a8ff',
                fillOpacity: 1,
              }}
            >
              <Popup>Your current GPS location</Popup>
            </CircleMarker>
          )}

        {/* Selected pin when reporting from map */}
        {pickedLocation &&
          isValidLatitude(pickedLocation.lat) &&
          isValidLongitude(pickedLocation.lng) && (
            <Marker position={[pickedLocation.lat, pickedLocation.lng]}>
              <Popup>
                <div className="space-y-1.5 text-xs">
                  <p className="font-bold">Selected Location</p>
                  <p className="font-mono">
                    {pickedLocation.lat.toFixed(5)}, {pickedLocation.lng.toFixed(5)}
                  </p>
                  <Link
                    to={`/report?lat=${pickedLocation.lat.toFixed(6)}&lng=${pickedLocation.lng.toFixed(6)}`}
                    className="inline-block rounded bg-electric-600 px-2.5 py-1 font-semibold text-white hover:bg-electric-700"
                  >
                    Report Pothole Here
                  </Link>
                </div>
              </Popup>
            </Marker>
          )}
      </MapContainer>
    </div>
  );
}
