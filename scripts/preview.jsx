// Hash navigation keeps both pages in this document, even over file://.
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import Home from '../app/page'
import Soul from '../app/soul/page'

const root = createRoot(document.getElementById('web'))
const practice = new Set(['#soul', '#breathe', '#stretch', '#reflect', '#store'])
let current
function showPage() {
  const soul = practice.has(location.hash)
  // Normal in-page anchors within Soul must not interrupt a lesson.
  if (current === soul) return
  current = soul
  document.title = soul ? 'Soul — HappyWorld' : 'HappyWorld — Art for Humanity'
  flushSync(() => root.render(soul ? <Soul /> : <Home />))
  document.documentElement.classList.toggle('still', !soul && !!document.querySelector('.world.lite'))
  const section = soul && document.getElementById(location.hash.slice(1))
  window.scrollTo({ top: section ? section.offsetTop : 0, behavior: 'instant' })
}
history.scrollRestoration = 'manual'
window.addEventListener('hashchange', showPage)
showPage()
