import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';

export default function NotFoundPage() {
  const { user } = useAuth();
  const homePath = user
    ? user.role === 'instructor'
      ? '/instructor/dashboard'
      : '/student/dashboard'
    : '/login';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-page)] px-4">
      <div className="max-w-md w-full rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center shadow-sm space-y-4">
        <p className="text-sm font-semibold text-[var(--color-accent)]">404</p>
        <h1 className="text-2xl font-bold text-[var(--color-text)]">Page Not Found</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          The page you requested does not exist or you do not have access to it.
        </p>
        <Link
          to={homePath}
          className="inline-block rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
