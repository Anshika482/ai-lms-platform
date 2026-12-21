import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, UserPlus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { registerInstructor } from '../../api/authApi.js';
import {
  isPasswordPolicyMet,
  PasswordMatchStatus,
  PasswordRequirementsChecklist,
} from '../../components/PasswordRequirementsChecklist.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isInstructor = searchParams.get('role') === 'instructor';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [institution, setInstitution] = useState('');
  const [designation, setDesignation] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedInstructor, setSubmittedInstructor] = useState(false);

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    setError('');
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
      await register({ name, email, password });
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInstructorSubmit = async (e) => {
    e.preventDefault();
    setError('');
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
      await registerInstructor({
        name,
        email,
        password,
        ...(department.trim() ? { department: department.trim() } : {}),
        ...(institution.trim() ? { institution: institution.trim() } : {}),
        ...(designation.trim() ? { designation: designation.trim() } : {}),
        ...(qualifications.trim() ? { qualifications: qualifications.trim() } : {}),
      });
      setSubmittedInstructor(true);
    } catch (err) {
      setError(err.message || 'Application submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F4EF] px-4 py-12 text-[#292D32]">
      <div className="w-full max-w-md rounded-2xl border border-[#EAE6DF] bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <Link
            to="/"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#292D32] text-sm font-bold text-white"
          >
            AI
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#292D32]">
              {isInstructor ? 'Instructor Registration' : 'Student Registration'}
            </h1>
            <p className="text-xs text-[#73777D]">
              {isInstructor
                ? 'Submit an instructor application for administrator approval'
                : 'Create your AI LMS student account'}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {isInstructor && submittedInstructor ? (
          <div className="space-y-4">
            <div
              role="status"
              className="rounded-xl border border-[#3C8D78]/30 bg-[#E7F1ED] p-4 text-sm text-[#292D32] space-y-2"
            >
              <div className="flex items-center gap-2 font-semibold text-[#3C8D78]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Application Submitted</span>
              </div>
              <p>
                Your instructor application has been submitted successfully. Your account is
                awaiting administrator approval.
              </p>
              <p className="text-xs text-[#73777D]">
                Instructor portal access will become available once an administrator approves your
                account.
              </p>
            </div>
            <Link
              to="/login?role=instructor"
              className="block w-full rounded-xl bg-[#E87963] px-4 py-2.5 text-center text-sm font-semibold text-white hover:opacity-95 transition"
            >
              Go to Instructor Login
            </Link>
          </div>
        ) : (
          <form
            onSubmit={isInstructor ? handleInstructorSubmit : handleStudentSubmit}
            className="space-y-4"
          >
            <div>
              <label htmlFor="name" className="block text-sm font-medium mb-1 text-[#292D32]">
                Full name
              </label>
              <input
                id="name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF]/50 px-3.5 py-2 text-sm outline-none focus:border-[#E87963]"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-1 text-[#292D32]">
                {isInstructor ? 'Institutional email' : 'Email address'}
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isInstructor ? 'faculty@university.edu' : 'student@example.com'}
                className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF]/50 px-3.5 py-2 text-sm outline-none focus:border-[#E87963]"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-1 text-[#292D32]">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower, number & symbol"
                className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF]/50 px-3.5 py-2 text-sm outline-none focus:border-[#E87963]"
              />
              <PasswordRequirementsChecklist password={password} />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium mb-1 text-[#292D32]">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF]/50 px-3.5 py-2 text-sm outline-none focus:border-[#E87963]"
              />
              <PasswordMatchStatus password={password} confirmPassword={confirmPassword} />
            </div>

            {isInstructor && (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="institution" className="block text-xs font-medium mb-1 text-[#292D32]">
                      Institution / College
                    </label>
                    <input
                      id="institution"
                      type="text"
                      required
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF]/50 px-3.5 py-2 text-sm outline-none focus:border-[#E87963]"
                    />
                  </div>
                  <div>
                    <label htmlFor="department" className="block text-xs font-medium mb-1 text-[#292D32]">
                      Department
                    </label>
                    <input
                      id="department"
                      type="text"
                      required
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF]/50 px-3.5 py-2 text-sm outline-none focus:border-[#E87963]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="designation" className="block text-xs font-medium mb-1 text-[#292D32]">
                    Designation
                  </label>
                  <input
                    id="designation"
                    type="text"
                    required
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g., Assistant Professor"
                    className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF]/50 px-3.5 py-2 text-sm outline-none focus:border-[#E87963]"
                  />
                </div>
                <div>
                  <label htmlFor="qualifications" className="block text-xs font-medium mb-1 text-[#292D32]">
                    Qualifications &amp; Bio
                  </label>
                  <textarea
                    id="qualifications"
                    rows={2}
                    required
                    value={qualifications}
                    onChange={(e) => setQualifications(e.target.value)}
                    placeholder="Ph.D. in Computer Science..."
                    className="w-full rounded-xl border border-[#EAE6DF] bg-[#F7F4EF]/50 px-3.5 py-2 text-sm outline-none focus:border-[#E87963]"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E87963] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              <span>
                {submitting
                  ? 'Submitting...'
                  : isInstructor
                    ? 'Submit Instructor Application'
                    : 'Create Student Account'}
              </span>
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[#73777D]">
          Already have an account?{' '}
          <Link
            to={`/login?role=${isInstructor ? 'instructor' : 'student'}`}
            className="font-semibold text-[#E87963] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
