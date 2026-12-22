import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, BookOpen, Cpu, Database, Edit2, Globe, GlobeLock, Plus, Trash2 } from 'lucide-react';
import {
  StudentPageContainer,
  PageHeader,
  StatStrip,
  IconRow,
  Badge,
  SkeletonRows,
  EmptyState,
} from '../../components/student/StudentUI.jsx';
import {
  createCourse,
  deleteCourse,
  fetchInstructorCourses,
  togglePublishCourse,
  updateCourse,
} from '../../api/courseApi.js';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  difficulty: 'beginner',
};

export default function InstructorCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadCourses = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchInstructorCourses({ page, limit: 10 });
      setCourses(data.courses || []);
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses(1);
  }, [loadCourses]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (course) => {
    setEditingId(course._id);
    setForm({
      title: course.title || '',
      description: course.description || '',
      category: course.category || '',
      difficulty: course.difficulty || 'beginner',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await updateCourse(editingId, form);
      } else {
        await createCourse(form);
      }
      setModalOpen(false);
      await loadCourses(pagination.page);
    } catch (err) {
      setError(err.message || 'Failed to save course');
    } finally {
      setSaving(false);
    }
  };

  const handlePublishToggle = async (course) => {
    setError('');
    const nextStatus = course.status === 'published' ? 'draft' : 'published';
    try {
      await togglePublishCourse(course._id, nextStatus);
      await loadCourses(pagination.page);
    } catch (err) {
      setError(err.message || 'Failed to update publication status');
    }
  };

  const handleDelete = async (course) => {
    if (!window.confirm(`Delete "${course.title}"? This cannot be undone.`)) return;
    setError('');
    try {
      await deleteCourse(course._id);
      await loadCourses(pagination.page);
    } catch (err) {
      setError(err.message || 'Failed to delete course');
    }
  };

  const publishedCount = courses.filter((c) => c.status === 'published').length;
  const draftCount = courses.length - publishedCount;

  const pickCourseIcon = (course) => {
    const text = `${course.title || ''} ${course.category || ''}`.toLowerCase();
    if (text.includes('data') && !text.includes('database')) return BarChart3;
    if (text.includes('database') || text.includes('dbms')) return Database;
    if (text.includes('ai') || text.includes('ml')) return Cpu;
    return BookOpen;
  };

  return (
    <StudentPageContainer>
      <PageHeader
        title="My Courses"
        subtitle="Create, edit, publish, and manage your courses"
        action={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-12 items-center gap-2 rounded-[14px] bg-[#E87963] px-[26px] text-[15px] font-semibold text-white transition hover:bg-[#d66852]"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            <span>New Course</span>
          </button>
        }
      />

      <StatStrip
        stats={[
          { label: 'Total courses', value: courses.length, icon: BookOpen },
          { label: 'Published', value: publishedCount, icon: Globe },
          { label: 'Drafts', value: draftCount, icon: Edit2 },
        ]}
      />

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonRows count={3} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses yet"
          hint="Create your first course to start adding materials and quizzes."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-12 items-center gap-2 rounded-[14px] bg-[#E87963] px-[26px] text-[15px] font-semibold text-white transition hover:bg-[#d66852]"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              <span>New Course</span>
            </button>
          }
        />
      ) : (
        <div className="space-y-5">
          {courses.map((course, idx) => {
            const chips = [];
            if (course.category) chips.push(course.category);
            if (course.difficulty) chips.push(course.difficulty);
            if (course.enrollmentCount != null) chips.push(`${course.enrollmentCount} students`);
            if (course.lessonsCount != null) chips.push(`${course.lessonsCount} lessons`);

            return (
              <IconRow
                key={course._id}
                index={idx}
                icon={pickCourseIcon(course)}
                title={
                  <Link
                    to={`/instructor/courses/${course._id}`}
                    className="hover:text-[#E87963] transition"
                  >
                    {course.title}
                  </Link>
                }
                titleBadge={
                  <Badge variant={course.status === 'published' ? 'success' : 'warning'}>
                    {course.status}
                  </Badge>
                }
                description={course.description}
                chips={chips}
                rightSlot={
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(course)}
                      className="inline-flex h-11 items-center gap-1.5 rounded-full border-[1.5px] border-[var(--color-border)] px-4 text-[14px] font-semibold text-[var(--color-text)] transition hover:border-[#E87963] hover:text-[#E87963]"
                    >
                      <Edit2 aria-hidden="true" className="h-4 w-4" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePublishToggle(course)}
                      className="inline-flex h-11 items-center gap-1.5 rounded-full border-[1.5px] border-[var(--color-border)] px-4 text-[14px] font-semibold text-[var(--color-text)] transition hover:border-[#E87963] hover:text-[#E87963]"
                    >
                      {course.status === 'published' ? (
                        <>
                          <GlobeLock aria-hidden="true" className="h-4 w-4" />
                          <span>Unpublish</span>
                        </>
                      ) : (
                        <>
                          <Globe aria-hidden="true" className="h-4 w-4" />
                          <span>Publish</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(course)}
                      className="inline-flex h-11 items-center gap-1.5 rounded-full border-[1.5px] border-red-300 px-4 text-[14px] font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                      <span>Delete</span>
                    </button>
                  </div>
                }
              />
            );
          })}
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
              onClick={() => loadCourses(pagination.page - 1)}
              className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadCourses(pagination.page + 1)}
              className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-lg">
            <h3 className="text-lg font-semibold mb-4">
              {editingId ? 'Edit Course' : 'Create Course'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium mb-1">Category</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Difficulty</label>
                  <select
                    value={form.difficulty}
                    onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StudentPageContainer>
  );
}
