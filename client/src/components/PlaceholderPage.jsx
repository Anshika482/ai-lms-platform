export default function PlaceholderPage({ title, description }) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-[var(--color-text)]">{title}</h2>
      <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
        {description || 'This section will be implemented in the next stage.'}
      </p>
    </div>
  );
}
