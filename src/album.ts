'use client'
import { useCallback, useEffect, useState } from 'react'
import { offline } from './catalog'
import { checkFile, handle, proposal, type Album, type Work } from './submissions'

const blank: Album = { artist: '', local: true, works: [] }
async function local(f?: FormData): Promise<Album> {
  const file = f?.get('art')
  let image = ''
  if (file instanceof File && file.size) {
    checkFile(file)
    image = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('Cannot read this image.'))
      reader.readAsDataURL(file)
    })
  }
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('happyworld-studio', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('gallery')
    open.onerror = () => reject(Error('Allow site storage to open your local gallery.'))
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('gallery', f ? 'readwrite' : 'readonly')
      const store = tx.objectStore('gallery')
      const read = store.get('album')
      let data: Album
      tx.onabort = () => {
        db.close()
        reject(Error('Local storage failed. Check available space.'))
      }
      tx.oncomplete = () => {
        db.close()
        resolve(data)
      }
      read.onsuccess = () => {
        data = read.result || structuredClone(blank)
        if (!f) return
        try {
          const action = f.get('action')
          if (action === 'register') data.artist = handle(String(f.get('artist') || ''))
          if (action === 'logout') data.artist = ''
          if (action === 'remove')
            data.works = data.works.filter((w) => w.artist !== data.artist || w.id !== f.get('id'))
          if (action === 'publish') {
            if (!data.artist || !image) throw Error('Add an artist and an image first.')
            const record = proposal(f)
            const prior = data.works.find((w) => w.org.id === record.org.id)
            if (prior) record.org = prior.org
            const w: Work = {
              ...record,
              id: crypto.randomUUID(),
              artist: data.artist,
              image,
              created: Date.now(),
            }
            data.works.unshift(w)
          }
          store.put(data, 'album')
        } catch (e) {
          reject(e)
          tx.abort()
        }
      }
    }
  })
}
async function hosted(f?: FormData): Promise<Album> {
  const res = await fetch(
    '/api/studio',
    f ? { method: 'POST', body: f, headers: { 'x-happyworld': 'studio' } } : { cache: 'no-store' },
  )
  const result = await res.json()
  if (!res.ok) throw Error(result.error || 'Studio is temporarily unavailable.')
  return result
}
export function useAlbum() {
  const [data, set] = useState<Album | null>(null)
  const [error, report] = useState('')
  const [busy, wait] = useState(false)
  useEffect(() => {
    let live = true
    async function read() {
      try {
        const server = !offline && (await hosted())
        const album = server && !server.local ? server : await local()
        if (live) set(album)
      } catch {
        if (live) report('Could not open your gallery. Check storage permissions and reload.')
      }
    }
    read()
    window.addEventListener('pageshow', read)
    return () => {
      live = false
      window.removeEventListener('pageshow', read)
    }
  }, [])
  const send = useCallback(
    async (action: string, f = new FormData()) => {
      if (!data || busy) return
      f.set('action', action)
      wait(true)
      report('')
      try {
        const album = data.local ? await local(f) : await hosted(f)
        set(album)
        return album
      } catch (e) {
        report(e instanceof Error ? e.message : 'Try again.')
      } finally {
        wait(false)
      }
    },
    [data, busy],
  )
  return { data, error, busy, send, report }
}
