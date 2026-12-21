import { Link } from 'react-router-dom';
import { ChevronRight, Globe, GraduationCap, Mail, Share2 } from 'lucide-react';

export default function Footer() {
  return (
    <footer>
      {/* Top CTA Block */}
      <section
        className="hp-section relative overflow-hidden text-center"
        style={{ backgroundColor: 'var(--ivory)' }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 bottom-0 -translate-x-1/2 h-72 w-[780px] rounded-t-full opacity-90 blur-2xl"
          style={{
            background: 'radial-gradient(circle at 50% 80%, var(--coral-soft), var(--peach), transparent 75%)',
          }}
        />
        <div className="hp-container relative z-10 space-y-6">
          <h2 className="text-3xl sm:text-5xl tracking-tight">Start learning smarter today.</h2>
          <div>
            <Link
              to="/login"
              className="hp-pill-btn inline-flex items-center gap-1.5 px-7 py-3.5 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--charcoal)' }}
            >
              <span>Get Started</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer Body */}
      <div style={{ backgroundColor: 'var(--charcoal)', color: '#FFFFFF' }}>
        <div className="hp-container py-14 space-y-10">
          {/* Row 1 */}
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="h-6 w-6" style={{ color: 'var(--coral)' }} />
                <span className="text-lg font-semibold">Learnova</span>
              </div>
              <p className="max-w-xs text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>
                An AI-powered learning management system for students, instructors, and academic
                institutions.
              </p>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
              <div className="space-y-3">
                <p className="font-semibold text-white">Platform</p>
                <ul className="space-y-2" style={{ color: 'rgba(255,255,255,0.7)' }}>
                  <li><a href="#top" className="hover:text-[#E8735A] transition">Home</a></li>
                  <li><a href="#ai-features" className="hover:text-[#E8735A] transition">Features</a></li>
                  <li><a href="#how-it-works" className="hover:text-[#E8735A] transition">How it Works</a></li>
                  <li><a href="#portals" className="hover:text-[#E8735A] transition">Portals</a></li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="font-semibold text-white">Company</p>
                <ul className="space-y-2" style={{ color: 'rgba(255,255,255,0.7)' }}>
                  <li><Link to="/login?role=student" className="hover:text-[#E8735A] transition">Student Login</Link></li>
                  <li><Link to="/login?role=instructor" className="hover:text-[#E8735A] transition">Instructor Login</Link></li>
                  <li><Link to="/login?role=admin" className="hover:text-[#E8735A] transition">Admin Login</Link></li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="font-semibold text-white">Legal</p>
                <ul className="space-y-2" style={{ color: 'rgba(255,255,255,0.7)' }}>
                  <li><a href="#top" className="hover:text-[#E8735A] transition">Privacy Policy</a></li>
                  <li><a href="#top" className="hover:text-[#E8735A] transition">Terms of Service</a></li>
                </ul>
              </div>
            </div>
          </div>

          {/* Row 2: Social icons in coral circles */}
          <div className="flex justify-end gap-3">
            {[Globe, Mail, Share2].map((Icon, idx) => (
              <a
                key={idx}
                href="#top"
                aria-label="Platform link"
                className="flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:opacity-90"
                style={{ backgroundColor: 'var(--coral)' }}
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>

          {/* Divider + Bottom Row */}
          <div
            className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 text-xs border-t"
            style={{ borderColor: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.7)' }}
          >
            <p>&copy; {new Date().getFullYear()} Learnova. All rights reserved.</p>
            <p>Made with care</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
