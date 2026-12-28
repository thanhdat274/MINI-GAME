// Người đang gửi yêu cầu: tài khoản hoặc khách có cookie riêng.
module.exports = (body, member, guest) => {
  if (body.type && body.type !== (member ? 'user' : 'guest')) return { error: 'Phiên đã thay đổi. Hãy tải lại trang.', status: 409 }
  const name = body.nick || member || (typeof body.name === 'string' && body.name.trim())
  if (!name || name.length > 20 || (!member && !guest)) return { error: 'Tên người chơi không hợp lệ.', status: 400 }
  return { id: member ? 'user:' + member : 'guest:' + guest, name }
}
