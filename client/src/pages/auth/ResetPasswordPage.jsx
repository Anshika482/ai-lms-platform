import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, KeyRound } from 'lucide-react';
import { resetPasswordRequest } from '../../api/authApi.js';
import {
  isPasswordPolicyMet,
  PasswordMatchStatus,
  PasswordRequirementsChecklist,
} from '../../components/PasswordRequirementsChecklist.jsx';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Reset token is missing from the URL.');
      return;
    }
    if (!isPasswordPolicyMet(password)) {
      setError('Please satisfy all password requirements (8+ chars, uppercase, lowercase, number, and symbol).');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await resetPasswordRequest({ token, password });
      setSuccessMessage(data.message || 'Password has been reset successfully.');
    } catch (err) {
      setError(err.message || 'Unable to reset password.');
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
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#292D32] text-white"
          >
            <GraduationCap className="h-5 w-5 text-[#E87963]" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#292D32]">Reset Password</h1>
            <p className="text-xs text-[#73777D]">Choose a new password for your account</p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {successMessage ? (
          <div className="space-y-4">
            <div
              role="status"
              className="rounded-xl border border-[#3C8D78]/30 bg-[#E7F1ED] px-3.5 py-2.5 text-sm text-[#292D32]"
            >
              {successMessage}
            </div>
            <Link
              to="/login"
              className="flex w-full items-center justify-center rounded-xl bg-[#E87963] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#d66852]"
            >
              Go to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-1.5 text-[#292D32]">
                New Password
              </label>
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
              <PasswordRequirementsChecklist password={password} />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium mb-1.5 text-[#292D32]">
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF] px-3.5 py-2.5 text-sm outline-none focus:border-[#E87963]"
              />
              <PasswordMatchStatus password={password} confirmPassword={confirmPassword} />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E87963] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#d66852] disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" />
              <span>{submitting ? 'Resetting...' : 'Reset Password'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
