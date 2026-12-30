import React, { useEffect, useRef, useState } from 'react'
import './ui.css'

export default function GameSelect({
  label,
  value,
  options = [],
  onChange,
  disabled = false,
  ariaLabel,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const normalized = options.map((opt) =>
    Array.isArray(opt) ? opt : [opt, String(opt), false]
  )
  const current =
    normalized.find(([v]) => v === value)?.[1] ?? String(value ?? '')

  return (
    <div className={'gs-wrap' + (className ? ' ' + className : '')} ref={ref}>
      {label && <span className="gs-label">{label}</span>}
      <button
        type="button"
        className="gs-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel || label}
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
      >
        <span>{current}</span>
        <svg
          className="gs-chevron"
          viewBox="0 0 16 16"
          width="14"
          height="14"
          aria-hidden="true"
        >
          <path
            d="M4 6l4 4 4-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && !disabled && (
        <div className="gs-menu" role="listbox" aria-label={ariaLabel || label}>
          {normalized.map(([v, text, isDisabled]) => (
            <button
              key={String(v)}
              type="button"
              role="option"
              aria-selected={v === value}
              disabled={Boolean(isDisabled)}
              onClick={() => {
                onChange(v)
                setOpen(false)
              }}
            >
              {text}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
