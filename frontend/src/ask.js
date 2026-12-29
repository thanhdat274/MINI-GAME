import './ask.css'

// Hộp hỏi và báo của web, dùng thay cho confirm, alert, prompt của trình duyệt.
// Là <dialog> nên các trò đang dừng khi có 'dialog[open]' cũng tự dừng.
function open(message, buttons, fill) {
  return new Promise(done => {
    const box = document.createElement('dialog'), text = document.createElement('p'), row = document.createElement('div')
    box.className = 'cv-ask'
    box.setAttribute('role', 'alertdialog')
    box.setAttribute('aria-label', message)
    text.textContent = message
    row.className = 'cv-ask-row'
    for (const [label, answer, main] of buttons) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = label
      if (main) button.className = 'primary'
      button.onclick = () => finish(answer)
      row.append(button)
    }
    box.append(text, ...fill ? [fill] : [], row)

    // Chặn phím tắt của trò phía sau. Không chặn keyup để phím đang giữ được nhả ra.
    const hold = event => event.stopImmediatePropagation()
    const away = () => finish(false)
    function finish(answer) {
      window.removeEventListener('keydown', hold, true)
      window.removeEventListener('popstate', away)
      box.onclose = null
      box.close()
      box.remove()
      done(answer)
    }
    box.onclose = away // Phím Esc hoặc nút Quay lại trên điện thoại.
    box.onclick = event => {
      const r = box.getBoundingClientRect()
      if (event.target === box && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) away()
    }
    window.addEventListener('keydown', hold, true)
    window.addEventListener('popstate', away)
    document.body.append(box)
    box.showModal()
    if (fill) fill.select()
    else row.firstChild.focus()
  })
}

// Trả về true khi người chơi đồng ý. Đóng hộp, bấm ra ngoài hay chuyển trang đều tính là không.
export const askUser = (message, yes = 'Đồng ý', no = 'Hủy') => open(message, [[no, false], [yes, true, true]])

// Đưa chữ để người chơi tự sao chép khi trình duyệt không cho ghi bộ nhớ tạm.
export function showCopy(message, value) {
  const input = document.createElement('input')
  input.readOnly = true
  input.value = value
  input.setAttribute('aria-label', message)
  return open(message, [['Đóng', false, true]], input)
}
