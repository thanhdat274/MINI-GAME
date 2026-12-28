import React from 'react'
import { DAILY_REBUS } from './rules.mjs'
import { Answer, Board, Confetti, Picture, upper } from './Play'
import './rebus.css'

// Bộ câu đố mỗi ngày. Máy chủ giữ đáp án và chấm, ở đây chỉ hiện câu đang làm.
export default function DailyRebus({ run, act, busy }) {
  const { at, tries, log, last } = run, total = DAILY_REBUS.points.length
  return <div className="rebus rebus-daily">
    <ol className="rebus-dots" aria-label={`Đã làm ${log.length}/${DAILY_REBUS.total} câu`}>{Array.from({ length: DAILY_REBUS.total }, (_, i) =>
      <li key={i} className={i < log.length ? log[i] ? 'right' : 'wrong' : i === at ? 'now' : ''}>{i < log.length ? log[i] ? '+' + log[i] : '✗' : i + 1}</li>)}</ol>
    {run.over ? <>{run.score > 0 && <Confetti many={log.every(Boolean)}/>}
      <ol className="rebus-review">{run.review.map((p, i) => <li key={i}><Picture scene={p.scene} icons={p.icons} words={p.words}/><Answer text={p.answer}/><p>{p.hint}.</p></li>)}</ol></>
      : <>
        {last && !tries && <p className={'rebus-last' + (last.points ? ' right' : '')} role="status">{last.points > 0 && <Confetti key={at}/>}{last.points ? `✓ +${last.points} điểm: ` : '✗ Đáp án là: '}<b>{upper(last.answer)}</b></p>}
        <Picture key={at} {...run.picture}/>
        <p className="rebus-clue" role="status">{run.hint ? '💡 ' + run.hint + '.' : `Câu ${at + 1}: đáp án gồm ${run.board.sizes.length} tiếng.`}</p>
        <Board id={at} board={run.board} misses={tries} disabled={busy} onAnswer={value => act({ value, at })}/>
        <div className="rebus-helps"><button disabled={busy} onClick={() => act({ skip: true, at })}>⏭ Bỏ qua câu này</button></div>
        <p className="rebus-note">Còn {total - tries} lượt đoán. Đúng bây giờ được {DAILY_REBUS.points[tries]} điểm.{!tries && ' Sai một lần thì hiện gợi ý.'}</p>
      </>}
  </div>
}
