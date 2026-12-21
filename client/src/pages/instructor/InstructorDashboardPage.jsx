import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, FileEdit, Plus, Upload } from 'lucide-react';
import { fetchInstructorCourses } from '../../api/courseApi.js';

export default function InstructorDashboardPage() {
  const [courses, setCourses] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchInstructorCourses({ page: 1, limit: 50 });
        setCourses(data.courses || []);
        setTotal(data.pagination?.total ?? (data.courses?.length || 0));
      } catch (err) {
        setError(err.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const publishedCount = courses.filter((c) => c.status === 'published').length;
  const draftCount = courses.filter((c) => c.status === 'draft').length;
  const recentCourses = courses.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-text)]">Instructor Overview</h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Manage your courses and learning materials
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/instructor/courses"
            className="inline-flex items-center gap-2 rounded-lg bg-[#E87963] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            <span>Create Course</span>
          </Link>
          <Link
            to="/instructor/materials"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-4 py-2 text-sm font-semibold text-[var(--color-text)] hover:border-[var(--color-accent)]"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Material</span>
          </Link>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)]"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--color-text-muted)]">Total Courses</span>
              <BookOpen className="h-5 w-5 text-[var(--color-primary)]" />
            </div>
            <p className="mt-2 text-3xl font-bold">{total}</p>
          </div>

          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--color-text-muted)]">Published</span>
              <CheckCircle2 className="h-5 w-5 text-[var(--color-accent)]" />
            </div>
            <p className="mt-2 text-3xl font-bold">{publishedCount}</p>
          </div>

          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--color-text-muted)]">Drafts</span>
              <FileEdit className="h-5 w-5 text-[var(--color-highlight)]" />
            </div>
            <p className="mt-2 text-3xl font-bold">{draftCount}</p>
          </div>
        </div>
      )}

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">Recent Courses</h3>
          <Link to="/instructor/courses" className="text-sm font-medium text-[var(--color-accent)] hover:underline">
            View all
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--color-text-muted)]">Loading courses...</p>
        ) : recentCourses.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            No courses yet. Create your first course to get started.
          </p>
        ) : (
          <div className="divide-y divide-[var(--color-border)]">
            {recentCourses.map((course) => (
              <div key={course._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <Link
                    to={`/instructor/courses/${course._id}`}
                    className="font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  >
                    {course.title}
                  </Link>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {course.category || 'Uncategorized'} &middot; {course.difficulty}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                    course.status === 'published'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  {course.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
