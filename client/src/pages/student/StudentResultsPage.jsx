import { useEffect, useState } from 'react';
import { fetchStudentResultById, fetchStudentResults } from '../../api/resultApi.js';

export default function StudentResultsPage() {
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStudentResults({ page: 1, limit: 20 })
      .then((d) => setResults(d.results || []))
      .catch((err) => setError(err.message || 'Failed to load results'))
      .finally(() => setLoading(false));
  }, []);

  const openDetail = async (attemptId) => {
    setError('');
    try {
      const data = await fetchStudentResultById(attemptId);
      setSelected(data.result);
    } catch (err) {
      setError(err.message || 'Failed to load result details');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Quiz Results</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          View your submitted quiz scores and instructor feedback
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[var(--color-text-muted)]">Loading results...</div>
      ) : results.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          No submitted quiz results yet.
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((r) => (
            <div
              key={r.attemptId}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm"
            >
              <div>
                <h3 className="text-base font-semibold">{r.quizTitle}</h3>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {r.courseTitle} &middot; Attempt #{r.attemptNumber} &middot; Review:{' '}
                  <span className="capitalize font-medium">{r.reviewStatus.replace('_', ' ')}</span>
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-bold">
                    {r.score} / {r.totalMarks} ({r.percentage}%)
                  </p>
                  <span
                    className={`text-xs font-semibold ${
                      r.passed ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {r.passed ? 'Passed' : 'Not Passed'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openDetail(r.attemptId)}
                  className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium hover:border-[var(--color-accent)]"
                >
                  Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">
              {selected.quiz?.title} — Attempt #{selected.attemptNumber}
            </h3>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-xs text-[var(--color-text-muted)] hover:underline"
            >
              Close
            </button>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {selected.questions.map((q, idx) => (
              <div key={q.questionId} className="py-3 space-y-1">
                <p className="text-sm font-medium">
                  {idx + 1}. {q.questionText}
                </p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Your Answer: {String(q.submittedAnswer ?? 'No answer')} &middot; Marks:{' '}
                  {q.marksAwarded} / {q.maxMarks}
                </p>
                {q.feedback && (
                  <p className="text-xs text-[var(--color-accent)]">
                    Instructor Feedback: {q.feedback}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
