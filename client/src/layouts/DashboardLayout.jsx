import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpen,
  CheckSquare,
  Compass,
  FileText,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';

const INSTRUCTOR_NAV = [
  { to: '/instructor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/instructor/courses', label: 'Courses', icon: BookOpen },
  { to: '/instructor/materials', label: 'Materials', icon: FileText },
  { to: '/instructor/generation', label: 'AI Generation', icon: Sparkles },
  { to: '/instructor/questions', label: 'Question Bank', icon: CheckSquare },
  { to: '/instructor/quizzes', label: 'Quizzes', icon: GraduationCap },
  { to: '/instructor/students', label: 'Students', icon: Users },
  { to: '/instructor/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/instructor/settings', label: 'Settings', icon: Settings },
];

const STUDENT_NAV = [
  { to: '/student/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/student/explore', label: 'Explore Courses', icon: Compass },
  { to: '/student/courses', label: 'My Courses', icon: BookOpen },
  { to: '/student/materials', label: 'Study Materials', icon: FileText },
  { to: '/student/quizzes', label: 'Quizzes', icon: GraduationCap },
  { to: '/student/results', label: 'Results & History', icon: BarChart3 },
  { to: '/student/progress', label: 'Learning Progress', icon: TrendingUp },
  { to: '/student/settings', label: 'Settings', icon: Settings },
];

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/instructors/requests', label: 'Instructor Requests', icon: Users },
  { to: '/admin/instructors', label: 'Instructors', icon: CheckSquare },
  { to: '/admin/students', label: 'Students', icon: GraduationCap },
  { to: '/admin/courses', label: 'Courses', icon: BookOpen },
  { to: '/admin/assignments', label: 'Assignments', icon: FileText },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains('dark'));

  const navItems =
    user?.role === 'admin'
      ? ADMIN_NAV
      : user?.role === 'instructor'
        ? INSTRUCTOR_NAV
        : STUDENT_NAV;
  const activeItem = navItems.find((item) => location.pathname.startsWith(item.to));
  const pageTitle = activeItem ? activeItem.label : 'AI LMS';

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isWarmPortal =
    user?.role === 'student' || user?.role === 'instructor' || user?.role === 'admin';
  const sidebarBg = isWarmPortal ? 'bg-[#292D32] border-[#202328]' : 'bg-[#0B3D2A] border-[#14532D]';
  const activeNavBg = isWarmPortal ? 'bg-[#E87963] text-white shadow-sm' : 'bg-[#22A06B] text-white shadow-sm';
  const brandBadgeBg = isWarmPortal ? 'bg-[#E87963]' : 'bg-[#22A06B]';
  const pageBg = isWarmPortal ? 'bg-[#F7F4EF] dark:bg-[#101B16]' : 'bg-[var(--bg-page)]';

  const SidebarContent = () => (
    <div className={`flex h-full flex-col justify-between text-white border-r ${sidebarBg}`}>
      <div>
        <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
          <Link to="/" className="flex items-center gap-2.5">
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${brandBadgeBg} text-xs font-bold text-white`}>
              AI
            </div>
            <span className="text-lg font-semibold tracking-tight text-white">
              AI LMS
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-1.5 text-white/75 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1.5" aria-label="Sidebar Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? activeNavBg
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-white/10 space-y-2">
        <Link
          to="/"
          onClick={() => setDrawerOpen(false)}
          className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white transition"
        >
          <Globe className="h-4 w-4 shrink-0" />
          <span>Visit Website</span>
        </Link>
        <div className="flex items-center gap-2.5 px-3 py-1.5">
          <div className={`flex h-8 w-8 items-center justify-center rounded-full ${brandBadgeBg} text-xs font-semibold text-white shrink-0`}>
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
            <p className="text-[11px] capitalize text-white/65">{user?.role}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-sm font-medium text-red-200 hover:bg-red-500/20 transition"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen flex ${pageBg} text-[var(--color-text)]`}>
      {/* Desktop fixed 250px sidebar */}
      <aside className="hidden lg:block w-[250px] shrink-0 fixed inset-y-0 left-0 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 w-[250px] z-50">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[250px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[var(--color-border)] bg-[var(--bg-card)] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-[var(--color-text-muted)] hover:bg-black/5"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-semibold truncate">{pageTitle}</h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-1.5">
              <Search className="h-4 w-4 text-[var(--color-text-muted)]" />
              <input
                type="search"
                placeholder="Search..."
                aria-label="Search"
                className="w-40 bg-transparent text-sm outline-none placeholder:text-[var(--color-text-muted)]"
              />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="rounded-lg p-2 text-[var(--color-text-muted)] hover:bg-black/5 dark:hover:bg-white/5"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              aria-label="Notifications"
              className="rounded-lg p-2 text-[var(--color-text-muted)] hover:bg-black/5 dark:hover:bg-white/5"
            >
              <Bell className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 pl-2 border-l border-[var(--color-border)]">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-accent)] text-xs font-semibold text-white">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold leading-tight">{user?.name}</p>
                <p className="text-[11px] capitalize text-[var(--color-text-muted)]">
                  {user?.role}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
