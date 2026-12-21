import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Trophy } from 'lucide-react';
import { fetchStudentResultById, fetchStudentResults } from '../../api/resultApi.js';
import {
  Badge,
  EmptyState,
  IconRow,
  PageHeader,
  ScoreRing,
  SkeletonRows,
  StatStrip,
  StudentPageContainer,
} from '../../components/student/StudentUI.jsx';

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

  const avgScore =
    results.length > 0
      ? Math.round(results.reduce((sum, r) => sum + (r.percentage || 0), 0) / results.length)
      : 0;
  const bestScore =
    results.length > 0 ? Math.round(Math.max(...results.map((r) => r.percentage || 0))) : 0;

  return (
    <StudentPageContainer>
      <PageHeader
        title="Results & History"
        subtitle="View your submitted quiz scores and instructor feedback"
      />

      <StatStrip
        stats={[
          { label: 'Quizzes taken', value: results.length, icon: CheckCircle2 },
          { label: 'Average score', value: `${avgScore}%`, icon: Award },
          { label: 'Best score', value: `${bestScore}%`, icon: Trophy },
        ]}
      />

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonRows count={3} />
      ) : results.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No quiz results yet"
          hint="Complete a quiz to see your score and detailed feedback here."
        />
      ) : (
        <div className="space-y-3">
          {results.map((r, idx) => {
            const pct = Math.round(r.percentage || 0);
            const passed = Boolean(r.passed);
            const chips = [];
            if (r.courseTitle) chips.push(r.courseTitle);
            if (r.submittedAt) chips.push(new Date(r.submittedAt).toLocaleDateString());
            if (r.marksObtained != null && r.totalMarks != null) {
              chips.push(`${r.marksObtained}/${r.totalMarks} marks`);
            }

            return (
              <IconRow
                key={r.attemptId || idx}
                index={idx}
                leftSlot={<ScoreRing percent={pct} passed={passed} />}
                title={r.quizTitle || 'Quiz'}
                chips={chips}
                badge={
                  <Badge variant={passed ? 'success' : 'danger'}>
                    {passed ? 'Passed' : 'Failed'}
                  </Badge>
                }
                actionLabel="View details"
                onAction={() => openDetail(r.attemptId)}
              />
            );
          })}
        </div>
      )}

      {selected && (
        <div className="rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-[var(--color-text)]">
              {selected.quizTitle || 'Result Details'}
            </h3>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-xs font-semibold text-[#E87963] hover:underline"
            >
              Close
            </button>
          </div>
          <p className="text-sm text-[var(--color-text-muted)]">
            Score: {selected.marksObtained}/{selected.totalMarks} ({Math.round(selected.percentage || 0)}%)
          </p>
        </div>
      )}
    </StudentPageContainer>
  );
}
