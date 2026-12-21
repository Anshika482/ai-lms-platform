import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const MOCK_COURSES = [
  { title: 'UI & Visual Design', instructor: 'Kristin Watson', role: 'Course Lead', students: '249 Students', lessons: '13/19 Lessons', tint: '#DDEBE7' },
  { title: 'Machine Learning', instructor: 'Wade Warren', role: 'AI Faculty', students: '180 Students', lessons: '08/15 Lessons', tint: '#FBE3DA' },
  { title: 'Data Structures', instructor: 'Elena Rostova', role: 'CS Faculty', students: '210 Students', lessons: '11/16 Lessons', tint: '#EADCF8' },
];

export default function JourneySection() {
  const [offset, setOffset] = useState(0);

  return (
    <section
      id="student-portal"
      className="hp-section relative overflow-hidden"
      style={{ backgroundColor: 'var(--ivory-deep)' }}
    >
      {/* Two large diagonal --peach shapes in top corners */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rotate-45 rounded-3xl"
        style={{ backgroundColor: 'var(--peach)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rotate-45 rounded-3xl"
        style={{ backgroundColor: 'var(--peach)' }}
      />

      <div className="hp-container relative z-10">
        {/* Rounded 32px Container */}
        <div
          className="relative rounded-[32px] p-6 sm:p-10 shadow-sm space-y-8"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.72)',
            border: '1px solid var(--border)',
            boxShadow: '0 16px 40px rgba(43, 43, 43, 0.06)',
          }}
        >
          {/* Floating feature pill chips */}
          <div className="hidden lg:flex items-center gap-3 absolute -top-4 right-10">
            {['Track progress', 'Join live classes', 'Earn rankings'].map((chip) => (
              <span
                key={chip}
                className="rounded-full px-3.5 py-1 text-xs font-semibold shadow-sm"
                style={{
                  backgroundColor: 'var(--white)',
                  border: '1px solid var(--border)',
                  color: 'var(--charcoal)',
                }}
              >
                {chip}
              </span>
            ))}
          </div>

          {/* Top Row */}
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-4xl sm:text-[56px] leading-[1.08] font-normal">
                Hello, <strong className="font-semibold">Student</strong> 👋
              </h2>
              <p className="text-lg sm:text-[20px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                Explore courses, track progress and achieve your learning goals smoothly.
              </p>
              <div className="pt-1">
                <Link
                  to="/login?role=student"
                  className="hp-pill-btn inline-flex items-center px-6 py-3 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--coral)' }}
                >
                  Explore Student Portal
                </Link>
              </div>
            </div>

            {/* Right: My Courses Carousel Card */}
            <div className="lg:col-span-7 hp-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">My Courses</h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOffset((p) => (p === 0 ? MOCK_COURSES.length - 1 : p - 1))}
                    aria-label="Previous course"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border"
                    style={{ borderColor: 'var(--border)', color: 'var(--charcoal)' }}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOffset((p) => (p + 1) % MOCK_COURSES.length)}
                    aria-label="Next course"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: 'var(--coral)' }}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {MOCK_COURSES.map((_, i) => {
                  const c = MOCK_COURSES[(i + offset) % MOCK_COURSES.length];
                  return (
                    <div
                      key={c.title}
                      className="rounded-2xl border p-3 space-y-2.5"
                      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--white)' }}
                    >
                      <div className="h-20 rounded-xl" style={{ backgroundColor: c.tint }} />
                      <div>
                        <p className="text-xs font-semibold truncate">{c.instructor}</p>
                        <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{c.role}</p>
                      </div>
                      <div className="flex items-center justify-between text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        <span>{c.students}</span>
                        <span>{c.lessons}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Row: Three Equal White Cards */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* 1. Course Progress */}
            <div className="hp-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Course Progress</h3>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Sample</span>
              </div>

              <div className="flex items-center gap-4">
                <svg viewBox="0 0 64 64" className="h-16 w-16 shrink-0">
                  <circle cx="32" cy="32" r="26" fill="none" stroke="#E8DFD0" strokeWidth="6" />
                  <circle
                    cx="32"
                    cy="32"
                    r="26"
                    fill="none"
                    stroke="#7FA39C"
                    strokeWidth="6"
                    strokeDasharray="111 163"
                    strokeLinecap="round"
                    transform="rotate(-90 32 32)"
                  />
                  <text x="32" y="36" textAnchor="middle" fontSize="12" fontWeight="600" fill="#2B2B2B">
                    68%
                  </text>
                </svg>
                <div>
                  <p className="text-xs font-semibold">Attendance</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    13 of 19 classes attended
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center gap-3">
                  <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0">
                    <circle cx="32" cy="32" r="24" fill="none" stroke="#E8DFD0" strokeWidth="6" />
                    <circle
                      cx="32"
                      cy="32"
                      r="24"
                      fill="none"
                      stroke="#B89AA3"
                      strokeWidth="6"
                      strokeDasharray="99 150"
                      strokeLinecap="round"
                      transform="rotate(-90 32 32)"
                    />
                    <text x="32" y="36" textAnchor="middle" fontSize="11" fontWeight="600" fill="#2B2B2B">
                      66%
                    </text>
                  </svg>
                  <div>
                    <p className="text-xs font-semibold">Next Class</p>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Algorithms 101</p>
                  </div>
                </div>
                <span
                  className="hp-pill-btn px-3 py-1 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: 'var(--coral)' }}
                >
                  Join Class
                </span>
              </div>
            </div>

            {/* 2. Leaderboard */}
            <div className="hp-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">My Leaderboard</h3>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Sample</span>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  { name: 'Student', mark: '96%', pos: '1st', highlight: true },
                  { name: 'Courtney Henry', mark: '95.5%', pos: '2nd', highlight: false },
                  { name: 'Floyd Miles', mark: '95%', pos: '3rd', highlight: false },
                  { name: 'Savannah Nguyen', mark: '94%', pos: '4th', highlight: false },
                ].map((row) => (
                  <div
                    key={row.name}
                    className="flex items-center justify-between rounded-xl px-3 py-2"
                    style={{
                      backgroundColor: row.highlight ? 'var(--coral-soft)' : 'var(--ivory)',
                    }}
                  >
                    <div>
                      <p className="font-semibold">{row.name}</p>
                      <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        Mark: {row.mark}
                      </p>
                    </div>
                    <span className="font-semibold">{row.pos}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Assignments */}
            <div className="hp-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">My Assignment</h3>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Aug 2025</span>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[10px]">
                {['11', '12', '13', '14', '15', '16', '17'].map((d) => (
                  <div
                    key={d}
                    className="py-1 rounded-full font-medium"
                    style={
                      d === '14'
                        ? { border: '2px solid var(--coral)', color: 'var(--coral)', fontWeight: 700 }
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    {d}
                  </div>
                ))}
              </div>
              <div className="space-y-2 text-xs pt-1">
                {[
                  { title: 'Design System', status: 'Done', bg: 'var(--sage-soft)', fg: 'var(--charcoal)' },
                  { title: 'LMS Case Study', status: 'Due soon', bg: 'var(--coral-soft)', fg: 'var(--coral)' },
                  { title: 'UX Research', status: 'Done', bg: 'var(--sage-soft)', fg: 'var(--charcoal)' },
                ].map((a) => (
                  <div
                    key={a.title}
                    className="flex items-center justify-between rounded-xl border px-3 py-2"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <span className="font-medium">{a.title}</span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                      style={{ backgroundColor: a.bg, color: a.fg }}
                    >
                      {a.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
