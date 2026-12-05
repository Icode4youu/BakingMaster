import { useProgress } from '../context/ProgressContext'
import { products } from '../data/products'

// Knead-to-Know: recipes & techniques students must read before Level 1.
// Content comes from the BakeMaster module document.

const techniques = [
  { name: 'Kneading', note: 'Working the dough by pressing and folding until smooth and elastic.' },
  { name: 'Proofing', note: 'Letting yeast dough rest so it rises and doubles in size.' },
  { name: 'Creaming', note: 'Beating butter and sugar together until light and fluffy.' },
  { name: 'Folding', note: 'Gently mixing ingredients to keep the air inside the batter.' },
  { name: 'Sifting', note: 'Passing dry ingredients through a sieve to remove lumps and add air.' },
]

const tools = [
  { name: 'Mixing bowl', note: 'Where ingredients are combined.' },
  { name: 'Measuring cups & spoons', note: 'For accurate amounts — baking is science.' },
  { name: 'Whisk / wooden spoon', note: 'For beating, creaming, and mixing.' },
  { name: 'Kitchen scale', note: 'For weighing flour, sugar, and dough portions.' },
  { name: 'Baking sheet / pans', note: 'Greased or lined so nothing sticks.' },
  { name: 'Wire rack', note: 'Cools baked goods evenly after the oven.' },
]

export default function StudyGuide() {
  const { studyDone, completeStudy } = useProgress()

  return (
    <div className="page lesson">
      <a href="#/" className="back-link">← Dashboard</a>
      <header className="lesson-header">
        <span className="lesson-num">🥣 Knead-to-Know · Learning Module</span>
        <h1>Procedures &amp; Ingredients</h1>
        <p className="page-sub">
          Read each recipe carefully — the challenges unlock once you've finished studying.
        </p>
        {studyDone && <span className="done-chip">✓ Completed</span>}
      </header>

      <section className="lesson-block">
        <h2>Baking basics</h2>
        <p>
          <strong>Baking</strong> is cooking food with dry, even heat — usually in an oven. Unlike
          regular cooking, baking is a <strong>science</strong>: every ingredient and every gram
          matters, so always measure carefully and follow the steps in order.
        </p>
      </section>

      <section className="lesson-block">
        <h2>Key techniques</h2>
        <ul className="materials-list">
          {techniques.map((t) => (
            <li key={t.name}>
              <strong>{t.name}</strong> — {t.note}
            </li>
          ))}
        </ul>
      </section>

      <section className="lesson-block">
        <h2>Baking tools</h2>
        <ul className="materials-list">
          {tools.map((t) => (
            <li key={t.name}>
              <strong>{t.name}</strong> — {t.note}
            </li>
          ))}
        </ul>
      </section>

      {products.map((p) => (
        <section key={p.id} className="lesson-block recipe-block">
          <h2>
            {p.emoji} {p.name}
          </h2>
          <p className="muted">{p.tagline}</p>
          <div className="recipe-cols">
            <div>
              <h3>Ingredients</h3>
              <table className="recipe-table">
                <tbody>
                  {p.ingredients.map((i) => (
                    <tr key={i.name}>
                      <td>{i.name}</td>
                      <td className="recipe-amount">{i.amount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3>Procedure</h3>
              <ol className="steps-list">
                {p.steps.map((s, i) => (
                  <li key={i}>
                    <span className="step-num">{i + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      ))}

      <nav className="lesson-nav">
        {studyDone ? (
          <a className="btn primary" href="#/level/1">Go to Level 1 →</a>
        ) : (
          <button
            className="btn primary"
            onClick={() => {
              completeStudy()
              window.location.hash = '#/level/1'
            }}
          >
            I've finished reading — unlock Level 1
          </button>
        )}
      </nav>
    </div>
  )
}
