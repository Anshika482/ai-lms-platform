import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Compass, GraduationCap, Layers } from 'lucide-react';
import { fetchPublishedCourses } from '../../api/studentCourseApi.js';
import {
  Badge,
  EmptyState,
  IconRow,
  PageHeader,
  SkeletonRows,
  StatStrip,
  StudentPageContainer,
  Toolbar,
} from '../../components/student/StudentUI.jsx';

const pickCourseIcon = (course) => {
  const text = `${course.title || ''} ${course.category || ''}`.toLowerCase();
  if (text.includes('data') || text.includes('ai') || text.includes('ml')) return Layers;
  if (text.includes('web') || text.includes('code') || text.includes('software')) return Compass;
  return BookOpen;
};

export default function StudentExplorePage() {
  const navigate = useNavigate();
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

  const beginnerCount = courses.filter((c) => c.difficulty === 'beginner').length;
  const intermediateCount = courses.filter((c) => c.difficulty === 'intermediate').length;

  return (
    <StudentPageContainer>
      <PageHeader
        title="Explore Courses"
        subtitle="Browse published courses available on Learnova"
      />

      <StatStrip
        stats={[
          { label: 'Total courses', value: pagination.total || courses.length, icon: BookOpen },
          { label: 'Beginner', value: beginnerCount, icon: GraduationCap },
          { label: 'Intermediate', value: intermediateCount, icon: Layers },
        ]}
      />

      <Toolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search courses by title or keyword..."
      >
        <select
          aria-label="Filter by difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-[12px] border border-[var(--color-border)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--color-text)] outline-none focus:border-[#E87963]"
        >
          <option value="">All levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </Toolbar>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonRows count={4} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No published courses found"
          hint="Try adjusting your search or difficulty filter."
        />
      ) : (
        <div className="space-y-3">
          {courses.map((course, idx) => {
            const chips = [];
            if (course.instructor?.name) chips.push(course.instructor.name);
            if (course.category) chips.push(course.category);
            if (course.lessonsCount != null) chips.push(`${course.lessonsCount} lessons`);
            if (course.duration) chips.push(course.duration);

            return (
              <IconRow
                key={course.id}
                index={idx}
                icon={pickCourseIcon(course)}
                title={course.title}
                description={course.description}
                chips={chips}
                badge={course.difficulty ? <Badge>{course.difficulty}</Badge> : null}
                actionLabel="View course"
                onAction={() => navigate(`/student/courses/${course.id}`)}
              />
            );
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-sm text-[var(--color-text-muted)]">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadCourses(pagination.page - 1)}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadCourses(pagination.page + 1)}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </StudentPageContainer>
  );
}
