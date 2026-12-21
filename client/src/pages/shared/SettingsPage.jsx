import { useState } from 'react';
import { Bell, Lock, Moon, Sun, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { PageHeader, StudentPageContainer } from '../../components/student/StudentUI.jsx';

export default function SettingsPage() {
  const { user } = useAuth();
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains('dark'));

  const handleToggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
  };

  const initial = (user?.name || 'U').charAt(0).toUpperCase();

  return (
    <StudentPageContainer>
      <PageHeader
        title="Settings"
        subtitle="View your account profile and manage local display preferences"
      />

      <div className="space-y-4 max-w-2xl">
        {/* Profile Card */}
        <section className="rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-[12px]"
                style={{ backgroundColor: 'var(--tint-coral)' }}
              >
                <User aria-hidden="true" className="h-5 w-5 text-[#E87963]" strokeWidth={1.8} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--color-text)]">Profile</h2>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Loaded from your authenticated session
                </p>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3C8D78] text-sm font-bold text-white">
              {initial}
            </div>
          </div>

          <dl className="grid gap-3 border-t border-[var(--color-border)] pt-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[var(--color-text-muted)]">Name</dt>
              <dd className="font-medium text-[var(--color-text)]">{user?.name || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--color-text-muted)]">Email</dt>
              <dd className="font-medium text-[var(--color-text)]">{user?.email || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--color-text-muted)]">Role</dt>
              <dd className="font-medium capitalize text-[var(--color-text)]">{user?.role || '—'}</dd>
            </div>
          </dl>
        </section>

        {/* Appearance Card */}
        <section className="rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-[12px]"
              style={{ backgroundColor: 'var(--tint-sage)' }}
            >
              <Moon aria-hidden="true" className="h-5 w-5 text-[#E87963]" strokeWidth={1.8} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--color-text)]">Appearance</h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                Switch between light and dark theme
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleTheme}
            className="inline-flex items-center gap-2 rounded-full bg-[#E87963] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#d66852]"
          >
            {darkMode ? (
              <>
                <Sun aria-hidden="true" className="h-4 w-4" />
                <span>Light mode</span>
              </>
            ) : (
              <>
                <Moon aria-hidden="true" className="h-4 w-4" />
                <span>Dark mode</span>
              </>
            )}
          </button>
        </section>

        {/* Notifications Card */}
        <section className="rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-5 flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-[12px]"
            style={{ backgroundColor: 'var(--tint-lilac)' }}
          >
            <Bell aria-hidden="true" className="h-5 w-5 text-[#E87963]" strokeWidth={1.8} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text)]">Notifications</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Course and quiz notifications are delivered in-app.
            </p>
          </div>
        </section>

        {/* Security Card */}
        <section className="rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-5 flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-[12px]"
            style={{ backgroundColor: 'var(--tint-coral)' }}
          >
            <Lock aria-hidden="true" className="h-5 w-5 text-[#E87963]" strokeWidth={1.8} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text)]">Security</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Your session is protected by JWT authentication.
            </p>
          </div>
        </section>
      </div>
    </StudentPageContainer>
  );
}
