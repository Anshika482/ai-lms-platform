import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, LogIn, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';

export default function LoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const isAdmin = roleParam === 'admin';

  const [selectedRole, setSelectedRole] = useState(
    roleParam === 'instructor' ? 'instructor' : 'student'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const user = await login({ email, password });
      const expectedRole = isAdmin ? 'admin' : selectedRole;

      if (user.role !== expectedRole) {
        await logout();
        setError(`This account is registered as ${user.role}, not ${expectedRole}.`);
        return;
      }

      const target =
        user.role === 'instructor'
          ? '/instructor/dashboard'
          : user.role === 'admin'
            ? '/admin/dashboard'
            : '/student/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F4EF] px-4 py-12 text-[#292D32]">
      <div className="w-full max-w-md rounded-2xl border border-[#EAE6DF] bg-white p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#292D32] text-sm font-bold text-white"
          >
            AI
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#292D32]">
              {isAdmin ? 'Administrator Login' : 'Sign in to AI LMS'}
            </h1>
            <p className="text-xs text-[#73777D]">
              {isAdmin
                ? 'Restricted institutional administration portal'
                : 'Choose your role to access your learning portal'}
            </p>
          </div>
        </div>

        {!isAdmin && (
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Select login role">
            <button
              type="button"
              onClick={() => setSelectedRole('student')}
              className={`rounded-xl border p-3.5 text-left transition ${
                selectedRole === 'student'
                  ? 'border-[#E87963] bg-[#FCECE7]/60 shadow-sm'
                  : 'border-[#EAE6DF] bg-white hover:border-[#292D32]/30'
              }`}
            >
              <GraduationCap
                className={`h-5 w-5 mb-2 ${
                  selectedRole === 'student' ? 'text-[#E87963]' : 'text-[#73777D]'
                }`}
              />
              <p className="text-sm font-semibold text-[#292D32]">Student</p>
              <p className="text-[11px] text-[#73777D]">Courses &amp; quizzes</p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRole('instructor')}
              className={`rounded-xl border p-3.5 text-left transition ${
                selectedRole === 'instructor'
                  ? 'border-[#E87963] bg-[#FCECE7]/60 shadow-sm'
                  : 'border-[#EAE6DF] bg-white hover:border-[#292D32]/30'
              }`}
            >
              <UserCheck
                className={`h-5 w-5 mb-2 ${
                  selectedRole === 'instructor' ? 'text-[#E87963]' : 'text-[#73777D]'
                }`}
              />
              <p className="text-sm font-semibold text-[#292D32]">Instructor</p>
              <p className="text-[11px] text-[#73777D]">Teaching &amp; grading</p>
            </button>
          </div>
        )}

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
              className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#E87963]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-1.5 text-[#292D32]">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF]/50 px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-[#E87963]"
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
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E87963] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
          >
            {isAdmin ? <ShieldCheck className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
            <span>
              {submitting
                ? 'Signing in...'
                : isAdmin
                  ? 'Sign In as Administrator'
                  : selectedRole === 'instructor'
                    ? 'Sign In as Instructor'
                    : 'Sign In as Student'}
            </span>
          </button>
        </form>

        {isAdmin ? (
          <p className="text-center text-xs text-[#73777D]">
            Administrator accounts are provisioned securely by your institution.
          </p>
        ) : (
          <p className="text-center text-sm text-[#73777D]">
            New student?{' '}
            <Link to="/register?role=student" className="font-semibold text-[#E87963] hover:underline">
              Create a student account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
