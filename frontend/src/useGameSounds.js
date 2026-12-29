import {outputFor,volumeOf} from './feedback.mjs'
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

export default function useGameSounds(key, files, legacyKey) {
  const [enabled, setEnabled] = useState(() => (read(key) ?? (legacyKey && read(legacyKey))) !== 'off')
  useEffect(()=>{
    if (legacyKey && key!==legacyKey && read(key)==null) save(key,enabled?'on':'off')
  },[key,legacyKey,enabled])
  const sources = useRef(new Set())
  const generation = useRef(0)

  function stop() {
    generation.current++
    for (const source of sources.current) source.stop()
    sources.current.clear()
  }

  useEffect(() => {
    const quiet=()=>{if(document.hidden || !volumeOf()) stop()}
    document.addEventListener('visibilitychange',quiet)
    window.addEventListener('cv-volume',quiet)
    return ()=>{
      document.removeEventListener('visibilitychange',quiet)
      window.removeEventListener('cv-volume',quiet)
      stop()
    }
  }, [])

  async function prepare(preload=true,active=enabled) {
    if (!active || !volumeOf() || document.hidden || !window.AudioContext) return false
    try {
      context ||= new AudioContext()
      if (preload && !document.documentElement.classList.contains('cv-light')) Object.values(files).forEach(load)
      if (context.state === 'suspended') await context.resume()
      return true
    } catch { return false }
  }

  async function play(name, delay = 0) {
    feel(name, delay, key)
    if (!enabled || !files[name]) return
    const token = generation.current
    try {
      if (!await prepare(false)) return
      const buffer = await load(files[name])
      if (!buffer || token !== generation.current) return
      const limit=document.documentElement.classList.contains('cv-light') ? 6 : 12
      if (sources.current.size>=limit) {
        const oldest=sources.current.values().next().value
        oldest.stop()
        sources.current.delete(oldest)
      }
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(outputFor(context))
      sources.current.add(source)
      source.onended = () => sources.current.delete(source)
      source.start(context.currentTime + delay)
    } catch {
      // Browsers may block audio playback. Gameplay remains available.
    }
  }

  function toggle() {
    if (enabled) stop()
    else prepare(true,true)
    save(key, enabled ? 'off' : 'on')
    setEnabled(!enabled)
  }

  return { enabled, toggle, play, stop, prepare }
}

