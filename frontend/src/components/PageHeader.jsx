/**
 * Reusable page header with optional eyebrow label and right-aligned actions.
 */
function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-slate-200/90">
      <div className="space-y-2">
        {eyebrow ? (
          <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-road-green-ink">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="text-2xl sm:text-3xl font-bold text-navy-950 tracking-tight">
          {title}
        </h1>
        {description ? (
          <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      ) : null}
    </header>
  )
}

export default PageHeader
