// Bao lâu thì hỏi máy chủ một lần. Ngay sau khi bàn thay đổi thường có nước tiếp theo nên hỏi dồn, bàn đứng yên thì hỏi thưa.
export const FRESH = 4000
// changed: bàn thay đổi cách đây bao lâu. took: lần hỏi vừa rồi mất bao lâu; máy chủ chậm thì tự giãn ra để không làm nghẽn thêm.
export function pause({phase,mine,hidden,changed=Infinity,took=0}) {
  if (hidden) return 4000
  const fresh = changed<FRESH
  const base = !phase || phase==='lobby' ? 1500 : phase==='end' ? 3000 : phase==='auction' ? fresh ? 400 : 700 : mine ? 1500 : fresh ? 400 : 1000
  return Math.max(base,Math.min(took*3,2500))
}
