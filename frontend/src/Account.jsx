import {quality,setQuality} from './quality'
import {volumeOf,setVolume,motionSetting,setReduced} from './feedback.mjs'
import {canBuzz,buzzOn,setBuzz} from './feel'
import React, { useEffect, useRef, useState } from 'react'
import GameSelect from './ui/GameSelect'

// Hộp Cài đặt: tên đang dùng, đường vào hồ sơ để đổi tên và các thiết lập của thiết bị.
export default function Account({ nick, close }) {
  const dialog = useRef(null)
  const [volume,showVolume]=useState(volumeOf)
  const [gfx,setGfx]=useState(quality)
  useEffect(() => {
    const el = dialog.current
    if (!el) return
    el.showModal()
    if ('closedBy' in HTMLDialogElement.prototype) return
    const outside = e => {
      const r = el.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    let pressedOutside = false
    const onDown = e => { pressedOutside = outside(e) }
    const onUp = e => { if (pressedOutside && outside(e)) close() }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
    }
  }, [close])

  const initial = (nick || '?').trim().charAt(0).toUpperCase() || '?'

  return <dialog id="account" ref={dialog} aria-labelledby="title" closedby="any" onCancel={close} onClose={close}>
    <div className="account-head">
      <div className="account-title-wrap">
        <i className="account-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </i>
        <h2 id="title">Cài đặt</h2>
      </div>
      <button id="close" type="button" aria-label="Đóng" onClick={close}>×</button>
    </div>

    <section className="account-card" aria-label="Tài khoản đang chơi">
      <div className="account-identity">
        <i className="account-avatar" aria-hidden="true">{initial}</i>
        <div className="account-meta">
          <p>Bạn đang chơi với tên</p>
          <b>{nick}</b>
        </div>
      </div>
      <a className="account-profile" href="/ho-so" onClick={close}>
        Trang cá nhân và đổi tên
        <i aria-hidden="true">→</i>
      </a>
    </section>

    <div className="account-section">
      <div className="quality-setting">
        <div className="setting-label">
          <i className="setting-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="3"/>
              <path d="M8 21h8M12 17v4"/>
            </svg>
          </i>
          Đồ họa
        </div>
        <GameSelect
          ariaLabel="Đồ họa"
          value={gfx}
          options={[['auto','Tự động'],['light','Tiết kiệm'],['full','Đầy đủ']]}
          onChange={v=>{setGfx(v);setQuality(v)}}
        />
      </div>
    </div>

    <div className="feedback-settings">
      <label className="volume-row">
        <div className="setting-label">
          <i className="setting-ico" aria-hidden="true">
            {volume === 0 ? (
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5 6 9H2v6h4l5 4V5z"/>
                <path d="m22 9-6 6M16 9l6 6"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5 6 9H2v6h4l5 4V5z"/>
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>
              </svg>
            )}
          </i>
          Âm lượng chung
        </div>
        <span>{volume}%</span>
        <input
          type="range"
          aria-label="Âm lượng chung"
          min="0"
          max="100"
          value={volume}
          style={{'--vol': `${volume}%`}}
          onChange={e=>{setVolume(e.target.valueAsNumber);showVolume(volumeOf())}}
        />
      </label>

      <label className="toggle-row">
        <input type="checkbox" defaultChecked={motionSetting()} onChange={e=>setReduced(e.target.checked)}/>
        Giảm chuyển động
      </label>

      {canBuzz && <label className="toggle-row">
        <input type="checkbox" defaultChecked={buzzOn()} onChange={e=>setBuzz(e.target.checked)}/>
        Rung khi chơi
      </label>}

      <small>Áp dụng cho mọi trò trên thiết bị này. Mở lại trò để cập nhật đầy đủ đồ họa và chuyển động.</small>
    </div>
  </dialog>
}
