import type { ButtonHTMLAttributes } from 'react'
import { Icon, type IconName } from './icons'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'ghost'
  size?: 'md' | 'sm'
  icon?: IconName
  /** Icon-only button; `label` becomes the accessible name and tooltip. */
  iconOnly?: boolean
  label?: string
}

export function Button({
  variant = 'default',
  size = 'md',
  icon,
  iconOnly,
  label,
  className,
  children,
  ...rest
}: ButtonProps): React.JSX.Element {
  const classes = [
    'btn',
    variant !== 'default' ? `btn-${variant}` : '',
    size === 'sm' ? 'btn-sm' : '',
    iconOnly ? 'btn-icon' : '',
    className ?? ''
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <button
      type="button"
      className={classes}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      {...rest}
    >
      {icon ? <Icon name={icon} size={size === 'sm' ? 14 : 15} /> : null}
      {iconOnly ? null : (children ?? label)}
    </button>
  )
}

interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}

export function Switch({ checked, onChange, label }: SwitchProps): React.JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      className="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    />
  )
}

interface Option<T> {
  label: string
  value: T
}

interface SelectProps<T extends string | number> {
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  label: string
}

export function Select<T extends string | number>({
  value,
  options,
  onChange,
  label
}: SelectProps<T>): React.JSX.Element {
  return (
    <select
      className="select"
      aria-label={label}
      value={String(value)}
      onChange={(e) => {
        const match = options.find((o) => String(o.value) === e.target.value)
        if (match) onChange(match.value)
      }}
    >
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label
}: SelectProps<T>): React.JSX.Element {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

interface RangeProps {
  value: number
  min: number
  max: number
  step?: number
  suffix: string
  label: string
  onChange: (value: number) => void
  onCommit?: (value: number) => void
}

export function RangeField({
  value,
  min,
  max,
  step = 1,
  suffix,
  label,
  onChange,
  onCommit
}: RangeProps): React.JSX.Element {
  return (
    <div className="range-field">
      <input
        className="range"
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={(e) => onCommit?.(Number((e.target as HTMLInputElement).value))}
        onKeyUp={(e) => onCommit?.(Number((e.target as HTMLInputElement).value))}
      />
      <span className="range-value">
        {value}
        {suffix}
      </span>
    </div>
  )
}

export function SearchField({
  value,
  onChange,
  placeholder
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
}): React.JSX.Element {
  return (
    <label className="search">
      <Icon name="search" size={14} />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
