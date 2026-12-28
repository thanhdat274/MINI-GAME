import React, { useRef, useState } from 'react'
import { chessRequest } from './api'
import { BOARDS, PIECES, STAR_RULES, lookStyle } from './looks.mjs'
import Piece from './pieces'
import { N, K } from './rules.mjs'

export default function Looks({ profile, onChange }) {
  const ref = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function wear(change) {
    setBusy(true)
    try {
      onChange(await chessRequest('look', { board: profile.board, pieces: profile.pieces, ...change }))
      setError('')
    } catch (err) { setError(err.status ? err.message : 'Không kết nối được máy chủ. Hãy thử lại.') }
    finally { setBusy(false) }
  }
  const group = (field, list) => <div className="chess-looks">{Object.entries(list).map(([id, { name, stars }]) => {
    const locked = profile.stars < stars, worn = profile[field] === id
    return <button type="button" key={id} aria-pressed={worn} disabled={busy || locked} onClick={() => wear({ [field]: id })}
      style={lookStyle({ ...profile, [field]: id })}>
      <span><i><Piece piece={N}/></i><i><Piece piece={-K}/></i></span>{name}
      <small>{locked ? `🔒 ⭐ ${stars}` : worn ? 'Đang dùng' : 'Chọn'}</small>
    </button>
  })}</div>
  return <>
    <button type="button" onClick={() => ref.current.showModal()}>Bộ quân và màu bàn</button>
    <dialog className="chess-ranks" aria-label="Bộ quân và màu bàn" ref={ref}>
      <button type="button" className="chess-close" aria-label="Đóng" onClick={() => ref.current.close()}>×</button>
      <h2>Bộ quân và màu bàn</h2>
      {!profile ? <p>Không tải được hồ sơ. Hãy tải lại trang.</p> : <>
        <p>Bạn có <b>⭐ {profile.stars}</b>. {STAR_RULES}</p>
        {error && <p className="chess-alert" role="alert">{error}</p>}
        <h3>Màu bàn</h3>{group('board', BOARDS)}
        <h3>Bộ quân</h3>{group('pieces', PIECES)}
      </>}
    </dialog>
  </>
}
