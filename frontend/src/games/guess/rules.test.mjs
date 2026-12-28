import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { normalize } from '../words/rules.mjs'
import { LEVELS, TOPICS, act, alphabet, bare, begin, complete, decodeCustom, encodeCustom, ended, judge, keyMarks, lettersOf, press, scoreOf, setTone, shapeOf, shareText, syllables, telex, toneOf, view, wordsByTopic } from './rules.mjs'

const text = readFileSync(new URL('../words/words.txt', import.meta.url), 'utf8'), known = syllables(text)
const roll = n => Math.floor(Math.random() * n)

test('tô màu đúng chỗ, sai dấu, sai chỗ và không lặp quá số chữ', () => {
  assert.deepEqual(judge('sách', 'chán'), ['near', 'near', 'near', 'no'])
  assert.deepEqual(judge('sách', 'sạch'), ['ok', 'tone', 'ok', 'ok'])
  assert.deepEqual(judge('mèo', 'mèo'), ['ok', 'ok', 'ok'])
  assert.deepEqual(judge('học sinh', 'sinh học'), Array(7).fill('near'))
  assert.deepEqual(judge('cam', 'ccc'), ['ok', 'no', 'no'])
  assert.equal(keyMarks([{ text: 'chán', marks: judge('sách', 'chán') }, { text: 'sạch', marks: judge('sách', 'sạch') }]).c, 'ok')
})

test('dấu thanh tự đặt đúng chỗ cho mọi tiếng trong từ điển', () => {
  // Từ điển có vài tiếng gõ sai chỗ đặt dấu như “sưòn”; ngoài ra phải khớp hết.
  const parts = new Set(text.split(/\s+/).filter(Boolean).map(normalize)), wrong = [...parts].filter(s => setTone(bare(s), toneOf(s)) !== s)
  assert.ok(wrong.length <= 28, wrong.join(' '))
  for (const word of ['giặt', 'sườn', 'người', 'giữ', 'quý', 'quỳ', 'ngoéo', 'khuỷu', 'ngịu', 'già', 'gìn', 'thủy', 'hòa', 'hoàn', 'mía', 'miến']) {
    assert.equal(setTone(bare(word), toneOf(word)), word)
  }
  assert.ok(known.has('sườn') && known.has('người') && !known.has('sưòn'))
})

test('gõ Telex, gõ sẵn dấu và bàn phím màn hình ra cùng một từ', () => {
  for (const [typed, word] of [['truwowngf', 'trường'], ['dduwowngf', 'đường'], ['vieejt', 'việt'], ['hoaf', 'hòa'], ['ddoongf', 'đồng'], ['giuwowngf', 'giường'], ['quaans', 'quấn'], ['trường', 'trường'], ['meof', 'mèo'], ['truongwf', 'trường']])
    assert.equal(telex(typed, [6]), word)
  assert.equal(telex('hocj sinh', [3, 4]), 'học sinh')
  assert.equal(telex('học sinh', [3, 4]), 'học sinh')
  for (const { words } of Object.values(LEVELS)) for (const [word] of words) {
    let value = ''
    for (const part of word.split(' ')) {
      for (const c of bare(part)) value = press(value, c, shapeOf(word))
      if (toneOf(part)) value = press(value, toneOf(part), shapeOf(word))
    }
    assert.equal(value, word)
    assert.equal(telex(word, shapeOf(word)), word)
    while (value) value = press(value, 'back', shapeOf(word))
  }
})

test('danh sách từ hợp lệ, không trùng, có gợi ý', () => {
  for (const [level, { words }] of Object.entries(LEVELS)) {
    assert.ok(words.length >= 100, level + ' ' + words.length)
    const list = words.map(([word]) => word)
    assert.deepEqual(list.filter((w, i) => list.indexOf(w) !== i), [], level)
    for (const [word, clue] of words) {
      assert.equal(normalize(word), word)
      assert.ok(lettersOf(word).every(([c]) => alphabet.includes(c)), word)
      assert.equal(shapeOf(word).length, level === 'coThu' ? 2 : 1, word)
      if (level === 'mam') assert.ok(word.length <= 5, word)
      if (level !== 'coThu') assert.ok(clue, word)
      if (clue && level !== 'mam') assert.ok(!clue.toLowerCase().split(/[^\p{L}]+/u).includes(word), 'gợi ý lộ từ ' + word)
      const { tray } = begin(level, word, roll)
      if (level === 'mam') { assert.deepEqual([...tray].sort(), [...word].sort()); assert.notEqual(tray.join(''), word) }
      if (level === 'choi') assert.ok(tray.length === 8 && lettersOf(word).every(([c]) => tray.includes(c)), word)
    }
  }
})

test('ván: từ lạ không mất lượt, gợi ý bớt điểm, hết lượt mới lộ đáp án', () => {
  const state = begin('la', 'buồm', roll)
  assert.equal(act('la', state, { word: 'zzzz' }, known).soft, true)
  assert.equal(act('la', state, { word: 'bbbb' }, known).soft, true)
  assert.equal(state.tries.length, 0)
  assert.deepEqual([view('la', state).clue, view('la', state).answer], [null, null])
  act('la', state, { hint: true }, known)
  assert.ok(view('la', state).clue)
  act('la', state, { word: 'buồn' }, known)
  assert.equal(act('la', state, { word: 'buồm' }, known).score, 8)
  const lost = begin('coThu', 'học sinh', roll)
  for (const word of ['mặt trăng', 'hai trăm', 'các trăm', 'hát trăm', 'màn trăm', 'bàn trăm']) if (complete(word, [3, 4])) act('coThu', lost, { word }, known)
  assert.equal(ended('coThu', lost), lost.tries.length === 6)
  assert.equal(scoreOf(lost), 0)
  const kid = begin('mam', 'gà', roll)
  for (let i = 0; i < 30; i++) act('mam', kid, { word: 'àg' }, known)
  assert.equal(act('mam', kid, { word: 'gà' }, known).score, 1)
})

test('trợ giúp mở chữ, bỏ chữ sai, chế độ Khó, chia sẻ và tạo link đố bạn', () => {
  const s = begin('la', 'sách', roll)
  assert.deepEqual(act('la', s, { reveal: true }, known), {})
  assert.ok(view('la', s).revealed)
  assert.deepEqual(act('la', s, { prune: true }, known), {})
  assert.equal(view('la', s).pruned.length, 4)
  assert.equal(act('la', s, { word: 'sách' }, known).score, 7) // 10 - 2(reveal) - 1(prune)

  const h = begin('la', 'sách', roll)
  act('la', h, { word: 'sạch', hard: true }, known)
  assert.equal(act('la', h, { word: 'bánh', hard: true }, known).soft, true)
  assert.equal(act('la', h, { word: 'sách', hard: true }, known).score, 9)

  const grid = shareText({ level: 'la', rows: view('la', h).rows, won: true, score: 9, streak: 3 })
  assert.ok(grid.includes('🟩🟦🟩🟩') && grid.includes('🟩🟩🟩🟩') && grid.includes('🔥3'))

  const code = encodeCustom('trà sữa', 'Món uống hot')
  assert.ok(code)
  assert.deepEqual(decodeCustom(code), { word: 'trà sữa', clue: 'Món uống hot', level: 'coThu' })
  assert.equal(encodeCustom('123'), null)

  for (const t of TOPICS) assert.ok(wordsByTopic('mam', t.id).length > 0)
})
