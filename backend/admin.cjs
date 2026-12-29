// Chỉ chạy từ máy chủ trên đúng cơ sở dữ liệu.
const [action,account]=process.argv.slice(2)
if(!['grant','revoke'].includes(action)||!account)throw Error('node backend/admin.cjs grant|revoke "Tên đăng nhập"')
const db=require('./core/db').open()
try{
  const user=db.prepare('SELECT name FROM users WHERE id=?').get(account.trim().normalize().toLowerCase())
  if(!user)throw Error('Tài khoản chưa tồn tại.')
  db.exec('CREATE TABLE IF NOT EXISTS admins(name TEXT PRIMARY KEY)')
  db.prepare(action==='grant'?'INSERT OR IGNORE INTO admins VALUES(?)':'DELETE FROM admins WHERE name=?').run(user.name)
  console.log(action,user.name)
}finally{db.close()}
