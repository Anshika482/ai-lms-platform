import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, GraduationCap, Menu, X } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth.js';

export default function Navbar() {
  const { user, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'instructor'
      ? '/instructor/dashboard'
      : user?.role === 'admin'
        ? '/admin/dashboard'
        : '/student/dashboard';

  const navLinks = [
    { href: '#top', label: 'Home', active: true },
    { href: '#ai-features', label: 'Features', active: false },
    { href: '#how-it-works', label: 'How it Works', active: false },
    { href: '#portals', label: 'Portals', active: false },
  ];

  return (
    <header
      className="sticky top-0 z-40 border-b"
      style={{
        height: '72px',
        backgroundColor: 'rgba(255, 251, 242, 0.95)',
        borderColor: 'var(--border)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div className="hp-container flex h-full items-center justify-between">
        {/* Left: Logo */}
        <Link to="/" className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: 'var(--charcoal)' }}
          >
            <GraduationCap className="h-5 w-5" style={{ color: 'var(--coral)' }} />
          </div>
          <span className="text-lg font-semibold tracking-tight" style={{ color: 'var(--charcoal)' }}>
            Learnova
          </span>
        </Link>

        {/* Center: Pill Container */}
        <nav
          aria-label="Homepage Navigation"
          className="hidden md:flex items-center gap-1 p-1.5"
          style={{ backgroundColor: 'var(--peach)', borderRadius: '999px' }}
        >
          {navLinks.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="px-4 py-1.5 text-sm font-medium transition"
              style={{
                borderRadius: '999px',
                backgroundColor: item.active ? 'var(--coral-soft)' : 'transparent',
                color: 'var(--charcoal)',
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right: Charcoal Pill CTA */}
        <div className="hidden md:flex items-center">
          {!loading && (
            <Link
              to={user ? dashboardPath : '/login'}
              className="hp-pill-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--charcoal)' }}
            >
              <span>{user ? 'Go to Dashboard' : 'Get Started'}</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="md:hidden rounded-lg p-2"
          style={{ color: 'var(--charcoal)' }}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="md:hidden border-b px-6 py-4 space-y-2"
          style={{ backgroundColor: 'var(--ivory)', borderColor: 'var(--border)' }}
        >
          {navLinks.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium"
              style={{ color: 'var(--charcoal)' }}
            >
              {item.label}
            </a>
          ))}
          {!loading && (
            <Link
              to={user ? dashboardPath : '/login'}
              onClick={() => setMobileOpen(false)}
              className="hp-pill-btn mt-2 flex w-full items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--charcoal)' }}
            >
              <span>{user ? 'Go to Dashboard' : 'Get Started'}</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
