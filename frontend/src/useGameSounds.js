import { useEffect, useRef, useState } from 'react'
import { read, save } from './storage'
import { feel } from './feel'
let context
const buffers = new Map()

function load(url) {
  if (!buffers.has(url)) {
    buffers.set(url, fetch(url)
      .then(response => response.arrayBuffer())
      .then(bytes => context.decodeAudioData(bytes))
      .catch(() => { buffers.delete(url); return null }))
  }
  return buffers.get(url)
}

export default function useGameSounds(key, files) {
  const [enabled, setEnabled] = useState(() => read(key) !== 'off')
  const sources = useRef(new Set())
  const generation = useRef(0)

  function stop() {
    generation.current++
    for (const source of sources.current) source.stop()
    sources.current.clear()
  }

  useEffect(() => stop, [])

  async function prepare() {
    if (!window.AudioContext) return false
    try {
      context ||= new AudioContext()
      Object.values(files).forEach(load)
      if (context.state === 'suspended') await context.resume()
      return true
    } catch { return false }
  }

  async function play(name, delay = 0) {
    feel(name, delay, key)
    if (!enabled) return
    const token = generation.current
    try {
      if (!await prepare()) return
      const buffer = await load(files[name])
      if (!buffer || token !== generation.current) return
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      sources.current.add(source)
      source.onended = () => sources.current.delete(source)
      source.start(context.currentTime + delay)
    } catch {
      // Browsers may block audio playback. Gameplay remains available.
    }
  }

  function toggle() {
    if (enabled) stop()
    else prepare()
    save(key, enabled ? 'off' : 'on')
    setEnabled(!enabled)
  }

  return { enabled, toggle, play, stop, prepare }
}

