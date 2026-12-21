import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { fetchPublishedCourses } from '../../api/studentCourseApi.js';

export default function StudentExplorePage() {
  const [courses, setCourses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCourses = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchPublishedCourses({
          page,
          limit: 10,
          search: search.trim() || undefined,
          difficulty: difficulty || undefined,
        });
        setCourses(data.courses || []);
        setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
      } catch (err) {
        setError(err.message || 'Failed to load published courses');
      } finally {
        setLoading(false);
      }
    },
    [search, difficulty]
  );

  useEffect(() => {
    loadCourses(1);
  }, [loadCourses]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Explore Courses</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          Browse published courses available on AI LMS
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex flex-1 min-w-[220px] items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-3 py-2">
          <Search className="h-4 w-4 text-[var(--color-text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-3 py-2 text-sm"
        >
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)]"
            />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          No published courses match your search.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <div
              key={course._id}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold">{course.title}</h3>
                <span className="rounded-full bg-[#FCECE7] px-2.5 py-0.5 text-xs font-medium capitalize text-[#292D32]">
                  {course.difficulty}
                </span>
              </div>
              <p className="text-sm text-[var(--color-text-muted)] line-clamp-2">
                {course.description || 'No description provided.'}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                Instructor: {course.instructor?.name || 'Instructor'} &middot;{' '}
                {course.category || 'General'}
              </p>
            </div>
          ))}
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
    </div>
  );
}
