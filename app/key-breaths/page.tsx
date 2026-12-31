import { study } from '../../src/mentalphysics'
import './key-breaths.css'

export const metadata = {
  title: 'Key Breaths — HappyWorld',
  description:
    'Eight living WebGL mandalas of Dingle’s key breaths. Each artwork is stored fully on-chain on Midnight.',
}

export default function KeyBreathsPage() {
  return (
    <main className="kbPage">
      <div className="kbHead">
        <p className="kbKicker">HappyWorld collection</p>
        <h1>Key Breaths</h1>
        <p>
          Eight self-contained WebGL artworks, one for each key breath. The complete HTML of every
          piece is stored in Midnight contract state, not on IPFS or an external URL.
        </p>
        <p className="kbNote">
          Open a piece to view the living mandala. The gallery reads the committed files; the same
          bytes are what the collection writes on-chain.
        </p>
        <a href="/soul">Back to Soul</a>
      </div>
      <ol className="kbGrid">
        {study.map((lesson, index) => {
          const id = index + 1
          return (
            <li key={lesson.theme}>
              <a href={`/key-breaths/key-${id}.html`} target="_blank" rel="noreferrer">
                <iframe
                  title={`Key ${id}: ${lesson.theme}`}
                  src={`/key-breaths/key-${id}.html`}
                  loading="lazy"
                />
                <span>
                  Key {id} · {lesson.theme}
                </span>
              </a>
            </li>
          )
        })}
      </ol>
    </main>
  )
}
