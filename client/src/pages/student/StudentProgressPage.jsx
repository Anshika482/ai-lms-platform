import { useEffect, useState } from 'react';
import { Award, BookOpen, CheckCircle2, TrendingUp } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fetchStudentProgress } from '../../api/progressApi.js';
import {
  EmptyState,
  IconRow,
  PageHeader,
  ProgressBar,
  SkeletonRows,
  StatStrip,
  StudentPageContainer,
} from '../../components/student/StudentUI.jsx';

export default function StudentProgressPage() {
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStudentProgress()
      .then((d) => setProgress(d.progress || []))
      .catch((err) => setError(err.message || 'Failed to load progress'))
      .finally(() => setLoading(false));
  }, []);

  const overallPct =
    progress.length > 0
      ? Math.round(
          progress.reduce((sum, p) => sum + (p.completionPercentage || 0), 0) / progress.length
        )
      : 0;
  const completedCourses = progress.filter((p) => (p.completionPercentage || 0) >= 100).length;

  return (
    <StudentPageContainer>
      <PageHeader
        title="Learning Progress"
        subtitle="Course completion and average quiz scores"
      />

      <StatStrip
        stats={[
          { label: 'Overall progress', value: `${overallPct}%`, icon: TrendingUp },
          { label: 'Courses completed', value: completedCourses, icon: CheckCircle2 },
          { label: 'Enrolled courses', value: progress.length, icon: Award },
        ]}
      />

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonRows count={3} />
      ) : progress.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No enrolled courses to track yet"
          hint="Enroll in a course to track your completion and quiz performance."
        />
      ) : (
        <>
          <div className="rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-6">
            <h3 className="mb-4 text-base font-semibold text-[var(--color-text)]">
              Completion by Course (%)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progress}>
                  <XAxis dataKey="courseTitle" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="completionPercentage" fill="#E87963" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-3">
            {progress.map((p, idx) => {
              const pct = Math.round(p.completionPercentage || 0);
              const chips = [];
              if (p.completedLessons != null && p.totalLessons != null) {
                chips.push(`${p.completedLessons}/${p.totalLessons} lessons`);
              }
              if (p.averageQuizScore != null) {
                chips.push(`Quiz avg: ${Math.round(p.averageQuizScore)}%`);
              }

              return (
                <IconRow
                  key={p.courseId || idx}
                  index={idx}
                  icon={BookOpen}
                  title={p.courseTitle || p.course?.title || 'Course'}
                  chips={chips}
                  belowMeta={<ProgressBar value={pct} />}
                  rightSlot={
                    <span className="text-[20px] font-bold text-[var(--color-text)]">{pct}%</span>
                  }
                />
              );
            })}
          </div>
        </>
      )}
    </StudentPageContainer>
  );
}
