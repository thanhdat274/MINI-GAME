import { useEffect, useRef, useState } from 'react'
import { volumeOf } from '../../feedback.mjs'
import { read, save } from '../../storage'
import { feel } from '../../feel'
import { createSound } from './sound.mjs'

const findVoice = () => window.speechSynthesis?.getVoices().find(v => /^vi\b/i.test(v.lang))

// Giọng gọi số. `ready` là false khi máy không có giọng tiếng Việt.
export function useVoice() {
  const [ready, setReady] = useState(() => Boolean(findVoice()))
  const [enabled, setEnabled] = useState(() => read('loto-voice') !== 'off')
  const on = useRef(enabled)
  on.current = enabled
  useEffect(() => {
    const speech = window.speechSynthesis
    const update = () => setReady(Boolean(findVoice()))
    const hush = () => { if (document.hidden) speech?.cancel() }
    update()
    speech?.addEventListener?.('voiceschanged', update)
    document.addEventListener('visibilitychange', hush)
    return () => {
      speech?.removeEventListener?.('voiceschanged', update)
      document.removeEventListener('visibilitychange', hush)
      speech?.cancel()
    }
  }, [])
  function say(text, fast) {
    const voice = findVoice()
    if (!voice || !on.current || !volumeOf() || document.hidden) return
    const line = new SpeechSynthesisUtterance(text)
    Object.assign(line, { voice, lang: voice.lang, rate: fast ? 1.15 : 1, volume: volumeOf() / 100 })
    speechSynthesis.cancel()
    speechSynthesis.speak(line)
  }
  function toggle() {
    if (enabled) window.speechSynthesis?.cancel()
    save('loto-voice', enabled ? 'off' : 'on')
    setEnabled(!enabled)
  }
  return { ready, enabled, toggle, say }
}

export function useEffects() {
  const [enabled, setEnabled] = useState(() => read('loto-sound') !== 'off')
  const synth = useRef(null), on = useRef(enabled)
  on.current = enabled
  useEffect(() => () => { synth.current?.close(); synth.current = null }, [])
  return {
    enabled,
    play(name) {
      feel(name)
      if (on.current && !document.hidden) (synth.current ||= createSound()).play(name)
    },
    toggle() { save('loto-sound', enabled ? 'off' : 'on'); setEnabled(!enabled) }
  }
}

// Giữ màn hình sáng khi đang nghe gọi số.
export function useAwake(active) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return
    let lock, stop = false
    const ask = () => { if (!document.hidden) navigator.wakeLock.request('screen').then(l => { if (stop) l.release(); else lock = l }, () => {}) }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => { stop = true; document.removeEventListener('visibilitychange', ask); lock?.release().catch(() => {}) }
  }, [active])
}
