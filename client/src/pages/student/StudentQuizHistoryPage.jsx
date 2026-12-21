import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchStudentQuizHistory } from '../../api/studentQuizApi.js';

export default function StudentQuizHistoryPage() {
  const { quizId } = useParams();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStudentQuizHistory(quizId)
      .then((d) => setHistory(d.history || []))
      .catch((err) => setError(err.message || 'Failed to load quiz history'))
      .finally(() => setLoading(false));
  }, [quizId]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Quiz Attempt History</h2>
        <p className="text-sm text-[var(--color-text-muted)]">Quiz ID: {quizId}</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[var(--color-text-muted)]">Loading history...</div>
      ) : history.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          No attempts recorded for this quiz yet.
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] divide-y divide-[var(--color-border)] shadow-sm">
          {history.map((h) => (
            <div key={h.attemptId} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-semibold">Attempt #{h.attemptNumber}</p>
                <p className="text-xs text-[var(--color-text-muted)] capitalize">
                  Status: {h.status.replace('_', ' ')} &middot; Review:{' '}
                  {h.reviewStatus.replace('_', ' ')}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold">
                  {h.score !== null ? `${h.score} / ${h.totalMarks} (${h.percentage}%)` : 'In Progress'}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
