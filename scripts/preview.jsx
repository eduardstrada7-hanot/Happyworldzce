// Hash navigation keeps all pages in this document, even over file://.
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import Studio from '../src/Community'
import Finder from '../src/Finder'
import ArtRoom from '../src/ArtRoom'
import Shop from '../src/Shop'
import { getShop } from '../src/catalog'
import { causes } from '../src/causes'
import Home from '../app/page'
import Soul from '../app/soul/page'

const root = createRoot(document.getElementById('web'))
const practice = new Set(['#soul', '#breathe', '#stretch', '#reflect', '#store'])
let current
function showPage() {
  const soul = practice.has(location.hash)
  // Normal in-page anchors within Soul must not interrupt a lesson.
  const hash = location.hash.split('?')[0]
  const studio = hash === '#studio'
  const find = hash === '#find'
  const art = hash === '#art-room'
  const entry = hash.startsWith('#causes/') ? getShop(hash.slice(8).split('/')) : null
  const route =
    studio || find ? location.hash : art ? 'art-room' : entry ? location.hash : soul ? 'soul' : 'home'
  if (current === route) return
  current = route
  document.title = studio
    ? 'Artist Studio — HappyWorld'
    : find
      ? 'Find a charity — HappyWorld'
      : art
        ? 'Art Room — HappyWorld'
        : entry
          ? (entry.org?.name || causes[entry.which].title) + ' — HappyWorld'
          : soul
            ? 'Soul — HappyWorld'
            : 'HappyWorld — Art for Humanity'
  window.scrollTo({ top: 0, behavior: 'instant' })
  flushSync(() =>
    root.render(
      studio ? (
        <Studio key={route} />
      ) : find ? (
        <Finder key={route} />
      ) : art ? (
        <ArtRoom />
      ) : entry ? (
        <Shop key={route} {...entry} />
      ) : soul ? (
        <Soul />
      ) : (
        <Home />
      ),
    ),
  )
  document.documentElement.classList.toggle('still', !soul && !!document.querySelector('.world.lite'))
  const section = soul && document.getElementById(location.hash.slice(1))
  if (!location.hash.startsWith('#gallery/'))
    window.scrollTo({ top: section ? section.offsetTop : 0, behavior: 'instant' })
}
history.scrollRestoration = 'manual'
window.addEventListener('hashchange', showPage)
showPage()
