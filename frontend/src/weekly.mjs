// Thử thách tuần: đổi lúc 0 giờ thứ Hai theo giờ Việt Nam, ai mở cũng gặp cùng một luật.
export const weekOf = (now = Date.now()) => Math.floor((Math.floor((now + 7 * 3600000) / 86400000) + 3) / 7)
export const ruleOf = (rules, week = weekOf()) => week % rules.length
