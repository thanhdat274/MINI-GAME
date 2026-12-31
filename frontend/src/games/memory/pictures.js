export const levels = [4, 6, 8, 10, 12, 15, 18]
export const trios = [4, 6, 8, 10, 12] // Số hình khi mỗi hình có ba thẻ.
export const columnsOf = total => total <= 16 ? 4 : total === 20 ? 5 : 6

const groups = {
  'Động vật': '🐶🐱🐭🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐥🐧🦉🐝🦋🐢🐳🐙🐬🦀',
  'Trái cây & rau củ': '🍎🍐🍊🍋🍌🍉🍇🍓🍈🍒🍑🥭🍍🥥🥝🍅🥑🍆🥕🌽🥦🍄🥒🥔',
  'Món ngon': '🍔🍟🍕🌭🌮🥪🍿🍩🍪🍰🍫🍬🍭🍦🍧🍣🍜🍤🍙🥐🥞🧀🥨🍳',
  'Du lịch': '🚗🚕🚌🚑🚒🚜🚲🚀🚁🚂🚢🛶🎡🎢🏰🗼🗽🗿🌋🌉🏠🎪⛺🏝️',
  'Đồ chơi & thể thao': '⚽🏀🏈⚾🎾🏐🎱🏓🏸🥊🎯🎳🎮🎲🧩🧸🎨🎸🎺🎻🎹🎤🎈🪁'
}
const pools = Object.fromEntries(Object.entries(groups).map(([name, icons]) =>
  [name, icons.match(/.\uFE0F?/gu)]))
export const themes = ['Ngẫu nhiên', ...Object.keys(pools)]

export function shuffle(items) {
  const deck = [...items]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

export function pickPictures(theme, size) {
  const pool = pools[theme] || Object.values(pools).flat()
  return shuffle(pool).slice(0, size)
}
