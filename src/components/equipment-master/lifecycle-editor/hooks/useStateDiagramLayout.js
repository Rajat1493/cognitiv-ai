// =============================================================================
// useStateDiagramLayout — wraps dagre to compute node positions and edge
// polylines for the state diagram modal (Story #1E).
//
// Returns:
//   {
//     nodes: [{id, label, x, y, width, height, isInitial, isOrphan, isDeadEnd}],
//     edges: [{id, label, points: [{x,y},…], dashed, broken}],
//     width, height
//   }
//
// Requires `dagre` to be available. In a real project: `import dagre from 'dagre'`.
// In the browser demo it's loaded as a global via CDN.
// =============================================================================
import { useMemo } from 'react';
import dagre from 'dagre';

const NODE_W = 180;
const NODE_H = 56;
const RANK_SEP = 80;
const NODE_SEP = 40;

export function useStateDiagramLayout(payload, { rankdir = 'LR' } = {}) {
  return useMemo(() => {
    if (!dagre) return { nodes: [], edges: [], width: 0, height: 0, missing: true };

    const states      = payload?.states       || [];
    const transitions = payload?.transitions  || [];
    const properties  = payload?.properties   || [];
    const stateSet    = new Set(states.map((s) => s.state_code));

    const referenced = new Set();
    const entered    = new Set();
    const exited     = new Set();
    transitions.forEach((t) => {
      (t.from_states || []).forEach((s) => { referenced.add(s); exited.add(s); });
      if (t.to_state) { referenced.add(t.to_state); entered.add(t.to_state); }
      if (t.expiry?.enabled && t.expiry.expires_to) { referenced.add(t.expiry.expires_to); entered.add(t.expiry.expires_to); }
    });

    const g = new dagre.graphlib.Graph({ multigraph: true });
    g.setGraph({ rankdir, ranksep: RANK_SEP, nodesep: NODE_SEP, marginx: 24, marginy: 24 });
    g.setDefaultEdgeLabel(() => ({}));

    // Add a hidden anchor node connected to the initial state so dagre ranks it first
    const initialState = states.find((s) => s.is_initial);
    if (initialState) {
      g.setNode('__start__', { width: 1, height: 1, label: '', isAnchor: true });
      g.setEdge('__start__', initialState.state_code, { label: '', dashed: false, edgeId: '__start_edge__' }, '__start_edge__');
    }

    states.forEach((s) => {
      g.setNode(s.state_code, {
        width: NODE_W,
        height: NODE_H,
        label: s.display_name || s.state_code,
        isInitial: !!s.is_initial,
        isTerminal: !!s.is_terminal,
        isOrphan: transitions.length > 0 && !referenced.has(s.state_code),
        isDeadEnd: !s.is_terminal && entered.has(s.state_code) && !exited.has(s.state_code),
      });
    });

    const edges = [];
    transitions.forEach((t) => {
      const edgeLabel = t.display_name || t.name;
      (t.from_states || []).forEach((from, i) => {
        if (!stateSet.has(from) || !stateSet.has(t.to_state)) {
          edges.push({ id: `${t.name}_${from}_${t.to_state}_${i}`, broken: true, label: edgeLabel, dashed: false });
          return;
        }
        const id = `${t.name}__${from}__${t.to_state}__${i}`;
        g.setEdge(from, t.to_state, { label: edgeLabel, dashed: false, edgeId: id }, id);
      });

      if (t.expiry?.enabled && t.to_state && t.expiry.expires_to && stateSet.has(t.to_state) && stateSet.has(t.expiry.expires_to)) {
        let expLabel;
        const unit = t.expiry.duration_unit || 'minutes';
        if (t.expiry.duration_source === 'fixed') {
          expLabel = `expires (${t.expiry.duration_value ?? '?'} ${unit})`;
        } else {
          expLabel = `expires (per ${t.expiry.property_code || '?'})`;
        }
        const id = `${t.name}__exp__${t.to_state}__${t.expiry.expires_to}`;
        g.setEdge(t.to_state, t.expiry.expires_to, { label: expLabel, dashed: true, edgeId: id }, id);
      }
    });

    try {
      dagre.layout(g);
    } catch (e) {
      return { nodes: [], edges: [], width: 0, height: 0, error: e.message };
    }

    const nodes = g.nodes()
      .filter((id) => id !== '__start__')
      .map((id) => {
      const n = g.node(id);
      return {
        id,
        label: n.label,
        x: n.x - n.width / 2,
        y: n.y - n.height / 2,
        width: n.width,
        height: n.height,
        isInitial: n.isInitial,
        isTerminal: n.isTerminal,
        isOrphan: n.isOrphan,
        isDeadEnd: n.isDeadEnd,
      };
    });

    const layoutEdges = g.edges()
      .filter((e) => e.v !== '__start__' && e.w !== '__start__')
      .map((e) => {
      const ed = g.edge(e);
      return {
        id: e.name || `${e.v}_${e.w}`,
        from: e.v,
        to: e.w,
        label: ed.label,
        dashed: !!ed.dashed,
        points: ed.points || [],
        broken: false,
      };
    }).concat(edges.filter((e) => e.broken));

    const graphSize = g.graph();
    return {
      nodes,
      edges: layoutEdges,
      width: graphSize.width || 600,
      height: graphSize.height || 400,
      missing: false,
      properties,
    };
  }, [payload, rankdir]);
}
