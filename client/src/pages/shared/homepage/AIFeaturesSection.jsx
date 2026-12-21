import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, MessageSquare, Play, Sparkles, TrendingUp } from 'lucide-react';

export default function AIFeaturesSection() {
  return (
    <section
      id="ai-features"
      className="hp-section relative overflow-hidden"
      style={{ backgroundColor: 'var(--ivory)' }}
    >
      {/* Soft coral-to-ivory radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-44 -translate-x-1/2 h-96 w-[640px] rounded-full opacity-70 blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--coral-soft) 0%, transparent 70%)' }}
      />

      <div className="hp-container relative z-10 space-y-16">
        {/* Top Header */}
        <div className="mx-auto max-w-2xl text-center space-y-5">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {['Learn AI', 'AI Skills', 'Smart Learning', 'AI Tutor'].map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium shadow-sm"
                style={{
                  backgroundColor: 'var(--white)',
                  border: '1px solid var(--border)',
                  color: 'var(--charcoal)',
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--coral)' }} />
                <span>{tag}</span>
              </span>
            ))}
          </div>

          <h2 className="text-3xl sm:text-5xl tracking-tight">
            Where Learning Meets
            <br />
            <span style={{ color: 'var(--coral)' }}>Artificial Intelligence</span>
          </h2>

          <p className="text-sm sm:text-base" style={{ color: 'var(--text-muted)' }}>
            Learnova helps instructors transform course documents into validated assessments and
            helps students track every milestone.
          </p>

          <div>
            <Link
              to="/login"
              className="hp-pill-btn inline-flex items-center px-7 py-3 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--coral)' }}
            >
              Book a Free Demo
            </Link>
          </div>
        </div>

        {/* Center AI Visual flanked by two quote cards */}
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 hp-card p-6 space-y-3">
            <p className="text-sm font-semibold">
              “A mission to support instructors and empower every student.”
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Built for structured academic workflows with full human-in-the-loop approval.
            </p>
          </div>

          <div className="lg:col-span-4 flex justify-center">
            <div
              className="relative flex h-56 w-56 items-center justify-center rounded-full border-2 shadow-sm"
              style={{
                backgroundColor: 'var(--coral-soft)',
                borderColor: 'var(--coral)',
              }}
            >
              <Sparkles className="h-20 w-20" style={{ color: 'var(--coral)' }} />
              <span
                className="absolute flex h-12 w-12 items-center justify-center rounded-full text-white shadow-md"
                style={{ backgroundColor: 'var(--charcoal)' }}
              >
                <Play className="h-5 w-5 fill-current ml-0.5" />
              </span>
            </div>
          </div>

          <div className="lg:col-span-4 hp-card p-6 space-y-3">
            <span className="text-2xl font-bold leading-none" style={{ color: 'var(--coral)' }}>
              ”
            </span>
            <p className="text-sm font-semibold">
              Validated quiz generation from your own PDF and DOCX course materials.
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Immutable attempt snapshots keep grading fair and consistent.
            </p>
          </div>
        </div>

        {/* 12-Column Bento Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Large Featured Card: 6 cols x 2 rows */}
          <div className="lg:col-span-6 lg:row-span-2 hp-card p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'var(--coral-soft)', color: 'var(--coral)' }}
              >
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="text-2xl">AI Tutor &amp; Question Generator</h3>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Upload PDF or DOCX materials, extract structured chunks, and generate MCQ,
                True/False, and Short Answer drafts ready for instructor approval.
              </p>
            </div>

            <div
              className="rounded-2xl border p-4 space-y-2.5 text-xs"
              style={{ backgroundColor: 'var(--ivory)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center justify-between font-semibold">
                <span>Generated Draft Preview</span>
                <span style={{ color: 'var(--coral)' }}>Pending Review</span>
              </div>
              <div className="rounded-xl bg-white p-3 border" style={{ borderColor: 'var(--border)' }}>
                <p className="font-medium">Which data structure uses LIFO ordering?</p>
                <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Source: Lecture Notes &middot; Page 4
                </p>
              </div>
            </div>
          </div>

          {/* Smaller Card 1 */}
          <div
            className="lg:col-span-6 hp-card p-6 flex items-start gap-4"
            style={{ backgroundColor: 'var(--sage-soft)' }}
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--white)', color: 'var(--coral)' }}
            >
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg">Smart Quizzes</h3>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Configure timers, attempt limits, and question shuffling with immutable snapshots.
              </p>
            </div>
          </div>

          {/* Smaller Card 2 */}
          <div className="lg:col-span-3 hp-card p-6 space-y-3">
            <div
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--coral-soft)', color: 'var(--coral)' }}
            >
              <BookOpen className="h-5 w-5" />
            </div>
            <h3 className="text-base">Personalized Paths</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Organized course modules and private study materials.
            </p>
          </div>

          {/* Smaller Card 3 */}
          <div
            className="lg:col-span-3 hp-card p-6 space-y-3"
            style={{ backgroundColor: 'var(--sage-soft)' }}
          >
            <div
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--white)', color: 'var(--coral)' }}
            >
              <MessageSquare className="h-5 w-5" />
            </div>
            <h3 className="text-base">Instant Feedback</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Auto-graded objective items plus instructor short-answer reviews.
            </p>
          </div>
        </div>

        {/* Social Proof Stat Cards */}
        <div className="grid gap-6 sm:grid-cols-2 max-w-2xl mx-auto">
          <div className="hp-card p-6 text-center space-y-1">
            <p className="text-[40px] font-bold leading-none" style={{ color: 'var(--coral)' }}>
              9.8/10
            </p>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Illustrative satisfaction benchmark
            </p>
          </div>
          <div className="hp-card p-6 text-center space-y-1">
            <p className="text-[40px] font-bold leading-none" style={{ color: 'var(--coral)' }}>
              13k
            </p>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Illustrative practice assessments
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
