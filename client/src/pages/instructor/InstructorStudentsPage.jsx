import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, GraduationCap, Users } from 'lucide-react';
import { fetchInstructorStudents } from '../../api/instructorStudentApi.js';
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

export default function InstructorStudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStudents = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchInstructorStudents({
          page,
          limit: 10,
          search: search.trim() || undefined,
          courseId: courseId || undefined,
          status: status || undefined,
          sort,
        });
        setStudents(data.students || []);
        setCourses(data.courses || []);
        setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
      } catch (err) {
        setError(err.message || 'Failed to load enrolled students');
      } finally {
        setLoading(false);
      }
    },
    [search, courseId, status, sort]
  );

  useEffect(() => {
    loadStudents(1);
  }, [loadStudents]);

  const activeCount = students.filter((s) => s.enrollmentStatus === 'active').length;

  return (
    <StudentPageContainer>
      <PageHeader
        title="Students"
        subtitle="View enrolled students, course progress, and quiz performance"
      />

      <StatStrip
        stats={[
          { label: 'Total students', value: pagination.total || students.length, icon: Users },
          { label: 'Active enrollments', value: activeCount, icon: GraduationCap },
          { label: 'Courses', value: courses.length, icon: BookOpen },
        ]}
      />

      <Toolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by student name or email..."
      >
        <select
          aria-label="Filter by course"
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          className="h-[52px] rounded-[14px] border border-[var(--color-border)] bg-[var(--bg-card)] px-4 text-[15px] text-[var(--color-text)] outline-none focus:border-[#E87963]"
        >
          <option value="">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-[52px] rounded-[14px] border border-[var(--color-border)] bg-[var(--bg-card)] px-4 text-[15px] text-[var(--color-text)] outline-none focus:border-[#E87963]"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
        </select>

        <select
          aria-label="Sort students"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="h-[52px] rounded-[14px] border border-[var(--color-border)] bg-[var(--bg-card)] px-4 text-[15px] text-[var(--color-text)] outline-none focus:border-[#E87963]"
        >
          <option value="newest">Newest Enrolled</option>
          <option value="oldest">Oldest Enrolled</option>
          <option value="name">Name (A–Z)</option>
        </select>
      </Toolbar>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonRows count={4} />
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No enrolled students found"
          hint="Students enrolled in your courses will appear here."
        />
      ) : (
        <div className="space-y-4">
          {students.map((s, idx) => {
            const chips = [
              s.email,
              `${s.enrolledCourses?.length || 0} course(s)`,
              `Quizzes: ${s.quizzesAttempted || 0}`,
            ];
            if (s.latestQuizScore != null) chips.push(`Latest: ${s.latestQuizScore}%`);
            if (s.courseProgress != null) chips.push(`Progress: ${s.courseProgress}%`);

            return (
              <IconRow
                key={s.studentId}
                index={idx}
                icon={GraduationCap}
                title={s.name}
                description={
                  s.enrolledCourses?.map((c) => c.title).join(', ') || 'Enrolled student'
                }
                chips={chips}
                badge={
                  <Badge variant={s.enrollmentStatus === 'active' ? 'success' : 'default'}>
                    {s.enrollmentStatus}
                  </Badge>
                }
                actionLabel="View Details"
                onAction={() => navigate(`/instructor/students/${s.studentId}`)}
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
              onClick={() => loadStudents(pagination.page - 1)}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadStudents(pagination.page + 1)}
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
