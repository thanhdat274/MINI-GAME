// Mẫu cung và mũi tên bán bằng sao ở Cửa hàng. Chỉ đổi màu, không đổi sức bắn.
// Lông tên luôn giữ màu của mỗi bên để phân biệt trên bia.
export const SKINS = [
  { id: 'bow-wood', slot: 'bow', name: 'Cung gỗ sồi', icon: '🪵', price: 3, riser: '#8a4f2a', limb: '#d9a566', cord: '#fff1d0' },
  { id: 'bow-ice', slot: 'bow', name: 'Cung băng', icon: '❄️', price: 8, riser: '#1f8fd1', limb: '#c8f1ff', cord: '#ffffff' },
  { id: 'bow-lava', slot: 'bow', name: 'Cung dung nham', icon: '🌋', price: 14, riser: '#7d1022', limb: '#ff7a2f', cord: '#ffda50' },
  { id: 'bow-gold', slot: 'bow', name: 'Cung hoàng kim', icon: '👑', price: 22, riser: '#d99a0b', limb: '#ffe27a', cord: '#ffffff' },
  { id: 'arrow-bamboo', slot: 'arrow', name: 'Tên tre', icon: '🎋', price: 2, shaft: '#7fae3c', trail: '#cfe89a' },
  { id: 'arrow-neon', slot: 'arrow', name: 'Tên dạ quang', icon: '✨', price: 6, shaft: '#00c2a8', trail: '#5cffe3' },
  { id: 'arrow-fire', slot: 'arrow', name: 'Tên lửa', icon: '🔥', price: 12, shaft: '#e2431e', trail: '#ffa52e' },
  { id: 'arrow-star', slot: 'arrow', name: 'Tên sao băng', icon: '☄️', price: 18, shaft: '#7444eb', trail: '#d9c7ff' }
]
export const PLAIN = {
  bow: { riser: '#7444eb', limb: '#fffdf6', cord: '#fffdf6' },
  arrow: { shaft: '#3a3650', trail: null }
}
// gear: { bow, arrow } là mã mẫu đang dùng. Mã lạ hoặc trống thì dùng mẫu gốc.
export const lookOf = (gear, slot) => SKINS.find(s => s.slot === slot && s.id === gear?.[slot]) || PLAIN[slot]
