import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, BookOpen, CheckCircle2, ClipboardCheck, Eye } from 'lucide-react';
import {
  fetchInstructorAttemptDetail,
  fetchInstructorStudentDetail,
  submitInstructorAnswerReview,
} from '../../api/instructorStudentApi.js';
import {
  Badge,
  EmptyState,
  PageHeader,
  ProgressBar,
  SkeletonRows,
  StatStrip,
  StudentPageContainer,
} from '../../components/student/StudentUI.jsx';

export default function InstructorStudentDetailPage() {
  const { studentId } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const [attemptReview, setAttemptReview] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [gradingDrafts, setGradingDrafts] = useState({});
  const [savingAnswerId, setSavingAnswerId] = useState(null);
  const [saveMessage, setSaveMessage] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchInstructorStudentDetail(studentId);
      setDetail(data);
    } catch (err) {
      setError(err.message || 'Unable to load student profile');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const openAttemptReview = async (attemptId) => {
    setReviewLoading(true);
    setSaveMessage('');
    setActiveTab('review');
    try {
      const data = await fetchInstructorAttemptDetail(attemptId);
      setAttemptReview(data);
      const drafts = {};
      for (const q of data.questions || []) {
        if (q.answerId) {
          drafts[q.answerId] = {
            marksAwarded: q.marksAwarded ?? 0,
            feedback: q.feedback || '',
          };
        }
      }
      setGradingDrafts(drafts);
    } catch (err) {
      setError(err.message || 'Unable to load attempt details');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleSaveEvaluation = async (attemptId, answerId, maxMarks) => {
    const draft = gradingDrafts[answerId] || { marksAwarded: 0, feedback: '' };
    const marks = Number(draft.marksAwarded);
    if (Number.isNaN(marks) || marks < 0 || marks > maxMarks) {
      setError(`Marks must be between 0 and ${maxMarks}.`);
      return;
    }
    if (!window.confirm('Save this evaluation? Attempt totals will be updated.')) return;

    setSavingAnswerId(answerId);
    setError('');
    setSaveMessage('');
    try {
      await submitInstructorAnswerReview(attemptId, answerId, {
        marksAwarded: marks,
        feedback: draft.feedback || '',
      });
      setSaveMessage('Evaluation saved successfully.');
      await openAttemptReview(attemptId);
      await loadDetail();
    } catch (err) {
      setError(err.message || 'Failed to save evaluation');
    } finally {
      setSavingAnswerId(null);
    }
  };

  if (loading) {
    return (
      <StudentPageContainer>
        <SkeletonRows count={4} />
      </StudentPageContainer>
    );
  }

  if (error && !detail) {
    return (
      <StudentPageContainer>
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
        <Link to="/instructor/students" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E87963]">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Students</span>
        </Link>
      </StudentPageContainer>
    );
  }

  const { student, enrollments = [], performance = {}, attempts = [] } = detail || {};

  return (
    <StudentPageContainer>
      <PageHeader
        title={student?.name || 'Student Profile'}
        subtitle={student?.email}
        action={
          <Link
            to="/instructor/students"
            className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-text)] hover:border-[#E87963]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Students</span>
          </Link>
        }
      />

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {saveMessage && (
        <div role="status" className="rounded-xl border border-[#3C8D78]/30 bg-[#E7F1ED] p-4 text-sm text-[#292D32]">
          {saveMessage}
        </div>
      )}

      <StatStrip
        stats={[
          { label: 'Quizzes attempted', value: performance.totalAttempted || 0, icon: ClipboardCheck },
          { label: 'Average marks', value: performance.averageMarks || 0, icon: Award },
          { label: 'Correct answers', value: performance.correctAnswers || 0, icon: CheckCircle2 },
        ]}
      />

      <div className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-3" role="tablist">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'courses', label: 'Enrolled Courses' },
          { id: 'performance', label: 'Quiz Performance' },
          { id: 'history', label: 'Quiz Attempt History' },
          { id: 'review', label: 'Answer Review' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-[#E87963] text-white'
                : 'bg-[var(--bg-card)] border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid gap-4 sm:grid-cols-2 rounded-[22px] border border-[var(--color-border)] bg-[var(--bg-card)] p-6">
          <div>
            <p className="text-xs text-[var(--color-text-muted)]">Completed Attempts</p>
            <p className="text-xl font-bold">{performance.completedAttempts || 0}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)]">Total Marks Obtained</p>
            <p className="text-xl font-bold">{performance.totalMarksObtained || 0}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)]">Incorrect Answers</p>
            <p className="text-xl font-bold">{performance.incorrectAnswers || 0}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)]">Unanswered Questions</p>
            <p className="text-xl font-bold">{performance.unansweredQuestions || 0}</p>
          </div>
        </div>
      )}

      {activeTab === 'courses' && (
        <div className="space-y-4">
          {enrollments.map((c) => (
            <div
              key={c.courseId}
              className="rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold">{c.title}</h3>
                <Badge variant={c.status === 'active' ? 'success' : 'default'}>{c.status}</Badge>
              </div>
              <ProgressBar value={c.completionPercentage || 0} />
            </div>
          ))}
        </div>
      )}

      {(activeTab === 'performance' || activeTab === 'history') && (
        <div className="space-y-3">
          {attempts.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No quiz attempts yet"
              hint="Quiz attempts submitted by this student will appear here."
            />
          ) : (
            attempts.map((a) => (
              <div
                key={a.attemptId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-5"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold">{a.quizTitle}</h3>
                    <span className="rounded bg-[var(--bg-page)] px-2 py-0.5 text-xs font-mono text-[var(--color-text-muted)]">
                      {a.customQuizId}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {a.courseTitle} &middot; Attempt #{a.attemptNumber} &middot; {a.marksObtained}/{a.totalMarks} ({a.percentage}%)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={a.passed ? 'success' : 'danger'}>
                    {a.passed ? 'Passed' : a.status}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => openAttemptReview(a.attemptId)}
                    className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[var(--color-text)] px-4 py-2 text-xs font-semibold hover:border-[#E87963] hover:bg-[#E87963] hover:text-white transition"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Attempt</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'review' && (
        <div className="space-y-4">
          {reviewLoading ? (
            <SkeletonRows count={3} />
          ) : !attemptReview ? (
            <EmptyState
              icon={Eye}
              title="Select an attempt to review"
              hint="Click View Attempt in Quiz Attempt History to inspect answers and grade written responses."
            />
          ) : (
            <>
              <div className="rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold">
                    {attemptReview.attempt.quizTitle} ({attemptReview.attempt.customQuizId})
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {attemptReview.attempt.courseTitle} &middot; Attempt #{attemptReview.attempt.attemptNumber} &middot; Score: {attemptReview.attempt.marksObtained}/{attemptReview.attempt.totalMarks} ({attemptReview.attempt.percentage}%)
                  </p>
                </div>
                <Badge variant={attemptReview.attempt.passed ? 'success' : 'danger'}>
                  {attemptReview.attempt.passed ? 'Passed' : attemptReview.attempt.status}
                </Badge>
              </div>

              {attemptReview.questions.map((q) => {
                const draft = q.answerId ? gradingDrafts[q.answerId] : null;
                return (
                  <div
                    key={q.questionId || q.order}
                    className="rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold">
                        Q{q.order}. {q.questionText}
                      </p>
                      <span className="text-xs font-medium text-[var(--color-text-muted)]">
                        {q.marksAwarded}/{q.maxMarks} marks
                      </span>
                    </div>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Submitted: <span className="font-medium text-[var(--color-text)]">{q.submittedAnswer ?? 'Unanswered'}</span>
                      {q.correctAnswer != null && (
                        <> &middot; Expected: <span className="font-medium text-[#3C8D78]">{String(q.correctAnswer)}</span></>
                      )}
                    </p>
                    {q.questionType === 'short_answer' && q.answerId && draft && (
                      <div className="mt-3 grid gap-3 border-t border-[var(--color-border)] pt-3 sm:grid-cols-3">
                        <input
                          type="number"
                          min={0}
                          max={q.maxMarks}
                          value={draft.marksAwarded}
                          onChange={(e) =>
                            setGradingDrafts((prev) => ({
                              ...prev,
                              [q.answerId]: { ...draft, marksAwarded: e.target.value },
                            }))
                          }
                          aria-label={`Marks for Q${q.order}`}
                          className="rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          value={draft.feedback}
                          onChange={(e) =>
                            setGradingDrafts((prev) => ({
                              ...prev,
                              [q.answerId]: { ...draft, feedback: e.target.value },
                            }))
                          }
                          placeholder="Instructor feedback..."
                          className="rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
                        />
                        <button
                          type="button"
                          disabled={savingAnswerId === q.answerId}
                          onClick={() =>
                            handleSaveEvaluation(attemptReview.attempt.attemptId, q.answerId, q.maxMarks)
                          }
                          className="rounded-lg bg-[#E87963] px-4 py-2 text-xs font-semibold text-white hover:bg-[#d66852] disabled:opacity-50"
                        >
                          {savingAnswerId === q.answerId ? 'Saving...' : 'Save Evaluation'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </StudentPageContainer>
  );
}
