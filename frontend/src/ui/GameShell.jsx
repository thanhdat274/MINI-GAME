import React, { useEffect } from 'react'
import SoundButton from '../SoundButton'
import './ui.css'

export default function GameShell({
  hud,
  actions,
  footer,
  touchControls,
  paused = false,
  onPause,
  onRestart,
  sound,
  className = '',
  children,
}) {
  useEffect(() => {
    if (!onPause) return
    const onModal = (e) => {
      if (e.detail?.open && !paused) onPause(true)
    }
    window.addEventListener('choivui:modal', onModal)
    return () => window.removeEventListener('choivui:modal', onModal)
  }, [onPause, paused])

  const hasTopBar = Boolean(hud || actions || onPause || onRestart || sound)

  return (
    <main className={'gshell' + (className ? ' ' + className : '')}>
      {hasTopBar && (
        <div className="gshell-bar game-hud">
          <div className="gshell-hud">{hud}</div>
          <div className="gshell-actions">
            {actions}
            {onPause && (
              <button
                type="button"
                className="btn-icon btn-secondary"
                aria-pressed={paused}
                aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
                title={paused ? 'Tiếp tục (P)' : 'Tạm dừng (P)'}
                onClick={() => onPause(!paused)}
              >
                {paused ? '▶' : '⏸'}
              </button>
            )}
            {onRestart && (
              <button
                type="button"
                className="btn-icon btn-secondary"
                aria-label="Chơi lại"
                title="Chơi lại (R)"
                onClick={onRestart}
              >
                ↻
              </button>
            )}
            {sound && <SoundButton sound={sound} />}
          </div>
        </div>
      )}
      <div className="gshell-stage">{children}</div>
      {touchControls && <div className="gshell-touch">{touchControls}</div>}
      {footer && <div className="gshell-foot">{footer}</div>}
    </main>
  )
}
