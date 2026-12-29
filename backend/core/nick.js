// Tên hiển thị và hồ sơ. Mã của người chơi không đổi nên đổi tên hiển thị không mất điểm.
// key là tên đã chuẩn hóa, UNIQUE để hai người không trùng tên nhau. Chưa đổi tên thì nick và key để trống.
const fold = name => name.normalize().toLowerCase()

module.exports = db => {
  db.exec('CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,salt TEXT,hash BLOB)')
  db.exec('CREATE TABLE IF NOT EXISTS profiles(player TEXT PRIMARY KEY,nick TEXT,key TEXT UNIQUE,avatar TEXT,bio TEXT NOT NULL,joined INTEGER NOT NULL)')
  const owner = db.prepare('SELECT 1 FROM users WHERE id=?')
  const other = db.prepare('SELECT 1 FROM profiles WHERE key=? AND player<>?')
  return {
    // Tên tài khoản cũ vẫn được giữ, để không ai giả làm họ trên bảng xếp hạng.
    taken: (name, id) => Boolean(owner.get(fold(name)) || other.get(fold(name), id))
  }
}
module.exports.fold = fold
