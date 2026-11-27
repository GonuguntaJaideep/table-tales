import { Button } from '../../components/Button'
import './Landing.css'

const STEPS = [
  { emoji: '📸', title: 'Snap', text: 'Upload photos of the food you love.' },
  { emoji: '✂️', title: 'Cut out', text: 'Backgrounds vanish in a click.' },
  { emoji: '🍽️', title: 'Arrange', text: 'Set the table exactly how you like.' },
  { emoji: '💌', title: 'Share', text: 'Export a PNG for friends and family.' },
]

export function Landing({ onStart }: { onStart: () => void }) {
  return (
    <main className="landing">
      <section className="landing__hero">
        <p className="landing__eyebrow">A playful virtual meal creator</p>
        <h1 className="landing__title">
          Set the table.
          <br />
          <em>Share the feast.</em>
        </h1>
        <p className="landing__lede">
          Turn your food photos into a beautifully arranged dinner, no kitchen required.
        </p>
        <Button onClick={onStart}>Start creating</Button>
      </section>

      <ol className="landing__steps">
        {STEPS.map((step, i) => (
          <li key={step.title} className="landing__step" style={{ animationDelay: `${i * 80}ms` }}>
            <span className="landing__step-emoji" aria-hidden>{step.emoji}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </main>
  )
}
