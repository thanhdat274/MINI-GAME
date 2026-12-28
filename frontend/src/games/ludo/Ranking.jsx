import React, { useEffect, useState } from 'react'
import { ludoRequest } from './api'
import { gradeOf, GRADES, WIN_POINTS } from './progress.mjs'
import { Choice } from './Setup'
import Dialog from './Dialog'

export default function Ranking({ initial = 'room' }) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState(initial)
  const [weekly, setWeekly] = useState(true)
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!open) return
    let current = true
    setRows(null)
    setError(false)
    ludoRequest('ranking/' + mode + (weekly ? '-week' : ''))
      .then(data => { if (current) setRows(data) }, () => { if (current) setError(true) })
    return () => { current = false }
  }, [open, mode, weekly])

  const mine = rows?.find(row => row.mine)
  return (
    <Dialog title="Bảng xếp hạng" label="🏆 Xếp hạng" onToggle={setOpen}>
      <Choice label="Loại ván" value={mode} onChange={setMode} options={[['room', 'Với người'], ['bot', 'Với máy']]} />
      <Choice label="Thời gian" value={weekly} onChange={setWeekly} options={[[true, 'Tuần này'], [false, 'Tất cả']]} />
      <p>
        {mode === 'bot'
          ? `Thắng máy Dễ được ${WIN_POINTS.easy} điểm, Vừa ${WIN_POINTS.medium}, Khó ${WIN_POINTS.hard}.`
          : `Mỗi ván thắng được ${WIN_POINTS.room} điểm.`}
        {weekly && ' Bảng tuần bắt đầu lại vào thứ Hai.'}
      </p>
      {error ? <p role="alert">Không tải được bảng xếp hạng. Hãy thử mở lại.</p>
        : !rows ? <p>Đang tải…</p>
        : !rows.length ? <p>Chưa có ván nào hoàn thành ở mục này.</p>
        : (
          <>
            <p>{mine ? `Bạn đang hạng ${mine.position} với ${mine.points} điểm.` : 'Bạn chưa có kết quả ở mục này.'}</p>
            <table>
              <thead><tr><th>Hạng</th><th>Người chơi</th><th>Thắng</th><th>Thua</th><th>Đá</th><th>Điểm</th></tr></thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className={row.mine ? 'mine' : ''}>
                    <td>{row.position}</td>
                    <td><Grade points={row.career} /> {row.name}{!!row.guest && ' (khách)'}</td>
                    <td>{row.wins}</td><td>{row.losses}</td><td>{row.kicks}</td><td>{row.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
    </Dialog>
  )
}

export function Grade({ points }) {
  const { icon, name } = GRADES[gradeOf(points)]
  return <span role="img" aria-label={name} title={name}>{icon}</span>
}
