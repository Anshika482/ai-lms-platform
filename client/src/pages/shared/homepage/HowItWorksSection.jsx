import { BookOpen, CheckCircle2, TrendingUp, UserPlus } from 'lucide-react';

const STEPS = [
  {
    num: 'Step 01',
    title: 'Sign Up',
    desc: 'Students register directly, and instructors submit applications for administrator approval.',
    color: '#7FA39C',
    icon: UserPlus,
  },
  {
    num: 'Step 02',
    title: 'Learn or Teach',
    desc: 'Access enrolled courses and materials, or upload PDF/DOCX content and generate questions.',
    color: '#E8735A',
    icon: BookOpen,
  },
  {
    num: 'Step 03',
    title: 'Practice and Assess',
    desc: 'Complete timed quizzes with immutable snapshots and receive structured grading.',
    color: '#B89AA3',
    icon: CheckCircle2,
  },
  {
    num: 'Step 04',
    title: 'Track Progress',
    desc: 'Monitor course completion, quiz history, and performance trends over time.',
    color: '#E8735A',
    icon: TrendingUp,
  },
];

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="hp-section" style={{ backgroundColor: 'var(--ivory)' }}>
      <div className="hp-container space-y-14">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <h2 className="text-3xl sm:text-4xl">How the Platform Works</h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--text-muted)' }}>
            Four clear steps from account creation to tracked academic progress.
          </p>
        </div>

        {/* Desktop Horizontal 4-Step Timeline */}
        <div className="hidden md:grid grid-cols-4 gap-6 relative">
          {/* Thick horizontal arrow line */}
          <div
            aria-hidden="true"
            className="absolute top-[74px] left-[4%] right-[4%] h-3 rounded-full"
            style={{ backgroundColor: 'var(--ivory-deep)', border: '1px solid var(--border)' }}
          />

          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="relative flex flex-col items-center text-center">
                {/* Ring Icon */}
                <div
                  className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full shadow-sm"
                  style={{
                    border: `8px solid ${s.color}`,
                    backgroundColor: 'var(--white)',
                  }}
                >
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: s.color }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                {/* Step label on arrow line */}
                <span
                  className="relative z-10 -mt-1 rounded-full px-3 py-0.5 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: s.color }}
                >
                  {s.num}
                </span>

                {/* Thin vertical connector with dots */}
                <div className="flex flex-col items-center my-2" aria-hidden="true">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--border)' }} />
                  <span className="h-6 w-px" style={{ backgroundColor: 'var(--border)' }} />
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--border)' }} />
                </div>

                <h3 className="text-[22px] font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {s.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Mobile Vertical Timeline */}
        <div className="md:hidden space-y-6">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="flex items-start gap-4">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full"
                  style={{ border: `5px solid ${s.color}`, backgroundColor: 'var(--white)' }}
                >
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: s.color }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-semibold" style={{ color: s.color }}>
                    {s.num}
                  </span>
                  <h3 className="text-lg font-semibold">{s.title}</h3>
                  <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    {s.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
