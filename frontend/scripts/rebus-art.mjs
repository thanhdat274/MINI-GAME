// Trích hình cho Đuổi hình bắt chữ từ bộ Fluent Emoji Flat của Microsoft (giấy phép MIT), để máy nào cũng thấy hình giống nhau.
// Chạy lại khi thêm câu dùng hình mới: npm pack @iconify-json/fluent-emoji-flat, giải nén, rồi
// node frontend/scripts/rebus-art.mjs <thư mục package>
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { iconsUsed } from '../src/games/rebus/puzzles.mjs'

const read = name => JSON.parse(readFileSync(join(process.argv[2], name), 'utf8'))
const chars = read('chars.json'), { icons, aliases } = read('icons.json')
const hex = (icon, keep) => [...icon].map(c => c.codePointAt(0).toString(16).padStart(4, '0')).filter(c => keep || c !== 'fe0f').join('-')
const missing = [], lines = []
for (const icon of iconsUsed()) {
  const name = chars[hex(icon, true)] || chars[hex(icon)]
  const found = icons[name] || icons[aliases?.[name]?.parent]
  if (!found) { missing.push(icon); continue }
  lines.push(`  ${JSON.stringify(icon)}: ${JSON.stringify(found.body)}`)
}
if (missing.length) throw new Error('Bộ hình không có: ' + missing.join(' '))
writeFileSync(new URL('../src/games/rebus/art.mjs', import.meta.url), `// Tạo bởi frontend/scripts/rebus-art.mjs, đừng sửa tay.
// Fluent Emoji Flat, bản quyền Microsoft Corporation, giấy phép MIT: https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE
// Mỗi hình là phần ruột của một SVG khung 32 × 32.
export const art = {
${lines.join(',\n')}
}
`)
console.log(lines.length + ' hình')
