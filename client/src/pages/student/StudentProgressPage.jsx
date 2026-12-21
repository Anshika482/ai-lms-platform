import { useEffect, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fetchStudentProgress } from '../../api/progressApi.js';

export default function StudentProgressPage() {
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStudentProgress()
      .then((d) => setProgress(d.progress || []))
      .catch((err) => setError(err.message || 'Failed to load progress'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Learning Progress</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          Course completion and average quiz scores
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[var(--color-text-muted)]">Loading progress...</div>
      ) : progress.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          No enrolled courses to track yet.
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm">
            <h3 className="text-base font-semibold mb-4">Completion by Course (%)</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progress}>
                  <XAxis dataKey="courseTitle" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="completionPercentage" fill="#E87963" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {progress.map((p) => (
              <div
                key={p.courseId}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">{p.courseTitle}</h4>
                  <span className="text-sm font-bold text-[var(--color-accent)]">
                    {p.completionPercentage}%
                  </span>
                </div>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Materials: {p.completedMaterials}/{p.totalMaterials} &middot; Quizzes:{' '}
                  {p.completedQuizzes}/{p.totalQuizzes} &middot; Avg Score: {p.averageScore}%
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
