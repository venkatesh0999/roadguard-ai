import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Crosshair, Flame, PlusCircle, RotateCcw } from 'lucide-react';
import { getPublicReports } from '../../services/reportService';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, SEVERITY_LEVELS } from '../../config/constants';
import { searchLocation } from '../../utils/geo';
import { useToast } from '../../contexts/ToastContext';

const LazyPotholeMap = lazy(() =>
  import('../../components/map/PotholeMap').then((m) => ({ default: m.PotholeMap }))
);

export function MapPage() {
  const { toast } = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showHeatmap, setShowHeatmap] = useState(false);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [center, setCenter] = useState(DEFAULT_MAP_CENTER);
  const [zoom, setZoom] = useState(DEFAULT_MAP_ZOOM);
  const [userLocation, setUserLocation] = useState(null);
  const [pickedLocation, setPickedLocation] = useState(null);

  useEffect(() => {
    setLoading(true);
    getPublicReports()
      .then((data) => {
        setReports(data || []);
        if (data?.length > 0) {
          setCenter([data[0].latitude, data[0].longitude]);
          setZoom(12);
        }
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (severityFilter !== 'ALL' && r.severity !== severityFilter) return false;
      if (statusFilter === 'Pending' && !['Submitted', 'Under Review'].includes(r.report_status)) {
        return false;
      }
      if (statusFilter === 'Verified' && !['Verified', 'Repair in Progress'].includes(r.report_status)) {
        return false;
      }
      if (statusFilter === 'Repaired' && r.report_status !== 'Resolved') return false;
      return true;
    });
  }, [reports, severityFilter, statusFilter]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (query.trim().length < 3) {
      toast.info('Type at least 3 characters to search a place.');
      return;
    }
    const found = await searchLocation(query);
    setResults(found);
    if (found.length === 0) toast.warning('No matching locations found.');
  };

  const handleLocate = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is unavailable in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setCenter([coords.lat, coords.lng]);
        setZoom(15);
        toast.success('Centered on your GPS location.');
      },
      () => toast.error('Location permission denied or unavailable.')
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Interactive Pothole Map
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Click anywhere on the map to place a pin and report road damage from that exact GPS spot.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowHeatmap((v) => !v)}
            className={`py-2 text-xs ${showHeatmap ? 'btn-primary bg-orange-600 hover:bg-orange-700' : 'btn-secondary'}`}
          >
            <Flame className="h-4 w-4" />
            {showHeatmap ? 'Heatmap: ON' : 'Density Heatmap'}
          </button>
          <button type="button" onClick={handleLocate} className="btn-secondary py-2 text-xs">
            <Crosshair className="h-4 w-4 text-electric-600" />
            My Location
          </button>
          <Link
            to={
              pickedLocation
                ? `/report?lat=${pickedLocation.lat.toFixed(6)}&lng=${pickedLocation.lng.toFixed(6)}`
                : '/report'
            }
            className="btn-primary py-2 text-xs"
          >
            <PlusCircle className="h-4 w-4" />
            Report Here
          </Link>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="card grid grid-cols-1 gap-3 p-4 lg:grid-cols-12">
        <form onSubmit={handleSearch} className="relative flex gap-2 lg:col-span-5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search street, area, or city..."
              className="input-field py-2 pl-9 text-xs"
            />
          </div>
          <button type="submit" className="btn-secondary py-2 text-xs">Search</button>

          {results.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-[999] mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl dark:border-navy-700 dark:bg-navy-900">
              {results.map((r, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setCenter([r.lat, r.lng]);
                    setZoom(15);
                    setPickedLocation({ lat: r.lat, lng: r.lng });
                    setResults([]);
                    setQuery(r.displayName.split(',')[0]);
                  }}
                  className="block w-full border-b border-slate-100 px-3 py-2 text-left text-xs hover:bg-slate-50 dark:border-navy-800 dark:hover:bg-navy-800"
                >
                  {r.displayName}
                </button>
              ))}
            </div>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2 lg:col-span-7 lg:justify-end">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-navy-700 dark:bg-navy-950"
          >
            <option value="ALL">All Severities</option>
            {SEVERITY_LEVELS.map((s) => (
              <option key={s} value={s}>{s} Severity</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-navy-700 dark:bg-navy-950"
          >
            <option value="ALL">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Verified">Verified / Active</option>
            <option value="Repaired">Repaired</option>
          </select>

          {(severityFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSeverityFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold text-electric-600 hover:bg-electric-50 dark:text-electric-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          {[
            { label: 'Low', color: 'bg-blue-500' },
            { label: 'Medium', color: 'bg-orange-500' },
            { label: 'High', color: 'bg-amber-600' },
            { label: 'Critical', color: 'bg-red-500' },
            { label: 'Repaired', color: 'bg-emerald-500' },
          ].map((l) => (
            <span key={l.label} className="inline-flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${l.color}`} />
              {l.label}
            </span>
          ))}
        </div>
        <span>
          {loading ? 'Loading markers...' : `Showing ${filtered.length} report${filtered.length === 1 ? '' : 's'}`}
        </span>
      </div>

      <Suspense
        fallback={
          <div className="card flex h-[560px] items-center justify-center text-sm text-slate-500">
            Loading OpenStreetMap...
          </div>
        }
      >
        <LazyPotholeMap
          reports={filtered}
          center={center}
          zoom={zoom}
          height="560px"
          showHeatmap={showHeatmap}
          userLocation={userLocation}
          pickedLocation={pickedLocation}
          onPickLocation={(lat, lng) => setPickedLocation({ lat, lng })}
        />
      </Suspense>
    </div>
  );
}
