import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, GraduationCap, UserCheck } from 'lucide-react';

export default function HeroSection() {
  return (
    <section id="top" className="hp-section hp-reveal" style={{ backgroundColor: 'var(--ivory)' }}>
      <div className="hp-container space-y-20">
        {/* Top Hero: 55% / 45% Two-Column Grid */}
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Column (55% -> 7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-[40px] lg:text-[64px] tracking-tight">
              Learn anytime,
              <br />
              anywhere—on
              <br />
              your schedule.
            </h1>

            <p className="max-w-[440px] text-base" style={{ color: 'var(--text-muted)' }}>
              Our AI-powered academic platform empowers students to master concepts and instructors
              to create structured courses and assessments effortlessly.
            </p>

            <div>
              <Link
                to="/login"
                className="hp-pill-btn inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--charcoal)' }}
              >
                <span>Get Started</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right Column (45% -> 5 cols): Two Tall 3:4 Cards + Avatar Stack */}
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Card 1: Lilac Soft */}
              <div
                className="aspect-[3/4] rounded-[24px] p-5 flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--lilac-soft)',
                  border: '2px solid var(--charcoal)',
                }}
              >
                <span
                  className="inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{ backgroundColor: 'var(--white)', color: 'var(--charcoal)' }}
                >
                  Student
                </span>
                <div className="flex flex-col items-center justify-center flex-1">
                  <svg viewBox="0 0 120 120" className="w-24 h-24" aria-hidden="true">
                    <circle cx="60" cy="40" r="20" fill="#2B2B2B" />
                    <path d="M28 102c0-18 14-30 32-30s32 12 32 30" fill="#E8735A" />
                    <rect x="42" y="68" width="36" height="24" rx="4" fill="#FFFFFF" stroke="#2B2B2B" strokeWidth="2" />
                  </svg>
                </div>
                <p className="text-xs font-semibold text-center" style={{ color: 'var(--charcoal)' }}>
                  Interactive Study
                </p>
              </div>

              {/* Card 2: Sage Soft */}
              <div
                className="aspect-[3/4] rounded-[24px] p-5 flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--sage-soft)',
                  border: '2px solid var(--charcoal)',
                }}
              >
                <span
                  className="inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{ backgroundColor: 'var(--white)', color: 'var(--charcoal)' }}
                >
                  Educator
                </span>
                <div className="flex flex-col items-center justify-center flex-1">
                  <svg viewBox="0 0 120 120" className="w-24 h-24" aria-hidden="true">
                    <circle cx="60" cy="40" r="20" fill="#2B2B2B" />
                    <path d="M28 102c0-18 14-30 32-30s32 12 32 30" fill="#7FA39C" />
                    <path d="M36 32l24-10 24 10-24 10-24-10z" fill="#E8735A" />
                  </svg>
                </div>
                <p className="text-xs font-semibold text-center" style={{ color: 'var(--charcoal)' }}>
                  AI Assessment Prep
                </p>
              </div>
            </div>

            {/* Overlapping Avatar Stack */}
            <div className="flex items-center justify-end gap-3 pt-1">
              <div className="flex items-center">
                {['#E8735A', '#7FA39C', '#B89AA3', '#2B2B2B'].map((bg, idx) => (
                  <div
                    key={bg}
                    className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold text-white"
                    style={{
                      backgroundColor: bg,
                      marginLeft: idx === 0 ? 0 : '-12px',
                    }}
                  >
                    {['S', 'E', 'A', 'L'][idx]}
                  </div>
                ))}
              </div>
              <div className="text-xs">
                <p className="font-semibold" style={{ color: 'var(--charcoal)' }}>120K+ learners</p>
                <p style={{ color: 'var(--text-muted)' }}>Sample community</p>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-row: Built for Students and Educators */}
        <div className="space-y-8 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <h2 className="lg:col-span-4 text-3xl sm:text-4xl">
              Built for Students and Educators
            </h2>
            <p className="lg:col-span-5 text-sm sm:text-base" style={{ color: 'var(--text-muted)' }}>
              Access organized learning materials, AI-assisted quiz generation, and real-time
              academic progress tracking in one cohesive workspace.
            </p>
            <div className="lg:col-span-3 flex lg:justify-end">
              <a
                href="#ai-features"
                className="hp-pill-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
                style={{
                  border: '1.5px solid var(--charcoal)',
                  color: 'var(--charcoal)',
                }}
              >
                <span>Learn More</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Two Audience Cards */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Student Audience Card */}
            <div className="hp-card overflow-hidden flex flex-col justify-between">
              <div
                className="h-40 flex items-center justify-center"
                style={{ backgroundColor: 'var(--sage-soft)' }}
              >
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: 'var(--white)', color: 'var(--sage)' }}
                >
                  <GraduationCap className="h-8 w-8" />
                </div>
              </div>
              <div className="p-7 space-y-4">
                <h3 className="text-xl">For Students</h3>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  Explore published courses, study PDF and DOCX materials, complete timed quizzes,
                  and track your scores.
                </p>
                <Link
                  to="/login?role=student"
                  className="hp-pill-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--coral)' }}
                >
                  <span>Student Portal</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Instructor Audience Card */}
            <div className="hp-card overflow-hidden flex flex-col justify-between">
              <div
                className="h-40 flex items-center justify-center"
                style={{ backgroundColor: 'var(--lilac-soft)' }}
              >
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: 'var(--white)', color: 'var(--charcoal)' }}
                >
                  <UserCheck className="h-8 w-8" />
                </div>
              </div>
              <div className="p-7 space-y-4">
                <h3 className="text-xl">For Educators</h3>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  Create courses, upload materials, generate validated AI questions, and review
                  student submissions.
                </p>
                <Link
                  to="/login?role=instructor"
                  className="hp-pill-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--coral)' }}
                >
                  <span>Instructor Portal</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
