import { useCallback, useEffect, useState } from 'react';
import { Archive, Award, Check, ClipboardCheck, Clock, Copy, Edit2, Globe, GlobeLock, List, Plus, Trash2 } from 'lucide-react';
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
import { fetchQuestions } from '../../api/questionApi.js';
import {
  archiveQuiz,
  createQuiz,
  deleteQuiz,
  fetchInstructorQuizzes,
  publishQuiz,
  unpublishQuiz,
  updateQuiz,
} from '../../api/quizApi.js';

export default function InstructorQuizzesPage() {
  const [courses, setCourses] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuizId, setEditingQuizId] = useState(null);
  const [approvedQuestions, setApprovedQuestions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [customQuizIdError, setCustomQuizIdError] = useState('');

  const [form, setForm] = useState({
    title: '',
    customQuizId: '',
    courseId: '',
    durationMinutes: 15,
    totalMarks: 10,
    passingMarks: 5,
    maxAttempts: 1,
    questionIds: [],
  });

  useEffect(() => {
    fetchInstructorCourses({ page: 1, limit: 50 })
      .then((d) => {
        const list = d.courses || [];
        setCourses(list);
        if (list.length > 0) {
          setForm((prev) => ({ ...prev, courseId: list[0]._id }));
        }
      })
      .catch(() => {});
  }, []);

  const loadQuizzes = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchInstructorQuizzes({ page, limit: 10 });
      setQuizzes(data.quizzes || []);
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load quizzes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuizzes(1);
  }, [loadQuizzes]);

  useEffect(() => {
    if (!modalOpen || !form.courseId) return;
    fetchQuestions({ courseId: form.courseId, approvalStatus: 'approved', limit: 50 })
      .then((d) => setApprovedQuestions(d.questions || []))
      .catch(() => setApprovedQuestions([]));
  }, [modalOpen, form.courseId]);

  const toggleQuestion = (qId) => {
    setForm((prev) => ({
      ...prev,
      questionIds: prev.questionIds.includes(qId)
        ? prev.questionIds.filter((id) => id !== qId)
        : [...prev.questionIds, qId],
    }));
  };

  const openCreateModal = () => {
    setEditingQuizId(null);
    setForm((prev) => ({ ...prev, title: '', questionIds: [] }));
    setModalOpen(true);
  };

  const openEditModal = (quiz) => {
    setEditingQuizId(quiz.id);
    setForm({
      title: quiz.title || '',
      courseId: quiz.course || (courses[0]?._id || ''),
      durationMinutes: quiz.durationMinutes || 15,
      totalMarks: quiz.totalMarks || 10,
      passingMarks: quiz.passingMarks ?? 0,
      maxAttempts: quiz.maxAttempts || 1,
      questionIds: Array.isArray(quiz.questions)
        ? quiz.questions.map((q) => (typeof q === 'string' ? q : q.id))
        : [],
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setCustomQuizIdError('');
    const normalizedCustomId = (form.customQuizId || '')
      .trim()
      .replace(/\s+/g, ' ')
      .toUpperCase();

    if (!editingQuizId) {
      const words = normalizedCustomId.split(' ').filter(Boolean);
      if (words.length < 4 || words.length > 5) {
        setCustomQuizIdError('Custom Quiz ID must contain 4 to 5 words (e.g., JAVA BASICS FINAL PRACTICE).');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title,
        durationMinutes: Number(form.durationMinutes),
        totalMarks: Number(form.totalMarks),
        passingMarks: Number(form.passingMarks),
        maxAttempts: Number(form.maxAttempts),
        questionIds: form.questionIds,
      };
      if (editingQuizId) {
        await updateQuiz(editingQuizId, payload);
      } else {
        await createQuiz({
          ...payload,
          courseId: form.courseId,
          customQuizId: normalizedCustomId,
        });
      }
      setModalOpen(false);
      setEditingQuizId(null);
      setCustomQuizIdError('');
      setForm((prev) => ({ ...prev, title: '', customQuizId: '', questionIds: [] }));
      await loadQuizzes(editingQuizId ? pagination.page : 1);
    } catch (err) {
      const msg = err.message || 'Failed to save quiz';
      if (!editingQuizId && (err?.status === 409 || msg.toLowerCase().includes('custom quiz id'))) {
        setCustomQuizIdError(msg);
      } else {
        setError(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAction = async (fn, id, confirmMsg) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setError('');
    try {
      await fn(id);
      await loadQuizzes(pagination.page);
    } catch (err) {
      setError(err.message || 'Action failed');
    }
  };

  return (
    <StudentPageContainer>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Quizzes</h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Create quizzes from approved questions and manage publication
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-[#E87963] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          <span>New Quiz</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[var(--color-text-muted)]">Loading quizzes...</div>
      ) : quizzes.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          No quizzes created yet.
        </div>
      ) : (
        <div className="space-y-3">
          {quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="text-base font-semibold">{quiz.title}</span>
                  <span className="rounded-full bg-slate-100 dark:bg-white/10 px-2.5 py-0.5 text-xs font-medium capitalize">
                    {quiz.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                  {quiz.questions?.length || 0} question(s) &middot; {quiz.durationMinutes} min &middot;{' '}
                  {quiz.totalMarks} marks (pass: {quiz.passingMarks})
                </p>
                <p className="mt-0.5 text-[11px] font-mono text-[var(--color-text-muted)]">
                  Quiz ID: {quiz.customQuizId || 'Legacy Quiz'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {quiz.status !== 'archived' && (
                  <button
                    type="button"
                    onClick={() => openEditModal(quiz)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium hover:border-[var(--color-accent)]"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                )}
                {quiz.status === 'draft' && (
                  <button
                    type="button"
                    onClick={() => handleAction(publishQuiz, quiz.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium hover:border-[var(--color-accent)]"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span>Publish</span>
                  </button>
                )}
                {quiz.status === 'published' && (
                  <button
                    type="button"
                    onClick={() => handleAction(unpublishQuiz, quiz.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium"
                  >
                    <GlobeLock className="h-3.5 w-3.5" />
                    <span>Unpublish</span>
                  </button>
                )}
                {quiz.status !== 'archived' && (
                  <button
                    type="button"
                    onClick={() => handleAction(archiveQuiz, quiz.id, `Archive "${quiz.title}"?`)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>Archive</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleAction(deleteQuiz, quiz.id, `Delete "${quiz.title}"?`)}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-lg">
            <h3 className="text-lg font-semibold mb-4">
              {editingQuizId ? 'Edit Quiz' : 'Create Quiz'}
            </h3>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
                />
              </div>
              {!editingQuizId && (
                <div>
                  <label htmlFor="custom-quiz-id" className="block text-sm font-medium mb-1">
                    Custom Quiz ID
                  </label>
                  <input
                    id="custom-quiz-id"
                    type="text"
                    required
                    aria-invalid={Boolean(customQuizIdError)}
                    aria-describedby={customQuizIdError ? 'custom-quiz-id-error' : 'custom-quiz-id-help'}
                    value={form.customQuizId}
                    onChange={(e) => {
                      setForm({ ...form, customQuizId: e.target.value.toUpperCase() });
                      if (customQuizIdError) setCustomQuizIdError('');
                    }}
                    placeholder="e.g. JAVA BASICS FINAL PRACTICE"
                    className={`w-full rounded-lg border bg-[var(--bg-page)] px-3 py-2 text-sm font-mono uppercase outline-none ${
                      customQuizIdError
                        ? 'border-red-500 focus:border-red-500'
                        : 'border-[var(--color-border)] focus:border-[#E87963]'
                    }`}
                  />
                  {customQuizIdError && (
                    <p id="custom-quiz-id-error" role="alert" className="mt-1 text-xs font-medium text-red-600">
                      {customQuizIdError}
                    </p>
                  )}
                  <p id="custom-quiz-id-help" className="mt-1 text-xs text-[var(--color-text-muted)]">
                    Create a unique Quiz ID using 4–5 words. Students can use this ID to identify your quiz.
                  </p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Course</label>
                <select
                  value={form.courseId}
                  onChange={(e) => setForm({ ...form, courseId: e.target.value, questionIds: [] })}
                  className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
                >
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Duration (min)</label>
                  <input
                    type="number"
                    min={1}
                    value={form.durationMinutes}
                    onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Max Attempts</label>
                  <input
                    type="number"
                    min={1}
                    value={form.maxAttempts}
                    onChange={(e) => setForm({ ...form, maxAttempts: e.target.value })}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Total Marks</label>
                  <input
                    type="number"
                    min={1}
                    value={form.totalMarks}
                    onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Passing Marks</label>
                  <input
                    type="number"
                    min={0}
                    value={form.passingMarks}
                    onChange={(e) => setForm({ ...form, passingMarks: e.target.value })}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Approved Questions ({form.questionIds.length} selected)
                </label>
                <div className="max-h-40 overflow-y-auto rounded-lg border border-[var(--color-border)] p-2 space-y-1">
                  {approvedQuestions.length === 0 ? (
                    <p className="text-xs text-[var(--color-text-muted)] p-2">
                      No approved questions in this course.
                    </p>
                  ) : (
                    approvedQuestions.map((q) => (
                      <label key={q.id} className="flex items-start gap-2 text-xs p-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.questionIds.includes(q.id)}
                          onChange={() => toggleQuestion(q.id)}
                        />
                        <span>{q.questionText}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || form.questionIds.length === 0}
                  className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingQuizId ? 'Save Changes' : 'Create Quiz'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StudentPageContainer>
  );
}
