import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, CheckCircle2, Clock, Copy, HelpCircle, History, PlayCircle } from 'lucide-react';
import { startQuizAttempt } from '../../api/attemptApi.js';
import { fetchStudentQuizzes } from '../../api/studentQuizApi.js';
import {
  Badge,
  EmptyState,
  IconRow,
  PageHeader,
  SkeletonRows,
  StatStrip,
  StudentPageContainer,
} from '../../components/student/StudentUI.jsx';

export default function StudentQuizzesPage() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState('');

  const handleCopyId = (customId) => {
    navigator.clipboard?.writeText(customId);
    setCopiedId(customId);
    setTimeout(() => setCopiedId(null), 1500);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchStudentQuizzes();
        if (active) setQuizzes(data.quizzes || []);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load quizzes');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleAttempt = async (quizId) => {
    setStartingId(quizId);
    setError('');
    try {
      const data = await startQuizAttempt(quizId);
      navigate(`/student/attempts/${data.attempt.id}`);
    } catch (err) {
      setError(err.message || 'Unable to start quiz attempt');
    } finally {
      setStartingId(null);
    }
  };

  const availableCount = quizzes.filter((q) => q.availabilityStatus === 'available').length;
  const attemptedCount = quizzes.filter((q) => (q.attemptsUsed || 0) > 0).length;

  return (
    <StudentPageContainer>
      <PageHeader
        title="Quizzes"
        subtitle="Published quizzes for your enrolled courses"
        action={
          <Link
            to="/student/results"
            className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[var(--color-text)] px-4 py-2 text-[13px] font-semibold text-[var(--color-text)] transition hover:border-[#E87963] hover:bg-[#E87963] hover:text-white"
          >
            <History aria-hidden="true" className="h-4 w-4" />
            <span>View Results</span>
          </Link>
        }
      />

      <StatStrip
        stats={[
          { label: 'Available', value: availableCount, icon: PlayCircle },
          { label: 'Attempted', value: attemptedCount, icon: CheckCircle2 },
          { label: 'Total quizzes', value: quizzes.length, icon: Clock },
        ]}
      />

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonRows count={4} />
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No published quizzes yet"
          hint="Published quizzes from your enrolled courses will appear here."
        />
      ) : (
        <div className="space-y-3">
          {quizzes.map((q, idx) => {
            const isAvailable = q.availabilityStatus === 'available';
            const isCompleted = q.availabilityStatus === 'completed';
            const badgeVariant = isCompleted
              ? 'success'
              : q.availabilityStatus === 'expired'
              ? 'danger'
              : isAvailable
              ? 'default'
              : 'warning';

            const chips = [];
            if (q.course?.title) chips.push(q.course.title);
            if (q.durationMinutes != null) chips.push(`${q.durationMinutes} min`);
            if (q.totalMarks != null) chips.push(`${q.totalMarks} marks`);
            if (q.endAt) chips.push(`Due ${new Date(q.endAt).toLocaleDateString()}`);

            const displayQuizId = q.customQuizId || 'Legacy Quiz';

            return (
              <IconRow
                key={q.id}
                index={idx}
                icon={HelpCircle}
                title={q.title}
                description={q.description}
                chips={chips}
                belowMeta={
                  <div className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--bg-page)] px-2.5 py-1 text-[12px] font-mono text-[var(--color-text-muted)]">
                    <span>Quiz ID: {displayQuizId}</span>
                    {q.customQuizId && (
                      <button
                        type="button"
                        aria-label={`Copy Quiz ID ${q.customQuizId}`}
                        onClick={() => handleCopyId(q.customQuizId)}
                        className="inline-flex items-center gap-1 text-[var(--color-text-muted)] hover:text-[#E87963] transition"
                      >
                        {copiedId === q.customQuizId ? (
                          <>
                            <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#3C8D78]" />
                            <span className="text-[11px] font-sans text-[#3C8D78]">Copied!</span>
                          </>
                        ) : (
                          <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                }
                badge={
                  <Badge variant={badgeVariant}>
                    {isAvailable ? 'Not started' : q.availabilityStatus}
                  </Badge>
                }
                actionLabel={
                  startingId === q.id
                    ? 'Starting...'
                    : isAvailable
                    ? 'Start quiz'
                    : isCompleted
                    ? 'View result'
                    : q.availabilityStatus === 'upcoming'
                    ? 'Upcoming'
                    : 'Unavailable'
                }
                actionDisabled={!isAvailable && !isCompleted}
                onAction={() => {
                  if (isCompleted) {
                    navigate('/student/results');
                  } else if (isAvailable) {
                    handleAttempt(q.id);
                  }
                }}
              />
            );
          })}
        </div>
      )}
    </StudentPageContainer>
  );
}
