import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  GraduationCap,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchStudentProgress } from '../../api/studentCourseApi.js';
import { fetchStudentResults } from '../../api/resultApi.js';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [progress, setProgress] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([fetchStudentProgress(), fetchStudentResults({ page: 1, limit: 20 })])
      .then(([progRes, resRes]) => {
        setProgress(progRes.progress || []);
        setResults(resRes.results || []);
      })
      .catch((err) => setError(err.message || 'Failed to load academic dashboard'))
      .finally(() => setLoading(false));
  }, []);

  const totalCompletedQuizzes = progress.reduce((s, p) => s + (p.completedQuizzes || 0), 0);
  const totalAvailableQuizzes = progress.reduce((s, p) => s + (p.totalQuizzes || 0), 0);
  const pendingQuizzes = Math.max(0, totalAvailableQuizzes - totalCompletedQuizzes);

  const avgQuizScore =
    results.length > 0
      ? Math.round(
          (results.reduce((s, r) => s + (r.percentage || 0), 0) / results.length) * 10
        ) / 10
      : 0;

  const chartData = [...results]
    .reverse()
    .map((r, idx) => ({
      shortName: `Q${idx + 1}`,
      fullName: r.quizTitle || `Quiz ${idx + 1}`,
      percentage: r.percentage ?? 0,
    }));

  return (
    <div className="space-y-6">
      {/* Charcoal Welcome Banner with Coral CTA */}
      <section className="rounded-2xl bg-[#292D32] p-6 sm:p-7 text-white shadow-sm border border-[#202328]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Welcome back, {user?.name || 'Student'}
            </h2>
            <p className="text-sm text-white/75">
              Here&apos;s an overview of your academic performance and learning progress.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/student/explore"
              className="inline-flex items-center gap-2 rounded-lg bg-[#E87963] px-4 py-2 text-sm font-semibold text-white hover:opacity-95 transition"
            >
              <Compass className="h-4 w-4" />
              <span>Explore Courses</span>
            </Link>
            <Link
              to="/student/results"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20 transition"
            >
              <Award className="h-4 w-4" />
              <span>View Results</span>
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 4 Tinted Academic Overview Cards */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)]"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#D1E3D7] dark:border-[#304638] bg-[#EAF4ED] dark:bg-[#1C3025] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#14532D] dark:text-[#A3B5A8]">
                Enrolled Courses
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#22A06B]/15 text-[#14532D] dark:text-[#22A06B]">
                <BookOpen className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-3xl font-bold text-[#1F2937] dark:text-[#F1F5F0]">
              {progress.length}
            </p>
            <p className="mt-1 text-[11px] text-[#4B5563] dark:text-[#A3B5A8]">Active enrollments</p>
          </div>

          <div className="rounded-xl border border-[#D5E2F5] dark:border-[#304638] bg-[#EDF3FC] dark:bg-[#1C3025] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#3B5B96] dark:text-[#A3B5A8]">
                Completed Quizzes
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6489C7]/20 text-[#3B5B96] dark:text-[#6489C7]">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-3xl font-bold text-[#1F2937] dark:text-[#F1F5F0]">
              {results.length}
            </p>
            <p className="mt-1 text-[11px] text-[#4B5563] dark:text-[#A3B5A8]">Submitted attempts</p>
          </div>

          <div className="rounded-xl border border-[#F3E3B3] dark:border-[#304638] bg-[#FFF7DF] dark:bg-[#1C3025] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#926C04] dark:text-[#EAB308]">
                Average Quiz Score
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAB308]/20 text-[#926C04] dark:text-[#EAB308]">
                <Award className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-3xl font-bold text-[#1F2937] dark:text-[#F1F5F0]">
              {results.length > 0 ? `${avgQuizScore}%` : '—'}
            </p>
            <p className="mt-1 text-[11px] text-[#4B5563] dark:text-[#A3B5A8]">
              Across submitted quizzes
            </p>
          </div>

          <div className="rounded-xl border border-[#F5D0C5] dark:border-[#304638] bg-[#FFF2EE] dark:bg-[#1C3025] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#9A3412] dark:text-amber-300">
                Pending Quizzes
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-[#9A3412] dark:text-amber-300">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-3xl font-bold text-[#1F2937] dark:text-[#F1F5F0]">
              {pendingQuizzes}
            </p>
            <p className="mt-1 text-[11px] text-[#4B5563] dark:text-[#A3B5A8]">
              Remaining in enrolled courses
            </p>
          </div>
        </div>
      )}

      {/* Academic Performance Chart + Upcoming Assessments */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-8 rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold">Academic Performance</h3>
              <p className="text-xs text-[var(--color-text-muted)]">
                Quiz score percentages across your recent assessments
              </p>
            </div>
            <TrendingUp className="h-5 w-5 text-[#22A06B]" />
          </div>

          {loading ? (
            <div className="h-64 animate-pulse rounded-lg bg-[var(--bg-page)]" />
          ) : chartData.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-[var(--color-border)] text-center p-6">
              <p className="text-sm font-medium">No assessment results yet</p>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                Complete a quiz to see your score trend here.
              </p>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E87963" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#E87963" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE6DF" />
                  <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: '#73777D' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#73777D' }} unit="%" />
                  <Tooltip
                    formatter={(val) => [`${val}%`, 'Score']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                  />
                  <Area
                    type="monotone"
                    dataKey="percentage"
                    stroke="#E87963"
                    strokeWidth={2.5}
                    fill="url(#scoreFill)"
                    dot={{ r: 4, fill: '#292D32', strokeWidth: 2, stroke: '#FFFFFF' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="lg:col-span-4 rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Upcoming Assessments</h3>
              <span className="rounded-full bg-amber-100 dark:bg-amber-950/50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                {pendingQuizzes} Pending
              </span>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              You have {pendingQuizzes} pending quiz(zes) across your enrolled courses. Use the
              Quiz Launcher to begin an assessment with your Quiz ID.
            </p>
          </div>
          <Link
            to="/student/quizzes"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition"
          >
            <GraduationCap className="h-4 w-4" />
            <span>Open Quiz Launcher</span>
          </Link>
        </section>
      </div>

      {/* Course Performance + Recent Assessment History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Course Performance</h3>
            <Link to="/student/courses" className="text-xs font-semibold text-[#22A06B] hover:underline">
              View all
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-[var(--color-text-muted)]">Loading courses...</p>
          ) : progress.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">No enrolled courses yet.</p>
          ) : (
            <div className="space-y-3">
              {progress.map((c) => (
                <div
                  key={c.courseId}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{c.courseTitle}</span>
                    <span className="text-xs font-bold text-[#22A06B]">
                      {c.completionPercentage}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--color-border)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#22A06B]"
                      style={{ width: `${Math.min(100, c.completionPercentage || 0)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted)]">
                    <span>
                      Materials: {c.completedMaterials}/{c.totalMaterials} &middot; Quizzes:{' '}
                      {c.completedQuizzes}/{c.totalQuizzes} &middot; Avg: {c.averageScore}%
                    </span>
                    <Link to="/student/materials" className="font-medium text-[#22A06B] hover:underline">
                      Materials &rarr;
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Recent Assessment History</h3>
            <Link to="/student/results" className="text-xs font-semibold text-[#22A06B] hover:underline">
              View all
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-[var(--color-text-muted)]">Loading results...</p>
          ) : results.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">No submitted assessments yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                    <th className="py-2 pr-3 font-medium">Quiz</th>
                    <th className="py-2 pr-3 font-medium">Score</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {results.slice(0, 5).map((r) => (
                    <tr key={r.attemptId}>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium">{r.quizTitle}</p>
                        <p className="text-[11px] text-[var(--color-text-muted)]">{r.courseTitle}</p>
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">
                        {r.score}/{r.totalMarks} ({r.percentage}%)
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            r.passed
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                          }`}
                        >
                          {r.passed ? 'Passed' : 'Not Passed'}
                        </span>
                      </td>
                      <td className="py-2.5 text-[var(--color-text-muted)]">
                        {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
