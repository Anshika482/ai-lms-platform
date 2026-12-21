import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { History, Play } from 'lucide-react';
import { startQuizAttempt } from '../../api/attemptApi.js';

export default function StudentQuizzesPage() {
  const navigate = useNavigate();
  const [quizId, setQuizId] = useState('');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  const handleStart = async (e) => {
    e.preventDefault();
    const trimmed = quizId.trim();
    if (!trimmed) return;
    setStarting(true);
    setError('');
    try {
      const data = await startQuizAttempt(trimmed);
      navigate(`/student/attempts/${data.attempt.id}`);
    } catch (err) {
      setError(err.message || 'Unable to start quiz attempt');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Quizzes</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          Start an enrolled course quiz or view your quiz attempt history
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleStart}
        className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm space-y-4 max-w-xl"
      >
        <div>
          <label htmlFor="quiz-id-input" className="block text-sm font-medium mb-1.5">
            Quiz ID
          </label>
          <input
            id="quiz-id-input"
            type="text"
            required
            value={quizId}
            onChange={(e) => setQuizId(e.target.value)}
            placeholder="Enter published Quiz ID"
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={starting || !quizId.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            <span>{starting ? 'Starting...' : 'Start Quiz Attempt'}</span>
          </button>

          {quizId.trim() && (
            <Link
              to={`/student/quizzes/${quizId.trim()}/history`}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium hover:border-[var(--color-accent)]"
            >
              <History className="h-4 w-4" />
              <span>View History</span>
            </Link>
          )}
        </div>
      </form>
    </div>
  );
}
