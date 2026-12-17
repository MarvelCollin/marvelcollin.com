import { useState } from 'react';

const LEVELS = [
  { label: '16 bit', solved: [22, 36, 12, 28], finding: 'At full precision, distillation lifts the tuned model from 22 solved problems to 36.' },
  { label: '8 bit', solved: [24, 32.5, 11, 31], finding: 'At 8 bits the gain survives. The distilled models still lead by a wide margin.' },
  { label: '4 bit', solved: [21, 20, 6, 7], finding: 'At 4 bits the gain is gone. Distilled and original models score about the same.' },
];

const MODELS = ['Instruct', 'Instruct, distilled', 'Base', 'Base, distilled'];
const TALLEST = 36;

export function Precision() {
  const [level, setLevel] = useState(LEVELS[0]);
  return (
    <figure className="precision" data-rise>
      <div className="precision-levels" role="group" aria-label="Model precision">
        {LEVELS.map((entry) => (
          <button key={entry.label} type="button" aria-pressed={entry === level} onClick={() => setLevel(entry)}>{entry.label}</button>
        ))}
      </div>
      <ul className="bars">
        {MODELS.map((model, i) => (
          <li key={model} data-distilled={i % 2 === 1 || undefined}>
            <span className="bar-track">
              <span className="bar-fill" style={{ height: `${(level.solved[i] / TALLEST) * 100}%` }}>
                <strong>{level.solved[i]}</strong>
              </span>
            </span>
            <span>{model}</span>
          </li>
        ))}
      </ul>
      <figcaption>
        <strong aria-live="polite">{level.finding}</strong>
        <span>Problems solved out of 228, within five tries. Repeated tests show their average.</span>
      </figcaption>
    </figure>
  );
}
