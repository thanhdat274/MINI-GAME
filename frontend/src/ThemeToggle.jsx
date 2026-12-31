import { useEffect } from 'react'

const STORAGE_KEY = 'color-scheme'

function getMeta() {
  return document.querySelector('meta[name="color-scheme"]')
}

function getStored() {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

function getSystemScheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyScheme(value) {
  const meta = getMeta()
  if (meta) meta.content = value || 'light dark'
  if (value === 'light' || value === 'dark') {
    document.documentElement.dataset.theme = value
  } else {
    delete document.documentElement.dataset.theme
  }
}

export default function ThemeToggle() {
  useEffect(() => {
    applyScheme(getStored())
    function onStorage(e) {
      if (e.key === STORAGE_KEY || e.key === null) {
        applyScheme(getStored())
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function toggle() {
    const system = getSystemScheme()
    const current = getStored() || system
    const target = current === 'dark' ? 'light' : 'dark'
    if (target === system) {
      try { localStorage.removeItem(STORAGE_KEY) } catch {}
      applyScheme(null)
    } else {
      try { localStorage.setItem(STORAGE_KEY, target) } catch {}
      applyScheme(target)
    }
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggle} title="Đổi giao diện sáng / tối">
      <span className="theme-opt-dark">
        <span aria-hidden="true">🌙</span>
        <span className="sr-only">Chuyển sang chế độ tối</span>
      </span>
      <span className="theme-opt-light">
        <span aria-hidden="true">☀️</span>
        <span className="sr-only">Chuyển sang chế độ sáng</span>
      </span>
    </button>
  )
}
