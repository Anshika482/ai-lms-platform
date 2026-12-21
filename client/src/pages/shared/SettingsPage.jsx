import { useState } from 'react';
import { Moon, Sun, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';

export default function SettingsPage() {
  const { user } = useAuth();
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains('dark'));

  const handleToggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold">Settings</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          View your account profile and manage local display preferences
        </p>
      </div>

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-primary)] text-white">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold">Account Profile</h3>
            <p className="text-xs text-[var(--color-text-muted)]">
              Loaded from your authenticated session
            </p>
          </div>
        </div>

        <dl className="grid gap-3 sm:grid-cols-2 text-sm pt-2 border-t border-[var(--color-border)]">
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">Name</dt>
            <dd className="font-medium">{user?.name || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">Email</dt>
            <dd className="font-medium">{user?.email || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">Role</dt>
            <dd className="font-medium capitalize">{user?.role || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">Account Status</dt>
            <dd className="font-medium">{user?.isActive ? 'Active' : 'Inactive'}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm flex items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold">Appearance</h3>
          <p className="text-xs text-[var(--color-text-muted)]">
            Switch between light and dark theme
          </p>
        </div>
        <button
          type="button"
          onClick={handleToggleTheme}
          aria-label="Toggle dark mode"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium hover:border-[var(--color-accent)]"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </section>
    </div>
  );
}
