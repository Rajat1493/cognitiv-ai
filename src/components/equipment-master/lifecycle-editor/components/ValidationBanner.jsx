// =============================================================================
// ValidationBanner — sticky live warnings list (Story #1B AC5).
// Each row deep-links to the relevant panel + target.
// =============================================================================
import React, { useState } from 'react';
import './ValidationBanner.scss';

const SEVERITY_RANK = { error: 0, warning: 1, info: 2 };

export default function ValidationBanner({ warnings, onJump }) {
  const [collapsed, setCollapsed] = useState(false);
  const [filter, setFilter] = useState('all'); // all | errors | warnings | info

  if (!warnings || warnings.length === 0) {
    return (
      <div className="lf-banner lf-banner--clean">
        <span className="lf-banner__dot lf-banner__dot--ok" />
        Looking good — no validation issues.
      </div>
    );
  }

  const errors   = warnings.filter((w) => w.severity === 'error');
  const warns    = warnings.filter((w) => w.severity === 'warning');
  const infos    = warnings.filter((w) => w.severity === 'info');

  const visible = (
    filter === 'errors'   ? errors :
    filter === 'warnings' ? warns  :
    filter === 'info'     ? infos  :
    [...errors, ...warns, ...infos]
  ).slice().sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);

  const overallTone = errors.length ? 'error' : warns.length ? 'warning' : 'info';

  return (
    <section className={`lf-banner lf-banner--${overallTone}`}>
      <header className="lf-banner__header">
        <button
          className="lf-banner__toggle lf-btn-reset"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
        >
          <span className={`lf-banner__caret ${collapsed ? 'is-collapsed' : ''}`}>▾</span>
          <span className="lf-banner__heading">
            {errors.length > 0 && <span className="lf-banner__count is-error">{errors.length} blocking</span>}
            {warns.length  > 0 && <span className="lf-banner__count is-warn">{warns.length} advisory</span>}
            {infos.length  > 0 && <span className="lf-banner__count is-info">{infos.length} info</span>}
          </span>
          <span className="lf-banner__sub">
            Server is the publish-time authority — issues marked <em>blocking</em> will prevent publish.
          </span>
        </button>

        {!collapsed && (
          <div className="lf-banner__filters" role="tablist">
            {['all', 'errors', 'warnings', 'info'].map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                className={`lf-banner__filter ${filter === f ? 'is-active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        )}
      </header>

      {!collapsed && (
        <ul className="lf-banner__list">
          {visible.map((w) => (
            <li key={w.id} className={`lf-banner__row is-${w.severity}`}>
              <span className="lf-banner__sev">
                {w.severity === 'error' ? '✕' : w.severity === 'warning' ? '!' : 'i'}
              </span>
              <span className="lf-banner__msg">{w.message}</span>
              {w.target != null && (
                <button
                  className="lf-banner__jump lf-btn-reset"
                  onClick={() => onJump?.(w.panel, w.target)}
                >
                  Go to {w.panel} →
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
