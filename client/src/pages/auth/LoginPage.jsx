import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, LogIn, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';

const ROLES = [
  { id: 'student', label: 'Student', icon: GraduationCap },
  { id: 'instructor', label: 'Instructor', icon: UserCheck },
  { id: 'admin', label: 'Admin', icon: ShieldCheck },
];

export default function LoginPage() {
  const { login, demoLogin, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');

  const [selectedRole, setSelectedRole] = useState(
    ['student', 'instructor', 'admin'].includes(roleParam) ? roleParam : 'student'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const redirectForRole = (role) => {
    if (role === 'instructor') return '/instructor/dashboard';
    if (role === 'admin') return '/admin/dashboard';
    return '/student/dashboard';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const user = await login({ email, password });
      if (user.role !== selectedRole) {
        await logout();
        setError(`This account is registered as ${user.role}, not ${selectedRole}.`);
        return;
      }
      navigate(redirectForRole(user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setDemoLoading(true);
    try {
      const user = await demoLogin(selectedRole);
      navigate(redirectForRole(user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Demo login is currently unavailable');
    } finally {
      setDemoLoading(false);
    }
  };

  const roleLabel =
    selectedRole === 'admin' ? 'Admin' : selectedRole === 'instructor' ? 'Instructor' : 'Student';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F4EF] px-4 py-12 text-[#292D32]">
      <div className="w-full max-w-md rounded-2xl border border-[#EAE6DF] bg-white p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#292D32] text-white"
          >
            <GraduationCap className="h-5 w-5 text-[#E87963]" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#292D32]">Sign in to Learnova</h1>
            <p className="text-xs text-[#73777D]">Select your role to continue</p>
          </div>
        </div>

        {/* 3 Role Tabs */}
        <div
          role="tablist"
          aria-label="Login role selector"
          className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F7F4EF] border border-[#EAE6DF] p-1"
        >
          {ROLES.map((r) => {
            const Icon = r.icon;
            const active = selectedRole === r.id;
            return (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedRole(r.id);
                  setError('');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#E87963] text-white shadow-sm'
                    : 'text-[#73777D] hover:text-[#292D32]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{r.label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1.5 text-[#292D32]">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF] px-3.5 py-2.5 text-sm outline-none focus:border-[#E87963]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="password" className="block text-sm font-medium text-[#292D32]">
                Password
              </label>
              {selectedRole !== 'admin' && (
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#E87963] hover:underline"
                >
                  Forgot Password?
                </Link>
              )}
            </div>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF] px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-[#E87963]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#73777D] hover:text-[#292D32]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || demoLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E87963] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#d66852] disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            <span>{submitting ? 'Signing in...' : `Login as ${roleLabel}`}</span>
          </button>
        </form>

        {/* Actions Below Login */}
        <div className="space-y-2.5 pt-2 border-t border-[#EAE6DF]">
          <button
            type="button"
            disabled={demoLoading || submitting}
            onClick={handleDemoLogin}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#3C8D78]/30 bg-[#E7F1ED] px-4 py-2.5 text-sm font-semibold text-[#3C8D78] transition hover:bg-[#d8ebe4] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {demoLoading ? 'Signing in...' : `Continue with ${roleLabel} Demo`}
            </span>
          </button>

          {selectedRole === 'student' && (
            <Link
              to="/register?role=student"
              className="block w-full rounded-xl border border-[#EAE6DF] px-4 py-2.5 text-center text-sm font-medium text-[#292D32] hover:border-[#E87963] transition"
            >
              Register as Student
            </Link>
          )}

          {selectedRole === 'instructor' && (
            <Link
              to="/register?role=instructor"
              className="block w-full rounded-xl border border-[#EAE6DF] px-4 py-2.5 text-center text-sm font-medium text-[#292D32] hover:border-[#E87963] transition"
            >
              Register as Instructor
            </Link>
          )}

          {selectedRole === 'admin' && (
            <p className="text-center text-xs text-[#73777D] pt-1">
              Administrator accounts are provisioned securely. Public admin registration is disabled.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
