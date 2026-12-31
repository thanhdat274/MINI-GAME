import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './ui.css'

export default function GameSelect({
  label,
  value,
  options = [],
  onChange,
  disabled = false,
  ariaLabel,
  className = '',
  name,
  id,
}) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [pos, setPos] = useState(null)
  const wrapRef = useRef(null)
  const btnRef = useRef(null)
  const menuRef = useRef(null)
  const optionRefs = useRef([])
  const autoId = useId()
  const baseId = id || autoId
  const listboxId = `${baseId}-listbox`

  const normalized = options.map((opt) =>
    Array.isArray(opt) ? opt : [opt, String(opt), false]
  )
  const selectedIndex = normalized.findIndex(([v]) => v === value)
  const current =
    selectedIndex >= 0 ? normalized[selectedIndex][1] : String(value ?? '')

  const findEnabled = useCallback(
    (start, step) => {
      const len = normalized.length
      if (!len) return -1
      for (let i = 0; i < len; i++) {
        const idx = (start + i * step + len) % len
        if (!normalized[idx][2]) return idx
      }
      return -1
    },
    [normalized]
  )

  const closeMenu = useCallback((returnFocus = false) => {
    setOpen(false)
    setActiveIndex(-1)
    if (returnFocus) {
      requestAnimationFrame(() => btnRef.current?.focus())
    }
  }, [])

  const openMenu = useCallback(
    (initialIndex) => {
      if (disabled || !normalized.length) return
      const fallback =
        selectedIndex >= 0 && !normalized[selectedIndex][2]
          ? selectedIndex
          : findEnabled(0, 1)
      const next =
        typeof initialIndex === 'number' && initialIndex >= 0
          ? initialIndex
          : fallback
      setActiveIndex(next)
      setOpen(true)
    },
    [disabled, findEnabled, normalized, selectedIndex]
  )

  const updatePosition = useCallback(() => {
    const btn = btnRef.current
    if (!btn) return
    const rect = btn.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const margin = 8
    const gap = 6
    const maxH = 240
    const spaceBelow = vh - rect.bottom - margin - gap
    const spaceAbove = rect.top - margin - gap
    const flipped = spaceBelow < 160 && spaceAbove > spaceBelow
    const available = flipped ? spaceAbove : spaceBelow
    const heightLimit = Math.max(96, Math.min(maxH, available))
    const width = Math.min(vw - margin * 2, Math.max(rect.width, 140))
    const left = Math.max(margin, Math.min(rect.left, vw - width - margin))

    setPos({
      flipped,
      left,
      width,
      maxHeight: heightLimit,
      top: flipped ? undefined : rect.bottom + gap,
      bottom: flipped ? vh - rect.top + gap : undefined,
    })
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    const onResize = () => updatePosition()
    const onScroll = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) return
      updatePosition()
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (
        wrapRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return
      }
      closeMenu(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeMenu(true)
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, closeMenu])

  useEffect(() => {
    if (!open || activeIndex < 0) return
    const el = optionRefs.current[activeIndex]
    if (el) {
      el.focus({ preventScroll: true })
      el.scrollIntoView?.({ block: 'nearest' })
    }
  }, [open, activeIndex])

  const selectIndex = (idx) => {
    const item = normalized[idx]
    if (!item || item[2]) return
    onChange?.(item[0])
    closeMenu(true)
  }

  const onTriggerKeyDown = (e) => {
    if (disabled) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) {
        openMenu(
          selectedIndex >= 0
            ? selectedIndex
            : findEnabled(0, 1)
        )
      } else {
        setActiveIndex((i) => findEnabled(i + 1, 1))
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) {
        openMenu(
          selectedIndex >= 0
            ? selectedIndex
            : findEnabled(normalized.length - 1, -1)
        )
      } else {
        setActiveIndex((i) => findEnabled(i - 1, -1))
      }
    } else if (e.key === 'Home') {
      e.preventDefault()
      openMenu(findEnabled(0, 1))
    } else if (e.key === 'End') {
      e.preventDefault()
      openMenu(findEnabled(normalized.length - 1, -1))
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (open) closeMenu(true)
      else openMenu()
    }
  }

  const onMenuKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => findEnabled((i < 0 ? 0 : i + 1), 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) =>
        findEnabled((i < 0 ? normalized.length - 1 : i - 1), -1)
      )
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActiveIndex(findEnabled(0, 1))
    } else if (e.key === 'End') {
      e.preventDefault()
      setActiveIndex(findEnabled(normalized.length - 1, -1))
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (activeIndex >= 0) selectIndex(activeIndex)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      closeMenu(true)
    } else if (e.key === 'Tab') {
      closeMenu(false)
    }
  }

  // Render inside open <dialog> top-layer when present so the menu never sits behind modal dialogs.
  const portalTarget =
    typeof document !== 'undefined'
      ? wrapRef.current?.closest('dialog[open]') || document.body
      : null

  return (
    <div className={'gs-wrap' + (className ? ' ' + className : '')} ref={wrapRef}>
      {name && <input type="hidden" name={name} value={value ?? ''} />}
      {label && (
        <span className="gs-label" id={`${baseId}-label`}>
          {label}
        </span>
      )}
      <button
        ref={btnRef}
        id={id}
        type="button"
        className="gs-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel || label}
        aria-labelledby={label && !ariaLabel ? `${baseId}-label` : undefined}
        disabled={disabled}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={onTriggerKeyDown}
      >
        <span className="gs-value">{current}</span>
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
      {open &&
        !disabled &&
        portalTarget &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            className={'gs-menu' + (pos?.flipped ? ' is-flipped' : '')}
            role="listbox"
            aria-label={ariaLabel || label}
            onKeyDown={onMenuKeyDown}
            style={
              pos
                ? {
                    position: 'fixed',
                    left: `${pos.left}px`,
                    width: `${pos.width}px`,
                    top: pos.top !== undefined ? `${pos.top}px` : undefined,
                    bottom: pos.bottom !== undefined ? `${pos.bottom}px` : undefined,
                    maxHeight: `${pos.maxHeight}px`,
                  }
                : { position: 'fixed', visibility: 'hidden' }
            }
          >
            {normalized.map(([v, text, isDisabled], idx) => (
              <button
                key={String(v)}
                ref={(el) => {
                  optionRefs.current[idx] = el
                }}
                type="button"
                role="option"
                tabIndex={idx === activeIndex ? 0 : -1}
                aria-selected={v === value}
                disabled={Boolean(isDisabled)}
                onMouseEnter={() => !isDisabled && setActiveIndex(idx)}
                onClick={() => selectIndex(idx)}
              >
                {text}
              </button>
            ))}
          </div>,
          portalTarget
        )}
    </div>
  )
}
