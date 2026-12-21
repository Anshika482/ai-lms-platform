import { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  approveInstructor,
  fetchPendingInstructors,
  rejectInstructor,
} from '../../api/adminApi.js';

export default function AdminInstructorRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const loadPending = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchPendingInstructors();
      setRequests(data.instructors || []);
    } catch (err) {
      setError(err.message || 'Failed to load pending requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const handleApprove = async (inst) => {
    setBusyId(inst.id);
    setError('');
    try {
      await approveInstructor(inst.id);
      await loadPending();
    } catch (err) {
      setError(err.message || 'Approval failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (inst) => {
    const reason = window.prompt(`Enter rejection reason for ${inst.name}:`);
    if (!reason || !reason.trim()) return;
    setBusyId(inst.id);
    setError('');
    try {
      await rejectInstructor(inst.id, reason.trim());
      await loadPending();
    } catch (err) {
      setError(err.message || 'Rejection failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Instructor Applications</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          Review, approve, or reject pending instructor registrations
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[var(--color-text-muted)]">Loading applications...</div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          No pending instructor applications.
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((inst) => (
            <div
              key={inst.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm"
            >
              <div className="space-y-1">
                <h3 className="text-base font-semibold">{inst.name}</h3>
                <p className="text-xs text-[var(--color-text-muted)]">{inst.email}</p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {inst.designation || 'Faculty'} &middot; {inst.department || 'Department'} &middot;{' '}
                  {inst.institution || 'Institution'}
                </p>
                {inst.qualifications && (
                  <p className="text-xs text-[var(--color-text)] pt-1">{inst.qualifications}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === inst.id}
                  onClick={() => handleApprove(inst)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#3C8D78] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  disabled={busyId === inst.id}
                  onClick={() => handleReject(inst)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Reject</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
