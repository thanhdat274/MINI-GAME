import React, { useEffect, useRef, useState } from 'react'

let script
function loadGoogle() {
  script ||= new Promise((resolve, reject) => {
    const tag = document.createElement('script')
    tag.src = 'https://accounts.google.com/gsi/client'
    tag.async = true
    tag.onload = resolve
    // Lần mở sau được thử tải lại.
    tag.onerror = () => { script = null; tag.remove(); reject(new Error('Không tải được đăng nhập Google.')) }
    document.head.append(tag)
  })
  return script
}

// Google chỉ cho khởi tạo một lần, nên callback luôn gọi nút đang hiện.
let ready = false
let current = null

// Nút chuẩn của Google. ID token được chuyển nguyên cho máy chủ kiểm tra.
export default function GoogleButton({ clientId, onCredential, onError }) {
  const box = useRef(null)
  const [clicked, setClicked] = useState(false)
  // Google không chạy trên địa chỉ http trong mạng nhà.
  const usable = Boolean(clientId) && window.isSecureContext
  useEffect(() => { current = onCredential; return () => { current = null } })
  useEffect(() => {
    if (!usable) return
    let live = true, timer
    loadGoogle().then(() => {
      if (!live) return
      const { id } = window.google.accounts
      // FedCM dùng hộp đăng nhập của trình duyệt nên không bị chặn cửa sổ bật lên. Trình duyệt chưa hỗ trợ thì Google tự mở cửa sổ.
      if (!ready) id.initialize({ client_id: clientId, use_fedcm_for_button: true, callback: ({ credential }) => current?.(credential) })
      ready = true
      id.renderButton(box.current, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'vi', width: Math.min(400, box.current.clientWidth), click_listener: () => { clearTimeout(timer); timer = setTimeout(() => setClicked(true), 2000) } })
    }).catch(error => live && onError(error.message))
    return () => { live = false; clearTimeout(timer) }
  }, [usable])
  if (!usable) return null
  // Google không báo khi cửa sổ bị chặn, nên bấm xong mà vẫn ở đây thì nhắc cách mở.
  return <>
    <div ref={box} className="google-login"/>
    <p className="google-hint" role="status">{clicked && 'Không thấy cửa sổ Google? Hãy cho phép cửa sổ bật lên ở thanh địa chỉ, tải lại trang rồi bấm lại.'}</p>
  </>
}
