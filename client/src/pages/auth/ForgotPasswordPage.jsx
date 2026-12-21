import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, GraduationCap, Mail } from 'lucide-react';
import { forgotPasswordRequest } from '../../api/authApi.js';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const data = await forgotPasswordRequest(email);
      setSuccessMessage(
        data.message ||
          'If an eligible account exists for that email, a password reset link has been sent.'
      );
    } catch (err) {
      setError(err.message || 'Unable to process password reset request.');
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
            <h1 className="text-xl font-bold text-[#292D32]">Forgot Password</h1>
            <p className="text-xs text-[#73777D]">
              Enter your registered Student or Instructor email
            </p>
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

        {successMessage && (
          <div
            role="status"
            className="rounded-xl border border-[#3C8D78]/30 bg-[#E7F1ED] px-3.5 py-2.5 text-sm text-[#292D32]"
          >
            {successMessage}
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

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E87963] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#d66852] disabled:opacity-50"
          >
            <Mail className="h-4 w-4" />
            <span>{submitting ? 'Sending link...' : 'Send Reset Link'}</span>
          </button>
        </form>

        <Link
          to="/login"
          className="flex items-center justify-center gap-1.5 text-sm font-medium text-[#73777D] hover:text-[#292D32] transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </div>
  );
}
