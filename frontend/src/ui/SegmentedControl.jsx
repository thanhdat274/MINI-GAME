import React, { useId } from 'react'
import './ui.css'

export default function SegmentedControl({
  label,
  value,
  options = [],
  onChange,
  disabled = false,
  size = 'md',
  fullWidth = false,
  ariaLabel,
  className = '',
}) {
  const autoId = useId()
  const normalized = options.map((opt) =>
    Array.isArray(opt) ? opt : [opt, String(opt), null, false]
  )

  const handleKeyDown = (e, idx) => {
    if (disabled) return
    const step =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? -1
          : 0
    if (!step) return
    e.preventDefault()
    const len = normalized.length
    for (let i = 1; i <= len; i++) {
      const next = (idx + i * step + len) % len
      if (!normalized[next][3]) {
        onChange?.(normalized[next][0])
        const group = e.currentTarget.parentElement
        group?.querySelectorAll('[role="radio"]')?.[next]?.focus()
        break
      }
    }
  }

  return (
    <div
      className={
        'seg-wrap' +
        (fullWidth ? ' is-full' : '') +
        (className ? ' ' + className : '')
      }
    >
      {label && (
        <span className="seg-label" id={`${autoId}-label`}>
          {label}
        </span>
      )}
      <div
        className={`seg-ctrl seg-${size}`}
        role="radiogroup"
        aria-label={ariaLabel || label}
        aria-labelledby={label && !ariaLabel ? `${autoId}-label` : undefined}
      >
        {normalized.map(([v, text, note, isDisabled], idx) => {
          const active = v === value
          const btnDisabled = disabled || Boolean(isDisabled)
          return (
            <button
              key={String(v)}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              disabled={btnDisabled}
              className="seg-item"
              onClick={() => !btnDisabled && onChange?.(v)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              <span>{text}</span>
              {note && <small>{note}</small>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
