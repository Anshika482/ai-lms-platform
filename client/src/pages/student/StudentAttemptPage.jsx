import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, Save, Send } from 'lucide-react';
import { fetchAttempt, saveAttemptAnswers, submitQuizAttempt } from '../../api/attemptApi.js';

export default function StudentAttemptPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [remaining, setRemaining] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadAttempt = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAttempt(attemptId);
      setAttempt(data.attempt);
      setRemaining(data.attempt.remainingSeconds);
      const map = {};
      (data.attempt.savedAnswers || []).forEach((a) => {
        map[a.questionId] = a.answer;
      });
      setAnswers(map);
    } catch (err) {
      setError(err.message || 'Failed to load attempt');
    } finally {
      setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => {
    loadAttempt();
  }, [loadAttempt]);

  useEffect(() => {
    if (remaining === null || remaining <= 0 || attempt?.status !== 'in_progress') return;
    const timer = setInterval(() => {
      setRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [remaining, attempt?.status]);

  const handleSave = async () => {
    const payload = Object.entries(answers).map(([questionId, answer]) => ({
      questionId,
      answer,
    }));
    if (payload.length === 0) return;

    setSaving(true);
    setError('');
    setNotice('');
    try {
      await saveAttemptAnswers(attemptId, payload);
      setNotice('Answers saved.');
    } catch (err) {
      setError(err.message || 'Failed to save answers');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    if (!window.confirm('Submit your quiz attempt? You cannot change answers afterward.')) return;
    setSubmitting(true);
    setError('');
    try {
      const payload = Object.entries(answers).map(([questionId, answer]) => ({
        questionId,
        answer,
      }));
      if (payload.length > 0 && attempt?.status === 'in_progress') {
        await saveAttemptAnswers(attemptId, payload);
      }
      await submitQuizAttempt(attemptId);
      navigate('/student/results');
    } catch (err) {
      setError(err.message || 'Failed to submit attempt');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="text-sm text-[var(--color-text-muted)]">Loading quiz attempt...</div>;
  }

  if (!attempt) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error || 'Attempt not found'}
      </div>
    );
  }

  const isLocked = attempt.status !== 'in_progress';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold">Attempt #{attempt.attemptNumber}</h2>
          <p className="text-xs text-[var(--color-text-muted)] capitalize">
            Status: {attempt.status.replace('_', ' ')} &middot; Total Marks: {attempt.totalMarks}
          </p>
        </div>
        {remaining !== null && (
          <div className="inline-flex items-center gap-2 rounded-lg bg-amber-100 dark:bg-amber-950/50 px-3 py-1.5 text-sm font-semibold text-amber-800 dark:text-amber-300">
            <Clock className="h-4 w-4" />
            <span>
              {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
            </span>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="space-y-4">
        {(attempt.questions || []).map((q, idx) => (
          <div
            key={q.questionId}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold">
                {idx + 1}. {q.questionText}
              </p>
              <span className="text-xs text-[var(--color-text-muted)] shrink-0">
                {q.marks} pts
              </span>
            </div>

            {q.questionType === 'mcq' && (
              <div className="space-y-2">
                {q.options.map((opt) => (
                  <label key={opt} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="radio"
                      name={q.questionId}
                      disabled={isLocked}
                      checked={answers[q.questionId] === opt}
                      onChange={() => setAnswers({ ...answers, [q.questionId]: opt })}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {q.questionType === 'true_false' && (
              <div className="flex gap-4">
                {[true, false].map((val) => (
                  <label key={String(val)} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="radio"
                      name={q.questionId}
                      disabled={isLocked}
                      checked={answers[q.questionId] === val}
                      onChange={() => setAnswers({ ...answers, [q.questionId]: val })}
                    />
                    <span>{val ? 'True' : 'False'}</span>
                  </label>
                ))}
              </div>
            )}

            {q.questionType === 'short_answer' && (
              <textarea
                rows={3}
                disabled={isLocked}
                value={answers[q.questionId] || ''}
                onChange={(e) => setAnswers({ ...answers, [q.questionId]: e.target.value })}
                placeholder="Write your answer..."
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
              />
            )}
          </div>
        ))}
      </div>

      {!isLocked && (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-4 py-2 text-sm font-semibold hover:border-[var(--color-accent)] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Answers'}</span>
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Quiz'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
