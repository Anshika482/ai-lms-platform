import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, ShieldAlert, Users } from 'lucide-react';
import { fetchInstructors } from '../../api/adminApi.js';

export default function AdminDashboardPage() {
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchInstructors({ page: 1, limit: 50 })
      .then((d) => setInstructors(d.instructors || []))
      .catch((err) => setError(err.message || 'Failed to load admin overview'))
      .finally(() => setLoading(false));
  }, []);

  const pending = instructors.filter((i) => i.approvalStatus === 'pending').length;
  const approved = instructors.filter((i) => i.approvalStatus === 'approved').length;
  const suspended = instructors.filter((i) => i.approvalStatus === 'suspended').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Admin Dashboard</h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Manage instructor applications and institutional governance
          </p>
        </div>
        <Link
          to="/admin/instructors/requests"
          className="rounded-lg bg-[#E87963] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          Review Pending Requests ({pending})
        </Link>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)]"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--color-text-muted)]">Pending Requests</span>
              <Clock className="h-5 w-5 text-[var(--color-highlight)]" />
            </div>
            <p className="mt-2 text-3xl font-bold">{pending}</p>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--color-text-muted)]">Approved Instructors</span>
              <CheckCircle2 className="h-5 w-5 text-[var(--color-accent)]" />
            </div>
            <p className="mt-2 text-3xl font-bold">{approved}</p>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--color-text-muted)]">Suspended</span>
              <ShieldAlert className="h-5 w-5 text-red-500" />
            </div>
            <p className="mt-2 text-3xl font-bold">{suspended}</p>
          </div>
        </div>
      )}
    </div>
  );
}
