import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import HomePage from './pages/shared/HomePage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';

const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage.jsx'));
const PlaceholderPage = lazy(() => import('./components/PlaceholderPage.jsx'));
const InstructorDashboardPage = lazy(() => import('./pages/instructor/InstructorDashboardPage.jsx'));
const InstructorCoursesPage = lazy(() => import('./pages/instructor/InstructorCoursesPage.jsx'));
const InstructorCourseDetailPage = lazy(() => import('./pages/instructor/InstructorCourseDetailPage.jsx'));
const InstructorMaterialsPage = lazy(() => import('./pages/instructor/InstructorMaterialsPage.jsx'));
const InstructorGenerationPage = lazy(() => import('./pages/instructor/InstructorGenerationPage.jsx'));
const InstructorQuestionBankPage = lazy(() => import('./pages/instructor/InstructorQuestionBankPage.jsx'));
const InstructorQuizzesPage = lazy(() => import('./pages/instructor/InstructorQuizzesPage.jsx'));
const InstructorStudentsPage = lazy(() => import('./pages/instructor/InstructorStudentsPage.jsx'));
const InstructorStudentDetailPage = lazy(() => import('./pages/instructor/InstructorStudentDetailPage.jsx'));
const InstructorAnalyticsPage = lazy(() => import('./pages/instructor/InstructorAnalyticsPage.jsx'));
const StudentDashboardPage = lazy(() => import('./pages/student/StudentDashboardPage.jsx'));
const StudentExplorePage = lazy(() => import('./pages/student/StudentExplorePage.jsx'));
const StudentCoursesPage = lazy(() => import('./pages/student/StudentCoursesPage.jsx'));
const StudentMaterialsPage = lazy(() => import('./pages/student/StudentMaterialsPage.jsx'));
const StudentQuizzesPage = lazy(() => import('./pages/student/StudentQuizzesPage.jsx'));
const StudentAttemptPage = lazy(() => import('./pages/student/StudentAttemptPage.jsx'));
const StudentResultsPage = lazy(() => import('./pages/student/StudentResultsPage.jsx'));
const StudentQuizHistoryPage = lazy(() => import('./pages/student/StudentQuizHistoryPage.jsx'));
const StudentProgressPage = lazy(() => import('./pages/student/StudentProgressPage.jsx'));
const SettingsPage = lazy(() => import('./pages/shared/SettingsPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/shared/NotFoundPage.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'));
const AdminInstructorRequestsPage = lazy(() => import('./pages/admin/AdminInstructorRequestsPage.jsx'));
const AdminInstructorsPage = lazy(() => import('./pages/admin/AdminInstructorsPage.jsx'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-[var(--bg-page)] text-sm text-[var(--color-text-muted)]">
              Loading...
            </div>
          }
        >
          <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Instructor Portal */}
          <Route element={<ProtectedRoute allowedRoles={['instructor']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/instructor/dashboard" element={<InstructorDashboardPage />} />
              <Route path="/instructor/courses" element={<InstructorCoursesPage />} />
              <Route path="/instructor/courses/:id" element={<InstructorCourseDetailPage />} />
              <Route path="/instructor/materials" element={<InstructorMaterialsPage />} />
              <Route path="/instructor/generation" element={<InstructorGenerationPage />} />
              <Route path="/instructor/questions" element={<InstructorQuestionBankPage />} />
              <Route path="/instructor/quizzes" element={<InstructorQuizzesPage />} />
              <Route path="/instructor/students" element={<InstructorStudentsPage />} />
              <Route path="/instructor/students/:studentId" element={<InstructorStudentDetailPage />} />
              <Route path="/instructor/analytics" element={<InstructorAnalyticsPage />} />
              <Route path="/instructor/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* Student Portal */}
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/student/dashboard" element={<StudentDashboardPage />} />
              <Route path="/student/explore" element={<StudentExplorePage />} />
              <Route path="/student/courses" element={<StudentCoursesPage />} />
              <Route path="/student/materials" element={<StudentMaterialsPage />} />
              <Route path="/student/quizzes" element={<StudentQuizzesPage />} />
              <Route path="/student/quizzes/:quizId/history" element={<StudentQuizHistoryPage />} />
              <Route path="/student/attempts/:attemptId" element={<StudentAttemptPage />} />
              <Route path="/student/results" element={<StudentResultsPage />} />
              <Route path="/student/progress" element={<StudentProgressPage />} />
              <Route path="/student/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* Admin Portal */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/admin/instructors/requests" element={<AdminInstructorRequestsPage />} />
              <Route path="/admin/instructors" element={<AdminInstructorsPage />} />
              <Route path="/admin/students" element={<PlaceholderPage title="Students" description="Student management APIs are not yet implemented." />} />
              <Route path="/admin/courses" element={<PlaceholderPage title="Courses" description="Admin course governance APIs are not yet implemented." />} />
              <Route path="/admin/assignments" element={<PlaceholderPage title="Assignments" description="Course assignment APIs are not yet implemented." />} />
              <Route path="/admin/audit-logs" element={<PlaceholderPage title="Audit Logs" description="Audit log viewer API is not yet implemented." />} />
              <Route path="/admin/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="/" element={<HomePage />} />
          <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
