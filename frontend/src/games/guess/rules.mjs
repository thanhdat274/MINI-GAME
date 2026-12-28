// Luật Đoán từ, dùng chung cho trình duyệt (chơi tự do) và máy chủ (từ hôm nay).
// Mỗi chữ cái tiếng Việt là một ô: ă, â, ê, ô, ơ, ư, đ là chữ riêng, còn dấu thanh đi kèm chữ.
import { dictionary, normalize } from '../words/rules.mjs'
import { mam, choi, la, coThu } from './words.mjs'

export const LEVELS = {
  mam: { name: 'Mầm', icon: '🐣', who: 'Lớp 1', about: 'Nhìn hình, chạm chữ để ghép từ. Sai thì thử lại, không bị thua.', words: mam },
  choi: { name: 'Chồi', icon: '🌱', who: 'Lớp 2–3', about: 'Đọc câu gợi ý, đoán từ một tiếng bằng 8 chữ cho sẵn. Có 8 lượt.', words: choi, limit: 8 },
  la: { name: 'Lá', icon: '🌿', who: 'Lớp 4 trở lên', about: 'Đoán từ một tiếng trong 6 lượt. Bí thì xem gợi ý.', words: la, limit: 6, strict: true },
  coThu: { name: 'Cổ thụ', icon: '🌳', who: 'Người lớn', about: 'Đoán từ hai tiếng trong 6 lượt, không có gợi ý.', words: coThu, limit: 6, strict: true }
}
export const TOP = 10, TRAY = 8
export const alphabet = 'aăâbcdđeêghiklmnoôơpqrstuưvxy'
export const TONES = [['̀', 'huyền', 'à'], ['́', 'sắc', 'á'], ['̉', 'hỏi', 'ả'], ['̃', 'ngã', 'ã'], ['̣', 'nặng', 'ạ']]
const marks = /[̣̀́̉̃]/g
const vowels = 'aăâeêioôơuưy'

export const toneOf = text => text.normalize('NFD').match(marks)?.[0] || ''
export const bare = text => text.normalize('NFD').replace(marks, '').normalize('NFC')
export const lettersOf = text => [...text.normalize('NFC').replace(/ /g, '')].map(c => [bare(c), toneOf(c)])
export const shapeOf = word => word.split(' ').map(part => [...part].length)

// Đặt dấu thanh đúng chỗ trong một tiếng, theo kiểu “hòa”, “thủy”.
export function setTone(syllable, tone) {
  const text = [...bare(syllable)]
  if (!tone) return text.join('')
  const isVowel = i => vowels.includes(text[i] ?? '-')
  let from = text.findIndex((_, i) => isVowel(i))
  if (from < 0) return text.join('')
  if (((text[from] === 'u' && text[from - 1] === 'q') || (text[from] === 'i' && from === 1 && text[0] === 'g')) && isVowel(from + 1)) from++
  let to = from
  while (isVowel(to + 1)) to++
  const special = text.findLastIndex((c, i) => i >= from && i <= to && 'ăâêôơư'.includes(c))
  const at = special >= 0 ? special : to < text.length - 1 ? to : to - from === 2 ? from + 1 : from
  text[at] = (text[at] + tone).normalize('NFC')
  return text.join('')
}

export const tidy = word => normalize(word).split(' ').map(part => setTone(part, toneOf(part))).join(' ')

// Gõ kiểu Telex khi máy chưa bật bộ gõ tiếng Việt. Chữ đã có dấu sẵn thì giữ nguyên.
const telexTones = { f: '̀', s: '́', r: '̉', x: '̃', j: '̣', z: '' }
function step(syllable, char) {
  const text = bare(syllable), tone = toneOf(syllable), hasVowel = [...text].some(c => vowels.includes(c))
  if (hasVowel && char in telexTones) return setTone(text, telexTones[char])
  const swap = (pattern, to) => setTone(text.replace(pattern, to), tone)
  if (char === 'w') return /uo/.test(text) ? swap(/uo/, 'ươ') : swap(/[aou](?=[^aou]*$)/, c => ({ a: 'ă', o: 'ơ', u: 'ư' })[c])
  if (char === 'd' && text[0] === 'd') return swap(/^d/, 'đ')
  if ('aeo'.includes(char) && text.includes(char)) return swap(char, { a: 'â', e: 'ê', o: 'ô' }[char])
  const extra = toneOf(char)
  return alphabet.includes(bare(char)) ? setTone(text + bare(char), extra || tone) : syllable
}
export function telex(input, shape) {
  const parts = input.normalize('NFC').toLowerCase().trimStart().split(/\s+/).slice(0, shape.length).map(part => [...part].reduce(step, ''))
  // Tiếng đầu đã đủ chữ thì chữ thừa chuyển sang tiếng sau.
  if (parts.length < shape.length && [...parts[0]].length > shape[0]) parts.push([...parts[0]].slice(shape[0]).join(''))
  return parts.map((part, i) => { const cut = [...bare(part)].slice(0, shape[i]).join(''); return setTone(cut, toneOf(part)) }).join(' ')
}

