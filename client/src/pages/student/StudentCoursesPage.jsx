import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { fetchStudentProgress } from '../../api/studentCourseApi.js';

export default function StudentCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStudentProgress()
      .then((d) => setCourses(d.progress || []))
      .catch((err) => setError(err.message || 'Failed to load enrolled courses'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">My Courses</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          Courses you are currently enrolled in
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[var(--color-text-muted)]">Loading your courses...</div>
      ) : courses.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          You are not enrolled in any courses yet.{' '}
          <Link to="/student/explore" className="font-semibold text-[var(--color-accent)] hover:underline">
            Explore Courses
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((c) => (
            <div
              key={c.courseId}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-5 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#E87963]" />
                  <h3 className="text-base font-semibold">{c.courseTitle}</h3>
                </div>
                <span className="rounded-full bg-[#E7F1ED] px-2.5 py-0.5 text-xs font-semibold text-[#3C8D78]">
                  {c.completionPercentage}%
                </span>
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                Materials: {c.completedMaterials}/{c.totalMaterials} &middot; Quizzes:{' '}
                {c.completedQuizzes}/{c.totalQuizzes} &middot; Avg Score: {c.averageScore}%
              </p>
              <Link
                to="/student/materials"
                className="inline-block text-xs font-semibold text-[#E87963] hover:underline"
              >
                View Materials &rarr;
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
