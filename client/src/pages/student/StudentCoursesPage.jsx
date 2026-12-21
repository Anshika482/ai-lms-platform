import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { fetchStudentProgress } from '../../api/studentCourseApi.js';
import {
  Badge,
  EmptyState,
  IconRow,
  PageHeader,
  ProgressBar,
  SkeletonRows,
  StatStrip,
  StudentPageContainer,
} from '../../components/student/StudentUI.jsx';

export default function StudentCoursesPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStudentProgress()
      .then((d) => setCourses(d.progress || []))
      .catch((err) => setError(err.message || 'Failed to load enrolled courses'))
      .finally(() => setLoading(false));
  }, []);

  const completedCount = courses.filter((c) => (c.completionPercentage || 0) >= 100).length;
  const inProgressCount = courses.length - completedCount;

  const filtered = courses.filter((c) => {
    const pct = c.completionPercentage || 0;
    if (filter === 'completed') return pct >= 100;
    if (filter === 'in_progress') return pct < 100;
    return true;
  });

  return (
    <StudentPageContainer>
      <PageHeader
        title="My Courses"
        subtitle="Courses you are currently enrolled in"
      />

      <StatStrip
        stats={[
          { label: 'Enrolled', value: courses.length, icon: BookOpen },
          { label: 'In progress', value: inProgressCount, icon: Clock },
          { label: 'Completed', value: completedCount, icon: CheckCircle2 },
        ]}
      />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter courses">
        {[
          { id: 'all', label: 'All' },
          { id: 'in_progress', label: 'In progress' },
          { id: 'completed', label: 'Completed' },
        ].map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-[#E87963] text-white'
                  : 'border border-[var(--color-border)] bg-[var(--bg-card)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonRows count={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses in this view"
          hint="Explore published courses to enroll and start learning."
          action={
            <Link
              to="/student/explore"
              className="inline-flex rounded-full bg-[#E87963] px-5 py-2 text-xs font-semibold text-white hover:bg-[#d66852]"
            >
              Explore Courses
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((c, idx) => {
            const pct = c.completionPercentage || 0;
            const isComplete = pct >= 100;
            const chips = [];
            if (c.course?.category) chips.push(c.course.category);
            if (c.course?.difficulty) chips.push(c.course.difficulty);

            return (
              <IconRow
                key={c.courseId || idx}
                index={idx}
                icon={BookOpen}
                title={c.course?.title || 'Untitled Course'}
                description={c.course?.description}
                chips={chips}
                belowMeta={<ProgressBar value={pct} />}
                badge={
                  <Badge variant={isComplete ? 'success' : 'warning'}>
                    {isComplete ? 'Completed' : 'In progress'}
                  </Badge>
                }
                actionLabel={isComplete ? 'Review' : 'Continue'}
                onAction={() => navigate('/student/materials')}
              />
            );
          })}
        </div>
      )}
    </StudentPageContainer>
  );
}
