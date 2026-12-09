import { Link } from 'react-router-dom'

const VARIANT_CLASSES = {
  primary:
    'bg-road-green text-navy-950 font-semibold hover:bg-road-green-dark hover:text-white shadow-xs shadow-road-green/20',
  secondary:
    'bg-white text-navy-950 border border-slate-200/90 hover:bg-slate-50 hover:border-slate-300 shadow-2xs',
  outline:
    'bg-transparent text-slate-700 border border-slate-200 hover:bg-slate-100/80 hover:text-navy-950',
  ghost: 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-navy-950',
  danger:
    'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100',
}

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-xs gap-1.5 rounded-lg',
  md: 'px-4 py-2 text-sm gap-2 rounded-xl',
  lg: 'px-5 py-2.5 text-sm gap-2 rounded-xl',
}

/**
 * Reusable button component supporting standard button actions or router links.
 */
function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  to,
  type = 'button',
  disabled = false,
  className = '',
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-road-green/70 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer'

  const classes = [
    baseClasses,
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      {Icon ? <Icon className="w-4 h-4 shrink-0" aria-hidden="true" /> : null}
      <span>{children}</span>
    </>
  )

  if (to && !disabled) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    )
  }

  return (
    <button type={type} disabled={disabled} className={classes} {...props}>
      {content}
    </button>
  )
}

export default Button
