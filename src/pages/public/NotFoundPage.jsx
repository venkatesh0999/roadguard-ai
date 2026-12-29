import { Link } from 'react-router-dom';
import { Compass, Home, Map } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-16">
      <div className="card max-w-md p-10 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-electric-50 text-electric-600 dark:bg-electric-500/15 dark:text-electric-400">
          <Compass className="h-8 w-8" />
        </div>
        <p className="font-display text-5xl font-extrabold text-navy-900 dark:text-white">404</p>
        <h1 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">Road Not Found</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Looks like this route took a detour. The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary">
            <Home className="h-4 w-4" />
            Back Home
          </Link>
          <Link to="/map" className="btn-secondary">
            <Map className="h-4 w-4" />
            Explore Map
          </Link>
        </div>
      </div>
    </div>
  );
}
