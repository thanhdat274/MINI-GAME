import test from 'node:test'
import assert from 'node:assert/strict'
import { QUESTIONS, TOPICS } from './questions.mjs'
import {
  LADDER_PRIZES,
  TOTAL_QUESTIONS,
  botAnswers,
  freshQuiz,
  nextQuestion,
  selectAnswer,
  survivorsCount,
  timeoutQuestion,
  useLifeline,
} from './rules.mjs'

function makeRng(seed = 42) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

test('ngân hàng câu hỏi hợp lệ, đủ 300 câu và không trùng ID', () => {
  assert.equal(QUESTIONS.length, 300)
  assert.equal(new Set(QUESTIONS.map(q => q.q.toLowerCase())).size, 300, 'Có câu hỏi trùng')
  const validTopics = new Set(TOPICS.filter(t => t.id !== 'all').map(t => t.id))
  const seenIds = new Set()
  const byTopic = {}

  for (const item of QUESTIONS) {
    assert.equal(typeof item.id, 'string')
    assert.ok(item.id.length > 0)
    assert.ok(!seenIds.has(item.id), `Trùng ID câu hỏi: ${item.id}`)
    seenIds.add(item.id)

    assert.ok(validTopics.has(item.topic), `Chủ đề không hợp lệ: ${item.topic} (${item.id})`)
    assert.ok([1, 2, 3].includes(item.level), `Mức độ không hợp lệ: ${item.level} (${item.id})`)

    assert.equal(typeof item.q, 'string')
    assert.ok(item.q.trim().length > 5, `Câu hỏi trống: ${item.id}`)

    assert.ok(Array.isArray(item.options), `options không phải mảng: ${item.id}`)
    assert.equal(item.options.length, 4, `Phải có đúng 4 đáp án: ${item.id}`)
    const cleanOpts = item.options.map(o => String(o).trim())
    assert.ok(cleanOpts.every(o => o.length > 0), `Có đáp án rỗng ở ${item.id}`)
    assert.equal(new Set(cleanOpts).size, 4, `Có đáp án trùng nhau ở ${item.id}`)

    assert.ok(Number.isInteger(item.answer) && item.answer >= 0 && item.answer <= 3, `Chỉ số đáp án sai ở ${item.id}`)
    assert.equal(typeof item.explain, 'string')
    assert.ok(item.explain.trim().length > 5, `Giải thích trống ở ${item.id}`)

    // Câu dài quá sẽ làm tràn màn hình điện thoại nhỏ.
    assert.ok(item.q.length <= 160 && item.explain.length <= 145 && cleanOpts.every(o => o.length <= 34), `Câu quá dài: ${item.id}`)

    byTopic[item.topic] = (byTopic[item.topic] || 0) + 1
  }

  for (const topicId of validTopics) {
    assert.equal(byTopic[topicId], 60)
    for (const level of [1, 2, 3]) assert.equal(QUESTIONS.filter(q => q.topic === topicId && q.level === level).length, 20, `${topicId} mức ${level}`)
  }
})

test('Leo mốc: bộ 15 câu tăng dần độ khó và lọc chủ đề chính xác', () => {
  const rng = makeRng(7)
  const state = freshQuiz({ mode: 'ladder', topic: 'khoahoc', rng })
  assert.equal(state.questions.length, TOTAL_QUESTIONS)
  assert.ok(state.questions.every(q => q.topic === 'khoahoc'))
  assert.ok(state.questions.slice(0, 5).every(q => q.level === 1))
  assert.ok(state.questions.slice(5, 10).every(q => q.level === 2))
  assert.ok(state.questions.slice(10, 15).every(q => q.level === 3))
})

test('Leo mốc: các quyền trợ giúp 50:50, Hỏi khán giả và Đổi câu hỏi', () => {
  const rng = makeRng(11)
  let s = freshQuiz({ mode: 'ladder', topic: 'all', rng })
  const q0 = s.questions[0]

  // 50:50 ẩn đúng 2 phương án sai, không bao giờ ẩn đáp án đúng
  s = useLifeline(s, '50:50', rng)
  assert.equal(s.lifelines['50:50'], false)
  assert.equal(s.hiddenOptions.length, 2)
  assert.ok(!s.hiddenOptions.includes(q0.answer))
  // Không chọn được phương án đã ẩn
  const blocked = selectAnswer(s, s.hiddenOptions[0], 10, rng)
  assert.equal(blocked.phase, 'question')

  // Hỏi khán giả: tổng đúng 100%, phương án đã ẩn = 0%
  s = useLifeline(s, 'audience', rng)
  assert.equal(s.lifelines.audience, false)
  assert.ok(Array.isArray(s.audiencePoll))
  assert.equal(s.audiencePoll.reduce((a, b) => a + b, 0), 100)
  for (const h of s.hiddenOptions) assert.equal(s.audiencePoll[h], 0)

  // Không dùng lại được 50:50 hay audience
  const before = s
  assert.equal(useLifeline(s, '50:50', rng), before)
  assert.equal(useLifeline(s, 'audience', rng), before)

  // Đổi câu hỏi thay câu mới chưa xuất hiện và xóa 50:50 / audiencePoll
  const oldId = s.questions[0].id
  s = useLifeline(s, 'skip', rng)
  assert.equal(s.lifelines.skip, false)
  assert.notEqual(s.questions[0].id, oldId)
  assert.deepEqual(s.hiddenOptions, [])
  assert.equal(s.audiencePoll, null)
})

