import { Button } from '../../components/Button'
import './Landing.css'

const STEPS = [
  { emoji: '🤤', title: 'Crave', text: 'Think about what you want to eat and drink right now.' },
  { emoji: '👆', title: 'Pick', text: 'Choose everything you are craving from the menu.' },
  { emoji: '🍽️', title: 'Arrange', text: 'Set it all out on a table.' },
  { emoji: '💌', title: 'Share', text: 'Send your craving card to your friends.' },
]

export function Landing({ onStart }: { onStart: () => void }) {
  return (
    <main className="landing">
      <section className="landing__hero">
        <p className="landing__eyebrow">What are you craving?</p>
        <h1 className="landing__title" tabIndex={-1} data-screen-focus>
          Pile it on.
          <br />
          <em>Tell your friends.</em>
        </h1>
        <p className="landing__lede">
          Put together everything you want to eat and drink right now, then share it as a card.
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
