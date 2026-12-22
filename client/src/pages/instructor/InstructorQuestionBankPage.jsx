import { useCallback, useEffect, useState } from 'react';
import { Check, CheckCircle2, Clock, HelpCircle, ListChecks, TextCursor, ToggleLeft, Trash2, X } from 'lucide-react';
import {
  StudentPageContainer,
  PageHeader,
  StatStrip,
  IconRow,
  Badge,
  SkeletonRows,
  EmptyState,
} from '../../components/student/StudentUI.jsx';
import { fetchInstructorCourses } from '../../api/courseApi.js';
import {
  approveQuestion,
  deleteQuestion,
  fetchQuestions,
  rejectQuestion,
} from '../../api/questionApi.js';

export default function InstructorQuestionBankPage() {
  const [courses, setCourses] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ courseId: '', questionType: '', approvalStatus: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchInstructorCourses({ page: 1, limit: 50 })
      .then((d) => setCourses(d.courses || []))
      .catch(() => {});
  }, []);

  const loadQuestions = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchQuestions({ page, limit: 10, ...filters });
        setQuestions(data.questions || []);
        setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
      } catch (err) {
        setError(err.message || 'Failed to load questions');
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    loadQuestions(1);
  }, [loadQuestions]);

  const handleApprove = async (id) => {
    setError('');
    try {
      await approveQuestion(id);
      await loadQuestions(pagination.page);
    } catch (err) {
      setError(err.message || 'Failed to approve question');
    }
  };

  const handleReject = async (id) => {
    setError('');
    try {
      await rejectQuestion(id);
      await loadQuestions(pagination.page);
    } catch (err) {
      setError(err.message || 'Failed to reject question');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this question?')) return;
    setError('');
    try {
      await deleteQuestion(id);
      await loadQuestions(pagination.page);
    } catch (err) {
      setError(err.message || 'Failed to delete question');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Question Bank</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          Review, approve, reject, and manage course questions
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <select
          value={filters.courseId}
          onChange={(e) => setFilters({ ...filters, courseId: e.target.value })}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-3 py-2 text-sm"
        >
          <option value="">All Courses</option>
          {courses.map((c) => (
            <option key={c._id} value={c._id}>
              {c.title}
            </option>
          ))}
        </select>
        <select
          value={filters.questionType}
          onChange={(e) => setFilters({ ...filters, questionType: e.target.value })}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-3 py-2 text-sm"
        >
          <option value="">All Types</option>
          <option value="mcq">MCQ</option>
          <option value="true_false">True / False</option>
          <option value="short_answer">Short Answer</option>
        </select>
        <select
          value={filters.approvalStatus}
          onChange={(e) => setFilters({ ...filters, approvalStatus: e.target.value })}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="text-sm text-[var(--color-text-muted)]">Loading questions...</div>
      ) : questions.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          No questions found.
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <div
              key={q.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-medium">{q.questionText}</p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {q.questionType} &middot; {q.difficulty} &middot; Approval:{' '}
                  <span className="font-semibold capitalize">{q.approvalStatus}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {q.approvalStatus !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => handleApprove(q.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Approve</span>
                  </button>
                )}
                {q.approvalStatus !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => handleReject(q.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium hover:border-amber-400"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(q.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-[var(--color-text-muted)]">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadQuestions(pagination.page - 1)}
              className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadQuestions(pagination.page + 1)}
              className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
