import { useCallback, useEffect, useState } from 'react';
import { Check, ShieldBan } from 'lucide-react';
import {
  approveInstructor,
  fetchInstructors,
  suspendInstructor,
} from '../../api/adminApi.js';

export default function AdminInstructorsPage() {
  const [instructors, setInstructors] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchInstructors({ page: 1, limit: 50, status: statusFilter || undefined });
      setInstructors(data.instructors || []);
    } catch (err) {
      setError(err.message || 'Failed to load instructors');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSuspend = async (inst) => {
    const reason = window.prompt(`Enter suspension reason for ${inst.name}:`);
    if (!reason || !reason.trim()) return;
    setBusyId(inst.id);
    setError('');
    try {
      await suspendInstructor(inst.id, reason.trim());
      await load();
    } catch (err) {
      setError(err.message || 'Suspension failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleApprove = async (inst) => {
    setBusyId(inst.id);
    setError('');
    try {
      await approveInstructor(inst.id);
      await load();
    } catch (err) {
      setError(err.message || 'Approval failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Instructors</h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Manage instructor account statuses
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[var(--color-text-muted)]">Loading instructors...</div>
      ) : instructors.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          No instructors found.
        </div>
      ) : (
        <div className="space-y-3">
          {instructors.map((inst) => (
            <div
              key={inst.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="text-base font-semibold">{inst.name}</span>
                  <span className="rounded-full bg-slate-100 dark:bg-white/10 px-2.5 py-0.5 text-xs font-medium capitalize">
                    {inst.approvalStatus}
                  </span>
                </div>
                <p className="text-xs text-[var(--color-text-muted)]">{inst.email}</p>
              </div>
              <div className="flex items-center gap-2">
                {inst.approvalStatus === 'approved' && (
                  <button
                    type="button"
                    disabled={busyId === inst.id}
                    onClick={() => handleSuspend(inst)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <ShieldBan className="h-3.5 w-3.5" />
                    <span>Suspend</span>
                  </button>
                )}
                {(inst.approvalStatus === 'suspended' || inst.approvalStatus === 'rejected') && (
                  <button
                    type="button"
                    disabled={busyId === inst.id}
                    onClick={() => handleApprove(inst)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#3C8D78] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Re-approve</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
