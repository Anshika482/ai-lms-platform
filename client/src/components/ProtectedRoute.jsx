import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-page)] text-[var(--color-text)]">
        <div className="text-sm font-medium text-[var(--color-text-muted)]">Loading session...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'instructor'
        ? '/instructor/dashboard'
        : user.role === 'admin'
          ? '/admin/dashboard'
          : '/student/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
