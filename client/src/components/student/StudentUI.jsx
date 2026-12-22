import { Search } from 'lucide-react';

const TINTS = ['var(--tint-coral)', 'var(--tint-sage)', 'var(--tint-lilac)'];

export const getTintByIndex = (index) => TINTS[index % TINTS.length];

export function StudentPageContainer({ children }) {
  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-4 md:px-8 md:py-7 xl:px-10 xl:pt-8 xl:pb-12 space-y-7">
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-[28px] xl:text-[32px] font-bold leading-tight text-[var(--color-text)]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-[16px] xl:text-[17px] text-[var(--color-text-muted)]">
            {subtitle}
          </p>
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
    <div className="flex flex-wrap items-center gap-4">
      {typeof onSearchChange === 'function' && (
        <div className="relative flex-1 min-w-[240px]">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--color-text-muted)]"
          />
          <input
            type="search"
            aria-label={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-[52px] w-full rounded-[14px] border border-[var(--color-border)] bg-[var(--bg-card)] pl-11 pr-4 text-[16px] text-[var(--color-text)] outline-none focus:border-[#E87963]"
          />
        </div>
      )}
      {children}
    </div>
  );
}

export function StatStrip({ stats = [] }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label || idx}
            className="flex items-center gap-4 rounded-[20px] border border-[var(--color-border)] bg-[var(--bg-card)] px-[26px] py-[22px]"
          >
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px]"
              style={{ backgroundColor: getTintByIndex(idx) }}
            >
              {Icon && (
                <Icon
                  aria-hidden="true"
                  className="h-[26px] w-[26px] text-[#E87963]"
                  strokeWidth={1.8}
                />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[26px] xl:text-[30px] font-bold leading-tight text-[var(--color-text)]">
                {stat.value}
              </p>
              <p className="truncate text-[15px] text-[var(--color-text-muted)]">{stat.label}</p>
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
      className={`inline-flex items-center rounded-full px-[14px] py-[6px] text-[14px] font-medium capitalize ${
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
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progress"
        className="h-[10px] flex-1 overflow-hidden rounded-full bg-[var(--color-border)]"
      >
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${clamped}%`,
            backgroundColor: isComplete ? '#3C8D78' : '#E87963',
          }}
        />
      </div>
      <span className="w-11 text-right text-sm font-semibold text-[var(--color-text)]">
        {clamped}%
      </span>
    </div>
  );
}

export function ScoreRing({ percent = 0, passed = false }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const strokeColor = passed ? '#3C8D78' : '#E87963';

  return (
    <div className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center">
      <svg className="h-[72px] w-[72px] -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth="5"
        />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-sm font-bold text-[var(--color-text)]">{clamped}%</span>
    </div>
  );
}

export function IconRow({
  index = 0,
  icon: Icon,
  leftSlot,
  title,
  titleBadge,
  description,
  chips = [],
  belowMeta,
  badge,
  actionLabel,
  onAction,
  actionDisabled = false,
  rightSlot,
  compact = false,
  className = '',
}) {
  return (
    <div
      className={`icon-row-card flex flex-wrap items-center gap-4 md:gap-6 rounded-[22px] border border-[var(--color-border)] bg-[var(--bg-card)] ${
        compact ? 'p-4 md:px-6 md:py-5' : 'p-5 md:px-7 md:py-6'
      } transition duration-150 hover:-translate-y-0.5 hover:shadow-md ${className}`}
    >
      {leftSlot ? (
        leftSlot
      ) : (
        <div
          className={`flex shrink-0 items-center justify-center rounded-[24px] ${
            compact
              ? 'h-14 w-14 md:h-16 md:w-16'
              : 'h-[60px] w-[60px] md:h-20 md:w-20 xl:h-24 xl:w-24'
          }`}
          style={{ backgroundColor: getTintByIndex(index) }}
        >
          {Icon && (
            <Icon
              aria-hidden="true"
              className={`${
                compact ? 'h-7 w-7' : 'h-7 w-7 md:h-9 md:w-9 xl:h-[42px] xl:w-[42px]'
              } text-[#E87963]`}
              strokeWidth={1.8}
            />
          )}
        </div>
      )}

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3
            className={`${
              compact ? 'text-[18px]' : 'text-[19px] xl:text-[21px]'
            } font-semibold leading-snug text-[var(--color-text)]`}
          >
            {title}
          </h3>
          {titleBadge}
        </div>
        {description && (
          <p className="line-clamp-2 mt-1 mb-3 text-[16px] leading-relaxed text-[var(--color-text-muted)]">
            {description}
          </p>
        )}
        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            {chips.map((chip, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--bg-page)] px-[14px] py-[6px] text-[14px] text-[var(--color-text-muted)]"
              >
                {chip}
              </span>
            ))}
          </div>
        )}
        {belowMeta && <div className="pt-2">{belowMeta}</div>}
      </div>

      <div className="flex w-full items-center justify-end gap-3.5 sm:w-auto">
        {badge}
        {rightSlot}
        {actionLabel && onAction && (
          <button
            type="button"
            disabled={actionDisabled}
            onClick={onAction}
            className="h-[46px] w-full rounded-full border-[1.5px] border-[var(--color-text)] px-[26px] text-[15px] font-semibold text-[var(--color-text)] transition hover:border-[#E87963] hover:bg-[#E87963] hover:text-white disabled:opacity-50 sm:w-auto"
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
    <div className="space-y-5" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-6 rounded-[22px] border border-[var(--color-border)] bg-[var(--bg-card)] px-7 py-6 animate-pulse"
        >
          <div className="h-24 w-24 shrink-0 rounded-[24px] bg-[var(--color-border)]" />
          <div className="flex-1 space-y-3">
            <div className="h-5 w-1/3 rounded bg-[var(--color-border)]" />
            <div className="h-4 w-2/3 rounded bg-[var(--color-border)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[22px] border border-[var(--color-border)] bg-[var(--bg-card)] px-7 py-14 text-center">
      {Icon && (
        <div
          className="mb-4 flex h-16 w-16 items-center justify-center rounded-[18px]"
          style={{ backgroundColor: 'var(--tint-coral)' }}
        >
          <Icon aria-hidden="true" className="h-8 w-8 text-[#E87963]" strokeWidth={1.8} />
        </div>
      )}
      <h3 className="text-lg font-semibold text-[var(--color-text)]">{title}</h3>
      {hint && <p className="mt-1 text-[15px] text-[var(--color-text-muted)]">{hint}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
