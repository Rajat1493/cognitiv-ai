// =============================================================================
// StateDiagramModal — Story #1E. Read-only SVG, dagre auto-layout.
// =============================================================================
import React, { useEffect, useRef, useState } from 'react';
import { useStateDiagramLayout } from '../hooks/useStateDiagramLayout.js';
import './StateDiagramModal.scss';

export default function StateDiagramModal({ open, payload, onClose }) {
  const [rankdir, setRankdir] = useState('LR');
  const containerRef = useRef(null);
  const svgRef = useRef(null);

  const layout = useStateDiagramLayout(payload, { rankdir });

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Always fit SVG to container
  useEffect(() => {
    if (!open || !svgRef.current || !containerRef.current) return;
    const svg = svgRef.current;
    // Add padding around the diagram for START arrow and TERMINAL labels
    const pad = 40;
    // Use requestAnimationFrame to ensure the SVG is in the DOM
    const raf = requestAnimationFrame(() => {
      svg.setAttribute('viewBox', `${-pad} ${-pad} ${layout.width + pad * 2} ${layout.height + pad * 2}`);
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', '100%');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    });
    return () => cancelAnimationFrame(raf);
  }, [open, rankdir, layout.width, layout.height, layout.nodes.length]);

  if (!open) return null;

  const states = payload?.states || [];
  const noStates = states.length === 0;
  const noInitial = states.length > 0 && !states.some((s) => s.is_initial);
  const multipleInitial = states.filter((s) => s.is_initial).length > 1;

  return (
    <div className="lf-modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="lf-diagram" role="dialog" aria-modal="true" aria-label="State diagram">
        <header className="lf-diagram__head">
          <div>
            <h3 className="lf-diagram__title">State diagram</h3>
            <p className="lf-diagram__sub">Read-only visualization. Dashed arrows indicate expiry transitions.</p>
          </div>
          <div className="lf-diagram__tools">
            <div className="lf-diagram__direction">
              <button
                className={`lf-diagram__dir-btn ${rankdir === 'LR' ? 'is-active' : ''}`}
                onClick={() => setRankdir('LR')}
                title="Left to right"
              >→</button>
              <button
                className={`lf-diagram__dir-btn ${rankdir === 'TB' ? 'is-active' : ''}`}
                onClick={() => setRankdir('TB')}
                title="Top to bottom"
              >↓</button>
            </div>
            <button className="lf-btn lf-btn--ghost lf-btn--sm" onClick={onClose} aria-label="Close">×</button>
          </div>
        </header>

        {(noInitial || multipleInitial) && (
          <div className="lf-diagram__overlay-banner">
            {noInitial && 'No initial state is set. New equipment instances will not have a starting state until you mark one.'}
            {multipleInitial && 'Multiple states are marked as initial. Exactly one is allowed.'}
          </div>
        )}

        <div className="lf-diagram__legend">
          <span className="lf-diagram__legend-item"><span className="lf-diagram__swatch lf-diagram__swatch--initial" /> Initial state</span>
          <span className="lf-diagram__legend-item"><span className="lf-diagram__swatch lf-diagram__swatch--terminal" /> Terminal state</span>
          <span className="lf-diagram__legend-item"><svg width="36" height="12"><line x1="2" y1="6" x2="34" y2="6" stroke="#008aad" strokeWidth="2" /></svg> Transition</span>
          <span className="lf-diagram__legend-item"><svg width="36" height="12"><line x1="2" y1="6" x2="34" y2="6" stroke="#b57a00" strokeWidth="2" strokeDasharray="4 4" /></svg> Expiry</span>
          <span className="lf-diagram__legend-item"><span className="lf-diagram__swatch lf-diagram__swatch--orphan" /> Orphan</span>
          <span className="lf-diagram__legend-item"><span className="lf-diagram__swatch lf-diagram__swatch--deadend" /> Dead-end</span>
        </div>

        <div className="lf-diagram__content">
        <div className="lf-diagram__canvas" ref={containerRef}>
          {noStates ? (
            <div className="lf-diagram__empty">
              <div className="lf-diagram__empty-icon">◇</div>
              <h4>Add states and transitions in the editor,</h4>
              <p>then come back to see your lifecycle as a diagram.</p>
            </div>
          ) : layout.missing ? (
            <div className="lf-diagram__empty">
              <h4>Diagram engine not available</h4>
              <p><code>dagre</code> failed to load. Add it to your dependencies.</p>
            </div>
          ) : (
            <svg ref={svgRef} role="img" aria-label="Lifecycle state diagram" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <marker id="lf-arrow"      viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#008aad" />
                </marker>
                <marker id="lf-arrow-exp"  viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#b57a00" />
                </marker>
                <marker id="lf-arrow-start" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#16a34a" />
                </marker>
              </defs>

              {/* Edges */}
              {layout.edges.filter((e) => !e.broken).map((e) => {
                const d = (e.points || []).map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                const mid = e.points?.[Math.floor((e.points.length - 1) / 2)] || { x: 0, y: 0 };
                return (
                  <g key={e.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={e.dashed ? '#b57a00' : '#008aad'}
                      strokeWidth="1.5"
                      strokeDasharray={e.dashed ? '5 4' : 'none'}
                      markerEnd={e.dashed ? 'url(#lf-arrow-exp)' : 'url(#lf-arrow)'}
                    />
                    <rect
                      x={mid.x - (e.label.length * 3.4 + 8)}
                      y={mid.y - 9}
                      width={e.label.length * 3.4 * 2 + 16}
                      height={16}
                      rx={8}
                      fill="#ffffff"
                      stroke={e.dashed ? '#fff5d6' : '#d4f1f8'}
                    />
                    <text
                      x={mid.x}
                      y={mid.y + 3}
                      fontSize="10"
                      fontFamily="ui-monospace, monospace"
                      textAnchor="middle"
                      fill={e.dashed ? '#b57a00' : '#034666'}
                    >{e.label}</text>
                  </g>
                );
              })}

              {/* Nodes */}
              {layout.nodes.map((n) => (
                <g key={n.id} aria-label={`${n.label} (${n.id})`}>
                  {n.isInitial && (
                    <g>
                      <line x1={n.x + n.width / 2} y1={n.y - 22} x2={n.x + n.width / 2} y2={n.y - 4} stroke="#16a34a" strokeWidth="2" markerEnd="url(#lf-arrow-start)" />
                      <text x={n.x + n.width / 2} y={n.y - 26} textAnchor="middle" fontSize="9" fontWeight="700" fill="#16a34a">START</text>
                    </g>
                  )}
                  <rect
                    x={n.x}
                    y={n.y}
                    width={n.width}
                    height={n.height}
                    rx={12}
                    fill={n.isInitial ? '#dcfce7' : n.isTerminal ? '#fef2f2' : n.isOrphan ? 'transparent' : '#ffffff'}
                    stroke={n.isInitial ? '#16a34a' : n.isTerminal ? '#991b1b' : n.isOrphan ? '#9e9e9e' : '#008aad'}
                    strokeWidth={n.isInitial || n.isTerminal ? 2.5 : 1.5}
                    strokeDasharray={n.isOrphan ? '5 4' : 'none'}
                  />
                  <text
                    x={n.x + n.width / 2}
                    y={n.y + n.height / 2 + (n.isTerminal ? 1 : 5)}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="600"
                    fill={n.isInitial ? '#16a34a' : n.isTerminal ? '#991b1b' : '#2d2d2d'}
                  >{n.label}</text>
                  {n.isTerminal && (
                    <text x={n.x + n.width / 2} y={n.y + n.height / 2 + 16} textAnchor="middle" fontSize="9" fill="#991b1b" fontWeight="600">TERMINAL</text>
                  )}
                  {n.isOrphan && (
                    <text x={n.x + n.width / 2} y={n.y + n.height + 14} textAnchor="middle" fontSize="9" fill="#6f6f6f" fontStyle="italic">Orphan</text>
                  )}
                  {n.isDeadEnd && (
                    <g>
                      <circle cx={n.x + n.width - 8} cy={n.y + 8} r={8} fill="#fff5d6" stroke="#b57a00" />
                      <text x={n.x + n.width - 8} y={n.y + 11} textAnchor="middle" fontSize="10" fontWeight="800" fill="#b57a00">!</text>
                    </g>
                  )}
                </g>
              ))}

              {/* Broken edges (transitions referencing unknown states) */}
              {layout.edges.filter((e) => e.broken).map((e, i) => (
                <text key={`broken-${i}`} x={20} y={20 + i * 16} fontSize="11" fill="#d64545">⚠ Broken: {e.label}</text>
              ))}
            </svg>
          )}
        </div>

        {/* Properties side panel */}
        {(layout.properties || []).length > 0 && (
          <aside className="lf-diagram__props-panel">
            <h4 className="lf-diagram__props-title">Equipment Properties ({layout.properties.length})</h4>
            <ul className="lf-diagram__props-list">
              {layout.properties.map((p) => (
                <li key={p.property_code} className="lf-diagram__props-item">
                  <span className="lf-diagram__props-name">{p.display_name || p.property_code}</span>
                  <span className="lf-diagram__props-type">{p.data_type}</span>
                  {p.is_required && <span className="lf-diagram__props-badge">Required</span>}
                </li>
              ))}
            </ul>
          </aside>
        )}
        </div>
      </div>
    </div>
  );
}
