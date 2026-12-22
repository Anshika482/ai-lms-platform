import { useCallback, useEffect, useState } from 'react';
import { Award, BarChart3, BookOpen, ClipboardCheck, Download, TrendingUp, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  downloadInstructorAnalyticsCsv,
  fetchInstructorAnalytics,
} from '../../api/instructorAnalyticsApi.js';
import {
  EmptyState,
  PageHeader,
  SkeletonRows,
  StatStrip,
  StudentPageContainer,
} from '../../components/student/StudentUI.jsx';

export default function InstructorAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [range, setRange] = useState('all');
  const [courseId, setCourseId] = useState('');
  const [quizId, setQuizId] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchInstructorAnalytics({
        range,
        courseId: courseId || undefined,
        quizId: quizId || undefined,
      });
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [range, courseId, quizId]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleExport = async (type) => {
    try {
      await downloadInstructorAnalyticsCsv(type, {
        range,
        courseId: courseId || undefined,
        quizId: quizId || undefined,
      });
    } catch (err) {
      setError(err.message || 'Failed to export CSV');
    }
  };

  const overview = data?.overview || {};
  const charts = data?.charts || {};
  const courseAnalytics = data?.courseAnalytics || [];
  const quizAnalytics = data?.quizAnalytics || [];
  const questionAnalytics = data?.questionAnalytics || [];

  return (
    <StudentPageContainer>
      <PageHeader
        title="Analytics"
        subtitle="Track course enrollments, quiz performance, and question-level accuracy"
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleExport('overview')}
              className="inline-flex h-11 items-center gap-1.5 rounded-full border-[1.5px] border-[var(--color-border)] bg-[var(--bg-card)] px-4 text-xs font-semibold text-[var(--color-text)] hover:border-[#E87963]"
            >
              <Download aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Export Overview CSV</span>
            </button>
          </div>
        }
      />

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-3">
        <select
          aria-label="Date range"
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="h-[52px] rounded-[14px] border border-[var(--color-border)] bg-[var(--bg-card)] px-4 text-[15px] text-[var(--color-text)] outline-none focus:border-[#E87963]"
        >
          <option value="all">All time</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
        </select>

        <select
          aria-label="Filter by course"
          value={courseId}
          onChange={(e) => {
            setCourseId(e.target.value);
            setQuizId('');
          }}
          className="h-[52px] rounded-[14px] border border-[var(--color-border)] bg-[var(--bg-card)] px-4 text-[15px] text-[var(--color-text)] outline-none focus:border-[#E87963]"
        >
          <option value="">All Courses</option>
          {(data?.filters?.courses || []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by quiz"
          value={quizId}
          onChange={(e) => setQuizId(e.target.value)}
          className="h-[52px] rounded-[14px] border border-[var(--color-border)] bg-[var(--bg-card)] px-4 text-[15px] text-[var(--color-text)] outline-none focus:border-[#E87963]"
        >
          <option value="">All Quizzes</option>
          {(data?.filters?.quizzes || []).map((q) => (
            <option key={q.id} value={q.id}>
              {q.title}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonRows count={4} />
      ) : !data ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics data available"
          hint="Create courses and quizzes to start tracking performance."
        />
      ) : (
        <>
          <StatStrip
            stats={[
              { label: 'Total courses', value: overview.totalCourses || 0, icon: BookOpen },
              { label: 'Unique enrolled students', value: overview.uniqueEnrolledStudents || 0, icon: Users },
              { label: 'Average quiz score', value: `${overview.averageQuizScore || 0}%`, icon: Award },
            ]}
          />

          <StatStrip
            stats={[
              { label: 'Total quiz attempts', value: overview.totalAttempts || 0, icon: ClipboardCheck },
              { label: 'Unique quiz participants', value: overview.uniqueAttemptStudents || 0, icon: TrendingUp },
              { label: 'Course completion rate', value: `${overview.courseCompletionRate || 0}%`, icon: BarChart3 },
            ]}
          />

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-[20px] border border-[var(--color-border)] bg-[var(--bg-card)] p-6">
              <h2 className="mb-4 text-base font-semibold">Student Enrollment Trend</h2>
              <div className="h-64 w-full">
                {charts.enrollmentTrend?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={charts.enrollmentTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" stroke="#E87963" strokeWidth={2.5} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-sm text-[var(--color-text-muted)]">No enrollment data in this range.</p>
                )}
              </div>
            </div>

            <div className="rounded-[20px] border border-[var(--color-border)] bg-[var(--bg-card)] p-6">
              <h2 className="mb-4 text-base font-semibold">Quiz Score Distribution</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.scoreDistribution || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3C8D78" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-[20px] border border-[var(--color-border)] bg-[var(--bg-card)] p-6">
              <h2 className="mb-4 text-base font-semibold">Quiz Performance (Avg %)</h2>
              <div className="h-64 w-full">
                {charts.quizPerformance?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.quizPerformance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                      <XAxis dataKey="title" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="averageScore" fill="#E87963" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-sm text-[var(--color-text-muted)]">No quiz performance data.</p>
                )}
              </div>
            </div>

            <div className="rounded-[20px] border border-[var(--color-border)] bg-[var(--bg-card)] p-6">
              <h2 className="mb-4 text-base font-semibold">Quiz Participation (Eligible vs Attempted)</h2>
              <div className="h-64 w-full">
                {charts.quizParticipation?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.quizParticipation}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                      <XAxis dataKey="title" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="eligible" fill="#D9A441" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="attempted" fill="#3C8D78" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-sm text-[var(--color-text-muted)]">No quiz participation data.</p>
                )}
              </div>
            </div>
          </div>

          {/* Course Analytics Table */}
          <div className="rounded-[20px] border border-[var(--color-border)] bg-[var(--bg-card)] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Course Analytics</h2>
              <button
                type="button"
                onClick={() => handleExport('courses')}
                className="text-xs font-semibold text-[#E87963] hover:underline"
              >
                Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
                  <tr>
                    <th className="py-2 pr-4">Course</th>
                    <th className="py-2 pr-4">Enrolled</th>
                    <th className="py-2 pr-4">Completed</th>
                    <th className="py-2 pr-4">Quizzes</th>
                    <th className="py-2 pr-4">Attempts</th>
                    <th className="py-2">Avg Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {courseAnalytics.map((c) => (
                    <tr key={c.courseId}>
                      <td className="py-2.5 pr-4 font-medium">{c.title}</td>
                      <td className="py-2.5 pr-4">{c.totalEnrolled}</td>
                      <td className="py-2.5 pr-4">{c.completedEnrollments}</td>
                      <td className="py-2.5 pr-4">{c.publishedQuizzes}</td>
                      <td className="py-2.5 pr-4">{c.totalAttempts}</td>
                      <td className="py-2.5">{c.averageScore}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quiz Analytics Table */}
          <div className="rounded-[20px] border border-[var(--color-border)] bg-[var(--bg-card)] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Quiz Analytics</h2>
              <button
                type="button"
                onClick={() => handleExport('quizzes')}
                className="text-xs font-semibold text-[#E87963] hover:underline"
              >
                Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
                  <tr>
                    <th className="py-2 pr-4">Quiz</th>
                    <th className="py-2 pr-4">ID</th>
                    <th className="py-2 pr-4">Attempts</th>
                    <th className="py-2 pr-4">Avg %</th>
                    <th className="py-2 pr-4">High / Low</th>
                    <th className="py-2">Pass %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {quizAnalytics.map((q) => (
                    <tr key={q.quizId}>
                      <td className="py-2.5 pr-4 font-medium">{q.title}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{q.customQuizId}</td>
                      <td className="py-2.5 pr-4">{q.totalAttempts}</td>
                      <td className="py-2.5 pr-4">{q.averageScore}%</td>
                      <td className="py-2.5 pr-4">{q.highestScore}% / {q.lowestScore}%</td>
                      <td className="py-2.5">{q.passPercentage != null ? `${q.passPercentage}%` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Question-wise Analysis */}
          <div className="rounded-[20px] border border-[var(--color-border)] bg-[var(--bg-card)] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Question-wise Analysis</h2>
              <button
                type="button"
                onClick={() => handleExport('questions')}
                className="text-xs font-semibold text-[#E87963] hover:underline"
              >
                Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
                  <tr>
                    <th className="py-2 pr-4">Question</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Responses</th>
                    <th className="py-2 pr-4">Correct %</th>
                    <th className="py-2 pr-4">Incorrect %</th>
                    <th className="py-2">Pending Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {questionAnalytics.map((q) => (
                    <tr key={q.questionId}>
                      <td className="py-2.5 pr-4 max-w-md truncate">{q.questionText}</td>
                      <td className="py-2.5 pr-4">{q.questionType}</td>
                      <td className="py-2.5 pr-4">{q.totalResponses}</td>
                      <td className="py-2.5 pr-4 text-[#3C8D78]">{q.correctPercentage}%</td>
                      <td className="py-2.5 pr-4 text-[#E87963]">{q.incorrectPercentage}%</td>
                      <td className="py-2.5">{q.pendingEvaluations}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </StudentPageContainer>
  );
}
