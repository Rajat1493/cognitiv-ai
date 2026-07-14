import * as React from 'react';
import './LifecycleStepper.scss';

export default function LifecycleStepper({
  states,
  currentIndex,
  fallback,
}: {
  states: string[];
  currentIndex: number;
  fallback?: boolean;
}) {
  return (
    <div className="bo-lifecycle">
      <div className="bo-lifecycle__label">Lifecycle</div>
      {states.map((state, i) => {
        const active = i === currentIndex;
        const past = i < currentIndex;
        const cls = active ? 'is-active' : past ? 'is-past' : 'is-future';
        return (
          <React.Fragment key={state}>
            <div className={`bo-lifecycle__step ${cls}`}>
              <span className="bo-lifecycle__num">{past ? '✓' : i + 1}</span>
              {state}
            </div>
            {i < states.length - 1 && <span className="bo-lifecycle__arrow">→</span>}
          </React.Fragment>
        );
      })}
      {fallback && <span className="bo-lifecycle__fallback">tenant fallback</span>}
    </div>
  );
}