test('Leo mốc: tính điểm, chuỗi thắng, mốc an toàn câu 5 & câu 10 và rung chuông', () => {
  const rng = makeRng(21)

  // Sai trước mốc 5 -> điểm cuối = 0
  let s1 = freshQuiz({ mode: 'ladder', topic: 'vietnam', rng })
  for (let i = 0; i < 3; i++) {
    s1 = selectAnswer(s1, s1.questions[s1.at].answer, 10, rng)
    s1 = nextQuestion(s1)
  }
  assert.equal(s1.safeScore, 0)
  const wrongIdx1 = (s1.questions[s1.at].answer + 1) % 4
  s1 = selectAnswer(s1, wrongIdx1, 5, rng)
  assert.equal(s1.lastCorrect, false)
  assert.equal(s1.score, 0)
  s1 = nextQuestion(s1)
  assert.equal(s1.status, 'lost')

  // Qua mốc 5, sai ở câu 7 -> giữ nguyên mốc 5 (1000 điểm)
  let s2 = freshQuiz({ mode: 'ladder', topic: 'dialy', rng })
  for (let i = 0; i < 6; i++) {
    s2 = selectAnswer(s2, s2.questions[s2.at].answer, 8, rng)
    s2 = nextQuestion(s2)
  }
  assert.equal(s2.safeScore, LADDER_PRIZES[4])
  assert.equal(s2.streak, 6)
  s2 = timeoutQuestion(s2, rng)
  assert.equal(s2.timedOut, true)
  assert.equal(s2.score, LADDER_PRIZES[4])
  s2 = nextQuestion(s2)
  assert.equal(s2.status, 'lost')

  // Vượt trọn 15 câu -> rung chuông vàng
  let s3 = freshQuiz({ mode: 'ladder', topic: 'all', rng })
  for (let i = 0; i < TOTAL_QUESTIONS; i++) {
    s3 = selectAnswer(s3, s3.questions[s3.at].answer, 12, rng)
    if (i === 9) assert.equal(s3.safeScore, LADDER_PRIZES[9])
    s3 = nextQuestion(s3)
  }
  assert.equal(s3.status, 'won')
  assert.equal(s3.bellWon, true)
  assert.equal(s3.correctCount, TOTAL_QUESTIONS)
  assert.equal(s3.bestStreak, TOTAL_QUESTIONS)
})

test('Đấu trường 20 thí sinh: loại bot, cứu trợ và chiến thắng khi trụ cuối cùng', () => {
  const rng = makeRng(99)
  let s = freshQuiz({ mode: 'arena', topic: 'all', playerName: 'Minh', rng })
  assert.equal(s.contestants.length, 20)
  assert.equal(survivorsCount(s), 20)
  assert.equal(s.contestants[0].isPlayer, true)
  assert.equal(s.contestants[0].name, 'Minh')

  // botAnswers chỉ sinh đáp án cho 19 bot còn sống
  const picks = botAnswers(s.questions[0], s.contestants, rng)
  assert.equal(Object.keys(picks).length, 19)

  // Trả lời sai -> bị loại tạm thời nhưng còn quyền Cứu trợ
  const wrongIdx = (s.questions[0].answer + 1) % 4
  s = selectAnswer(s, wrongIdx, 7, rng)
  assert.equal(s.contestants[0].alive, false)
  assert.equal(s.canRescue, true)

  // Dùng Cứu trợ để quay lại sàn đấu
  s = useLifeline(s, 'rescue', rng)
  assert.equal(s.contestants[0].alive, true)
  assert.equal(s.lifelines.rescue, false)
  assert.equal(s.rescuedThisRound, true)
  assert.equal(s.canRescue, false)

  // Chuyển sang câu tiếp theo được vì đã cứu trợ thành công
  s = nextQuestion(s)
  assert.equal(s.status, 'playing')
  assert.equal(s.at, 1)

  // Khi toàn bộ 19 bot trả lời sai (rng luôn trả 0.999) và người chơi trả lời đúng -> thắng ngay
  const allWrongRng = () => 0.999
  s = selectAnswer(s, s.questions[s.at].answer, 10, allWrongRng)
  const aliveBots = s.contestants.filter(c => !c.isPlayer && c.alive).length
  assert.equal(aliveBots, 0)
  s = nextQuestion(s)
  assert.equal(s.status, 'won')
  assert.equal(s.bellWon, true)
  assert.equal(s.winReason, 'last-standing')
})

test('Đấu trường: hết giờ hoặc trả lời sai khi đã hết Cứu trợ sẽ thua', () => {
  const rng = makeRng(55)
  let s = freshQuiz({ mode: 'arena', topic: 'meo', rng })
  // Kích hoạt Cứu trợ chủ động (lá chắn) ở câu 1
  s = useLifeline(s, 'rescue', rng)
  assert.equal(s.rescueShield, true)
  assert.equal(s.lifelines.rescue, false)

  // Hết giờ ở câu 1 nhưng có lá chắn -> vẫn sống sót
  s = timeoutQuestion(s, rng)
  assert.equal(s.contestants[0].alive, true)
  assert.equal(s.rescuedThisRound, true)
  s = nextQuestion(s)
  assert.equal(s.status, 'playing')

  // Hết giờ ở câu 2 khi không còn Cứu trợ -> bị loại và thua
  s = timeoutQuestion(s, rng)
  assert.equal(s.contestants[0].alive, false)
  assert.equal(s.canRescue, false)
  s = nextQuestion(s)
  assert.equal(s.status, 'lost')
  assert.equal(s.bellWon, false)
})
