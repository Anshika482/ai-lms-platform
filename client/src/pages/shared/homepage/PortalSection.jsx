import { Link } from 'react-router-dom';
import { GraduationCap, Lock, ShieldCheck, UserCheck } from 'lucide-react';

export default function PortalSection() {
  const portals = [
    {
      title: 'Student',
      desc: 'Access enrolled courses, study materials, attempt quizzes and track your progress.',
      bg: '#7FA39C',
      icon: GraduationCap,
      to: '/login?role=student',
      cta: 'Student Login',
      restricted: false,
    },
    {
      title: 'Instructor',
      desc: 'Create courses, upload PDF/DOCX materials, generate AI questions and review attempts.',
      bg: '#E8735A',
      icon: UserCheck,
      to: '/login?role=instructor',
      cta: 'Instructor Login',
      restricted: false,
    },
    {
      title: 'Admin',
      desc: 'Review instructor applications, manage user access and oversee platform governance.',
      bg: '#2B2B2B',
      icon: ShieldCheck,
      to: '/login?role=admin',
      cta: 'Restricted access',
      restricted: true,
    },
  ];

  return (
    <section
      id="portals"
      className="hp-section"
      style={{
        background: 'linear-gradient(180deg, var(--ivory) 0%, var(--peach) 100%)',
      }}
    >
      <div className="hp-container space-y-12">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <h2 className="text-3xl sm:text-4xl">Choose Your Portal</h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--text-muted)' }}>
            Please select your role to continue
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {portals.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.title}
                className="hp-card p-8 flex flex-col items-center text-center justify-between space-y-6 hover:border-[#E8735A]"
              >
                <div className="flex flex-col items-center space-y-4">
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: p.bg }}
                  >
                    <Icon className="h-7 w-7" />
                  </div>
                  <h3 className="text-[22px] font-semibold">{p.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {p.desc}
                  </p>
                </div>

                {p.restricted ? (
                  <Link
                    to={p.to}
                    className="hp-pill-btn inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold"
                    style={{
                      border: '1.5px solid var(--charcoal)',
                      color: 'var(--charcoal)',
                    }}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>{p.cta}</span>
                  </Link>
                ) : (
                  <Link
                    to={p.to}
                    className="hp-pill-btn inline-flex items-center justify-center px-6 py-2.5 text-sm font-semibold text-white"
                    style={{ backgroundColor: 'var(--coral)' }}
                  >
                    {p.cta}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
