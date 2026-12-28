import React, { useEffect, useState } from 'react'
import { errorText, ludoRequest } from './api'
import { gradeOf, GRADES, HATS, streakStars } from './progress.mjs'
import Dialog from './Dialog'

export default function Profile() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = () => ludoRequest('profile', {}).then(next => { setData(next); setError('') }, err => setError(errorText(err)))
  useEffect(() => { load() }, [])

  async function wear(hat) {
    setBusy(true)
    try { setData(await ludoRequest('hat', { hat })); setError('') }
    catch (err) { setError(errorText(err)) }
    finally { setBusy(false) }
  }

  const grade = data ? gradeOf(data.points) : 0
  const next = GRADES[grade + 1]
  const label = data
    ? `${GRADES[grade].icon} ${GRADES[grade].name} · ${data.missions.filter(m => m.done).length}/3 nhiệm vụ · ⭐ ${data.stars}`
    : '🐴 Hồ sơ'
  return (
    <Dialog title="Hồ sơ cá ngựa" label={label} onToggle={open => { if (open) load() }}>
      {error && <p role="alert">{error}</p>}
      {!data ? !error && <p>Đang tải…</p> : (
        <>
          <p><strong>{GRADES[grade].icon} {GRADES[grade].name} · {data.points} điểm</strong></p>
          {next && <progress max={next.from - GRADES[grade].from} value={data.points - GRADES[grade].from} aria-label="Tiến độ lên cấp" />}
          <p>{next ? `Còn ${next.from - data.points} điểm để lên ${next.icon} ${next.name}.` : 'Bạn đã đạt cấp cao nhất.'}</p>

          <h3>Chuỗi ngày chơi · 🔥 {data.streak}</h3>
          <ol className="ludo-streak">
            {Array.from({ length: 7 }, (_, n) => {
              const done = n < (data.streak ? (data.streak - 1) % 7 + 1 : 0)
              const stars = streakStars(n + 1)
              return (
                <li key={n} className={done ? 'done' : ''} aria-label={`Ngày ${n + 1}${done ? ', đã chơi' : ''}`}>
                  {n + 1}{stars > 0 && <small>⭐ {stars}</small>}
                </li>
              )
            })}
          </ol>
          <p>{data.playedToday ? 'Hôm nay bạn đã chơi. Mai quay lại để nối chuỗi.' : 'Chơi xong một ván online hôm nay để tính chuỗi.'}</p>

          <h3>Nhiệm vụ hôm nay</h3>
          <ul className="ludo-missions">
            {data.missions.map(m => (
              <li key={m.key} className={m.done ? 'done' : ''}>
                <span>{m.label}</span><b>{m.done ? '⭐ Xong' : `${m.value}/${m.goal}`}</b>
                <progress max={m.goal} value={m.value} aria-label={m.label} />
              </li>
            ))}
          </ul>
          <p>Mỗi nhiệm vụ được 1 ⭐ và đổi lúc 0 giờ. Chỉ tính ván trong phòng online.</p>

          <h3>Phụ kiện cho ngựa · ⭐ {data.stars}</h3>
          <div className="ludo-hats">
            {HATS.map(hat => {
              const locked = data.stars < hat.stars
              const worn = data.hat === hat.key
              return (
                <button key={hat.key} type="button" className={worn ? 'active' : ''} aria-pressed={worn} disabled={busy || locked} onClick={() => wear(hat.key)}>
                  <b>{hat.icon || '🐴'}</b>{hat.name}
                  <small>{locked ? `🔒 ⭐ ${hat.stars}` : worn ? 'Đang dùng' : 'Chọn'}</small>
                </button>
              )
            })}
          </div>
          <p>Sao không bị trừ khi mở khóa. Phụ kiện hiện từ ván online kế tiếp.</p>
        </>
      )}
    </Dialog>
  )
}
