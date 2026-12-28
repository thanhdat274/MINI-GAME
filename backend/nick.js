// Tên hiển thị và hồ sơ. Tên đăng nhập vẫn là mã của người chơi nên đổi tên hiển thị không mất điểm.
// key là tên đã chuẩn hóa, UNIQUE để hai người không trùng tên nhau. Chưa đổi tên thì nick và key để trống.
const fold = name => name.normalize().toLowerCase()

module.exports = db => {
  db.exec('CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,salt TEXT,hash BLOB)')
  db.exec('CREATE TABLE IF NOT EXISTS profiles(player TEXT PRIMARY KEY,nick TEXT,key TEXT UNIQUE,avatar TEXT,bio TEXT NOT NULL,joined INTEGER NOT NULL)')
  const owner = db.prepare('SELECT 1 FROM users WHERE id=? AND id<>?')
  const other = db.prepare('SELECT 1 FROM profiles WHERE key=? AND player<>?')
  return {
    // Tên đăng nhập của người khác cũng không được dùng, để không ai giả làm họ.
    taken: (name, member = '') => Boolean(owner.get(fold(name), fold(member)) || other.get(fold(name), 'user:' + member))
  }
}
module.exports.fold = fold
