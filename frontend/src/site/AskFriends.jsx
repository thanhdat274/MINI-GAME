import React, { useEffect, useState } from 'react'
import { errorText, post } from '../site'

// Nút mời bạn bè đang online vào phòng đang mở, dùng trong ô mời của các trò.
export default function AskFriends({ game, code }) {
  const [friends, setFriends] = useState([])
  const [sent, setSent] = useState({})
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    post('hub/friends').then(data => { if (active) setFriends(data.friends.filter(f => f.ok && f.online)) }, () => {})
    return () => { active = false }
  }, [])
  if (!friends.length) return null
  const invite = friend => {
    setError('')
    post('hub/invite', { friend: friend.code, game, room: code }).then(() => setSent(old => ({ ...old, [friend.code]: true })), err => setError(errorText(err)))
  }
  return <div className="ask-friends"><b>Bạn bè đang online</b>
    {friends.map(f => <button key={f.code} type="button" disabled={sent[f.code]} onClick={() => invite(f)}>{sent[f.code] ? 'Đã mời ' : 'Mời '}{f.name}</button>)}
    {error && <p role="alert">{error}</p>}
  </div>
}
