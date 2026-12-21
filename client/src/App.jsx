import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/auth/ResetPasswordPage.jsx';
import PlaceholderPage from './components/PlaceholderPage.jsx';
import InstructorDashboardPage from './pages/instructor/InstructorDashboardPage.jsx';
import InstructorCoursesPage from './pages/instructor/InstructorCoursesPage.jsx';
import InstructorCourseDetailPage from './pages/instructor/InstructorCourseDetailPage.jsx';
import InstructorMaterialsPage from './pages/instructor/InstructorMaterialsPage.jsx';
import InstructorGenerationPage from './pages/instructor/InstructorGenerationPage.jsx';
import InstructorQuestionBankPage from './pages/instructor/InstructorQuestionBankPage.jsx';
import InstructorQuizzesPage from './pages/instructor/InstructorQuizzesPage.jsx';
import StudentDashboardPage from './pages/student/StudentDashboardPage.jsx';
import StudentExplorePage from './pages/student/StudentExplorePage.jsx';
import StudentCoursesPage from './pages/student/StudentCoursesPage.jsx';
import StudentMaterialsPage from './pages/student/StudentMaterialsPage.jsx';
import StudentQuizzesPage from './pages/student/StudentQuizzesPage.jsx';
import StudentAttemptPage from './pages/student/StudentAttemptPage.jsx';
import StudentResultsPage from './pages/student/StudentResultsPage.jsx';
import StudentQuizHistoryPage from './pages/student/StudentQuizHistoryPage.jsx';
import StudentProgressPage from './pages/student/StudentProgressPage.jsx';
import SettingsPage from './pages/shared/SettingsPage.jsx';
import NotFoundPage from './pages/shared/NotFoundPage.jsx';
import HomePage from './pages/shared/HomePage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminInstructorRequestsPage from './pages/admin/AdminInstructorRequestsPage.jsx';
import AdminInstructorsPage from './pages/admin/AdminInstructorsPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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
              <Route path="/instructor/students" element={<PlaceholderPage title="Students" />} />
              <Route path="/instructor/analytics" element={<PlaceholderPage title="Analytics" />} />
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
      </BrowserRouter>
    </AuthProvider>
  );
}
