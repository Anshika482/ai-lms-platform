import { Search } from 'lucide-react';

const TINTS = ['var(--tint-coral)', 'var(--tint-sage)', 'var(--tint-lilac)'];

export const getTintByIndex = (index) => TINTS[index % TINTS.length];

export function StudentPageContainer({ children }) {
  return <div className="mx-auto max-w-[1100px] p-6 space-y-6">{children}</div>;
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-[24px] font-semibold leading-tight text-[var(--color-text)]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-[15px] text-[var(--color-text-muted)]">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Toolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  children,
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {typeof onSearchChange === 'function' && (
        <div className="relative flex-1 min-w-[220px]">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
          />
          <input
            type="search"
            aria-label={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-[12px] border border-[var(--color-border)] bg-[var(--bg-card)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--color-text)] outline-none focus:border-[#E87963]"
          />
        </div>
      )}
      {children}
    </div>
  );
}

export function StatStrip({ stats = [] }) {
  return (
    <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-3">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label || idx}
            className="flex items-center gap-3.5 rounded-[16px] border border-[var(--color-border)] bg-[var(--bg-card)] px-4 py-3.5"
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]"
              style={{ backgroundColor: getTintByIndex(idx) }}
            >
              {Icon && (
                <Icon
                  aria-hidden="true"
                  className="h-5 w-5 text-[#E87963]"
                  strokeWidth={1.8}
                />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[20px] font-bold leading-tight text-[var(--color-text)]">
                {stat.value}
              </p>
              <p className="truncate text-xs text-[var(--color-text-muted)]">{stat.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const BADGE_CLASSES = {
  default: 'bg-[var(--tint-coral)] text-[#E87963]',
  success: 'bg-[var(--tint-sage)] text-[#3C8D78]',
  warning: 'bg-[var(--tint-coral)] text-[#D9A441]',
  danger: 'bg-[var(--tint-coral)] text-[#C94A32]',
};

export function Badge({ children, variant = 'default' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium capitalize ${
        BADGE_CLASSES[variant] || BADGE_CLASSES.default
      }`}
    >
      {children}
    </span>
  );
}

export function ProgressBar({ value = 0 }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const isComplete = clamped >= 100;
  return (
    <div className="flex items-center gap-2.5">
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progress"
        className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--color-border)]"
      >
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${clamped}%`,
            backgroundColor: isComplete ? '#3C8D78' : '#E87963',
          }}
        />
      </div>
      <span className="w-10 text-right text-xs font-semibold text-[var(--color-text)]">
        {clamped}%
      </span>
    </div>
  );
}

export function ScoreRing({ percent = 0, passed = false }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = 23;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const strokeColor = passed ? '#3C8D78' : '#E87963';

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth="4"
        />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-xs font-bold text-[var(--color-text)]">{clamped}%</span>
    </div>
  );
}

export function IconRow({
  index = 0,
  icon: Icon,
  leftSlot,
  title,
  description,
  chips = [],
  belowMeta,
  badge,
  actionLabel,
  onAction,
  actionDisabled = false,
  rightSlot,
}) {
  return (
    <div className="icon-row-card flex flex-wrap items-center gap-4 rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-4 transition duration-150 hover:-translate-y-0.5 hover:shadow-md">
      {leftSlot ? (
        leftSlot
      ) : (
        <div
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] sm:h-[72px] sm:w-[72px]"
          style={{ backgroundColor: getTintByIndex(index) }}
        >
          {Icon && (
            <Icon
              aria-hidden="true"
              className="h-7 w-7 text-[#E87963] sm:h-8 sm:w-8"
              strokeWidth={1.8}
            />
          )}
        </div>
      )}

      <div className="min-w-0 flex-1 space-y-1.5">
        <h3 className="text-[17px] font-semibold leading-snug text-[var(--color-text)]">
          {title}
        </h3>
        {description && (
          <p className="line-clamp-2 text-sm text-[var(--color-text-muted)]">{description}</p>
        )}
        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {chips.map((chip, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 rounded-[8px] bg-[var(--bg-page)] px-2.5 py-1 text-[12px] text-[var(--color-text-muted)]"
              >
                {chip}
              </span>
            ))}
          </div>
        )}
        {belowMeta && <div className="pt-1">{belowMeta}</div>}
      </div>

      <div className="flex w-full items-center justify-end gap-3 sm:w-auto">
        {badge}
        {rightSlot}
        {actionLabel && onAction && (
          <button
            type="button"
            disabled={actionDisabled}
            onClick={onAction}
            className="w-full rounded-full border-[1.5px] border-[var(--color-text)] px-4 py-2 text-[13px] font-semibold text-[var(--color-text)] transition hover:border-[#E87963] hover:bg-[#E87963] hover:text-white disabled:opacity-50 sm:w-auto"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function SkeletonRows({ count = 3 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] p-4 animate-pulse"
        >
          <div className="h-[72px] w-[72px] shrink-0 rounded-[20px] bg-[var(--color-border)]" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 rounded bg-[var(--color-border)]" />
            <div className="h-3 w-2/3 rounded bg-[var(--color-border)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[18px] border border-[var(--color-border)] bg-[var(--bg-card)] px-6 py-12 text-center">
      {Icon && (
        <div
          className="mb-3 flex h-12 w-12 items-center justify-center rounded-[14px]"
          style={{ backgroundColor: 'var(--tint-coral)' }}
        >
          <Icon aria-hidden="true" className="h-6 w-6 text-[#E87963]" strokeWidth={1.8} />
        </div>
      )}
      <h3 className="text-base font-semibold text-[var(--color-text)]">{title}</h3>
      {hint && <p className="mt-1 text-sm text-[var(--color-text-muted)]">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
