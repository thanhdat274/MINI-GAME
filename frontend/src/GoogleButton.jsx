import React, { useEffect, useRef } from 'react'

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
  // Google không chạy trên địa chỉ http trong mạng nhà.
  const usable = Boolean(clientId) && window.isSecureContext
  useEffect(() => { current = onCredential; return () => { current = null } })
  useEffect(() => {
    if (!usable) return
    let live = true
    loadGoogle().then(() => {
      if (!live) return
      const { id } = window.google.accounts
      if (!ready) id.initialize({ client_id: clientId, callback: ({ credential }) => current?.(credential) })
      ready = true
      id.renderButton(box.current, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'vi', width: Math.min(400, box.current.clientWidth) })
    }).catch(error => live && onError(error.message))
    return () => { live = false }
  }, [usable])
  return usable ? <div ref={box} className="google-login"/> : null
}
