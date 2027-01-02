import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SONGS,
  generateChart,
  judgeDelta,
  findHitNote,
  sweepMissedNotes,
  scoreForHit,
  calcAccuracy,
  calcRank,
  createInitialStats,
  applyJudgement,
} from './rules.mjs'

test('generateChart tạo danh sách nốt tăng dần theo thời gian cho cả 3 bài', () => {
  for (const song of SONGS) {
    const chart = generateChart(song.id)
    assert.ok(chart.length >= 20, `Bài ${song.id} phải có ít nhất 20 nốt`)
    for (let i = 1; i < chart.length; i++) {
      assert.ok(chart[i].time >= chart[i - 1].time)
      assert.ok([0, 1, 2].includes(chart[i].lane))
    }
  }
})

test('judgeDelta phân loại Chuẩn / Tốt / Hụt chính xác', () => {
  assert.equal(judgeDelta(0), 'perfect')
  assert.equal(judgeDelta(75), 'perfect')
  assert.equal(judgeDelta(76), 'good')
  assert.equal(judgeDelta(150), 'good')
  assert.equal(judgeDelta(180), 'miss')
  assert.equal(judgeDelta(300), null)
})

test('findHitNote tìm đúng nốt gần nhất trên làn tương ứng', () => {
  const notes = [
    { id: 1, time: 2000, lane: 0, judged: null },
    { id: 2, time: 2050, lane: 1, judged: null },
    { id: 3, time: 2500, lane: 0, judged: null },
  ]
  const hit = findHitNote(notes, 0, 2030)
  assert.ok(hit)
  assert.equal(hit.note.id, 1)
  assert.equal(hit.judgement, 'perfect')

  const none = findHitNote(notes, 2, 2030)
  assert.equal(none, null)
})

test('sweepMissedNotes đánh dấu các nốt đã trôi qua quá cửa sổ good', () => {
  const notes = [
    { id: 1, time: 1000, lane: 0, judged: null },
    { id: 2, time: 1500, lane: 1, judged: null },
  ]
  const missed = sweepMissedNotes(notes, 1200)
  assert.equal(missed, 1)
  assert.equal(notes[0].judged, 'miss')
  assert.equal(notes[1].judged, null)
})

test('applyJudgement và calcAccuracy tính điểm, combo và % chuẩn', () => {
  let stats = createInitialStats()
  stats = applyJudgement(stats, 'perfect')
  stats = applyJudgement(stats, 'good')
  assert.equal(stats.combo, 2)
  assert.equal(stats.maxCombo, 2)
  assert.equal(stats.score, scoreForHit('perfect', 1) + scoreForHit('good', 2))

  stats = applyJudgement(stats, 'miss')
  assert.equal(stats.combo, 0)
  assert.equal(stats.maxCombo, 2)
  assert.equal(calcAccuracy(1, 1, 1), 53)
  assert.equal(calcRank(96).grade, 'S')
  assert.equal(calcRank(40).grade, 'D')
})
