import { useEffect, useState } from 'react'
import { exhibition } from './catalog'

const store = 'hw-artworks-v1'
const allowed = new Set(exhibition.map((p) => p.key))
function read() {
  try {
    const value = JSON.parse(localStorage.getItem(store) || '[]')
    return Array.isArray(value) ? [...new Set<string>(value.filter((key) => allowed.has(key)))] : []
  } catch {
    return []
  }
}
export function useBookmarks() {
  const [keys, update] = useState<string[]>([])
  const [notice, say] = useState('')
  useEffect(() => {
    const sync = () => update(read())
    sync()
    window.addEventListener('pageshow', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('pageshow', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => say(''), 2600)
    return () => window.clearTimeout(timeout)
  }, [notice])
  function toggle(key: string) {
    const latest = read(),
      remove = latest.includes(key)
    const next = remove ? latest.filter((n) => n !== key) : [key, ...latest]
    try {
      localStorage.setItem(store, JSON.stringify(next))
      update(next)
      say(remove ? 'Artwork removed' : 'Saved to your Art Room')
    } catch {
      say('Allow local storage to save artwork on this device.')
    }
  }
  return { keys, notice, toggle }
}