// Bấm bàn phím trên màn hình.
export function press(value, key, shape) {
  const parts = value.split(' '), last = parts.length - 1, part = parts[last]
  if (key === 'back') {
    const cut = [...bare(part)].slice(0, -1).join('')
    if (!cut && last) return parts.slice(0, -1).join(' ')
    parts[last] = setTone(cut, toneOf(part))
  } else if (TONES.some(([tone]) => tone === key)) parts[last] = setTone(part, toneOf(part) === key ? '' : key)
  else if ([...part].length < shape[last]) parts[last] = setTone(part + key, toneOf(part))
  else if (last + 1 < shape.length) parts.push(key)
  return parts.join(' ')
}

export const complete = (value, shape) => { const now = shapeOf(value); return now.length === shape.length && now.every((n, i) => n === shape[i]) }

// ok: đúng chỗ · tone: đúng chỗ nhưng sai dấu · near: có chữ này ở chỗ khác · no: không có.
export function judge(answer, guess) {
  const want = lettersOf(answer), got = lettersOf(guess), spare = {}
  const out = got.map(([base, tone], i) => {
    if (base === want[i][0]) return tone === want[i][1] ? 'ok' : 'tone'
    spare[want[i][0]] = (spare[want[i][0]] || 0) + 1
    return 'no'
  })
  return out.map((mark, i) => {
    if (mark !== 'no' || !spare[got[i][0]]) return mark
    spare[got[i][0]]--
    return 'near'
  })
}

// Màu tốt nhất đã biết của từng phím.
export function keyMarks(rows) {
  const rank = ['no', 'near', 'tone', 'ok'], out = {}
  for (const { text, marks } of rows) lettersOf(text).forEach(([base], i) => {
    if (rank.indexOf(marks[i]) > rank.indexOf(out[base] ?? '')) out[base] = marks[i]
  })
  return out
}

export function syllables(text) {
  const known = new Set()
  for (const word of dictionary(text).words) for (const part of word.split(' ')) known.add(tidy(part))
  for (const { words } of Object.values(LEVELS)) for (const [word] of words) for (const part of word.split(' ')) known.add(part)
  return known
}

const shuffled = (list, roll) => {
  for (let i = list.length - 1; i > 0; i--) { const j = roll(i + 1); [list[i], list[j]] = [list[j], list[i]] }
  return list
}
// `roll(n)` cho số từ 0 đến n-1.
export function begin(level, word, roll) {
  const state = { word, tries: [], hint: false }
  if (level === 'mam') {
    const chars = [...word]
    let mixed = shuffled([...chars], roll)
    for (let i = 0; i < 20 && mixed.join('') === word; i++) mixed = shuffled([...chars], roll)
    state.tray = mixed.join('') === word ? mixed.reverse() : mixed
  }
  if (level === 'choi') {
    const need = [...new Set(lettersOf(word).map(([base]) => base))]
    const rest = shuffled([...'aăâbcdđeêghiklmnoôơprstuưvxy'].filter(c => !need.includes(c)), roll)
    state.tray = shuffled([...need, ...rest.slice(0, Math.max(0, TRAY - need.length))], roll)
  }
  return state
}

const won = ({ word, tries }) => tries.at(-1) === word
export const ended = (level, state) => won(state) || state.tries.length >= (LEVELS[level].limit ?? Infinity)
// Đúng ngay được 10 điểm, mỗi lần sai hoặc xem gợi ý bớt 1. Đoán ra thì luôn có ít nhất 1 điểm.
export const scoreOf = state => won(state) ? Math.max(1, TOP + 1 - state.tries.length - Number(state.hint)) : 0

// Phần người chơi được thấy: đáp án chỉ có khi đã xong.
export function view(level, state) {
  const { limit, words } = LEVELS[level], over = ended(level, state), [, clue] = words.find(([word]) => word === state.word) || []
  const shown = level === 'mam' || level === 'choi' || state.hint || over
  return { level, shape: shapeOf(state.word), limit: limit ?? null, tray: state.tray ?? null, hint: state.hint,
    clue: shown ? clue ?? null : null, rows: state.tries.map(text => ({ text, marks: judge(state.word, text) })),
    answer: over ? state.word : null, won: won(state) }
}

export function act(level, state, { word, hint }, known) {
  if (ended(level, state)) return { error: 'Từ này đã đoán xong.' }
  if (hint) {
    if (level !== 'la') return { error: 'Cấp này không có gợi ý thêm.' }
    state.hint = true
    return {}
  }
  if (typeof word !== 'string' || word.length > 40) return { error: 'Từ không hợp lệ.' }
  const text = tidy(word)
  if (!complete(text, shapeOf(state.word)) || lettersOf(text).some(([base]) => !alphabet.includes(base))) return { error: 'Hãy điền đủ các ô.', soft: true }
  if (state.tries.length >= 200) return { error: 'Bạn đã thử quá nhiều lần.' }
  if (LEVELS[level].strict) {
    const strange = text.split(' ').find(part => !known.has(part))
    if (strange) return { error: `Chưa có tiếng “${strange}” trong từ điển. Bạn không mất lượt.`, soft: true }
  }
  if (state.tries.includes(text) && level !== 'mam') return { error: 'Bạn đã đoán từ này rồi.', soft: true }
  state.tries.push(text)
  return ended(level, state) ? { score: scoreOf(state) } : {}
}
