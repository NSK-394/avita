import type { LatticeNodeId } from '../roles';

export interface TrustLatticeProps {
  activeNode: LatticeNodeId;
  ariaLabel: string;
  labels: {
    issuer: string;
    holder: string;
    verifier: string;
  };
}

/**
 * Geometric trust lattice overlay on the left photograph stage.
 * Highlights the two edges and node ring corresponding to the selected role
 * in gold-light at 0.9 opacity. No continuous pulsing.
 */
export function TrustLattice({ activeNode, ariaLabel, labels }: TrustLatticeProps) {
  const isEdgeActive = (a: LatticeNodeId, b: LatticeNodeId) =>
    activeNode === a || activeNode === b;

  return (
    <svg
      className="av-lattice"
      viewBox="0 0 640 420"
      fill="none"
      aria-label={ariaLabel}
      role="img"
    >
      {/* Subtle peripheral lattice lines */}
      <g stroke="rgb(var(--c-white))" strokeOpacity="0.14" strokeWidth="1">
        <line x1="290" y1="74" x2="365" y2="46" />
        <line x1="560" y1="84" x2="615" y2="145" />
        <line x1="518" y1="215" x2="604" y2="232" />
        <line x1="365" y1="46" x2="462" y2="62" />
      </g>

      {/* Primary trust triangle edges */}
      <line
        x1="340"
        y1="108"
        x2="548"
        y2="88"
        className={isEdgeActive('issuer', 'holder') ? 'av-lattice-edge is-active' : 'av-lattice-edge'}
      />
      <line
        x1="548"
        y1="88"
        x2="486"
        y2="218"
        className={isEdgeActive('holder', 'verifier') ? 'av-lattice-edge is-active' : 'av-lattice-edge'}
      />
      <line
        x1="340"
        y1="108"
        x2="486"
        y2="218"
        className={isEdgeActive('issuer', 'verifier') ? 'av-lattice-edge is-active' : 'av-lattice-edge'}
      />

      {/* Peripheral decorative nodes */}
      <g fill="rgb(var(--c-white))" fillOpacity="0.22">
        <circle cx="290" cy="74" r="2.2" />
        <circle cx="365" cy="46" r="2" />
        <circle cx="462" cy="62" r="2.2" />
        <circle cx="615" cy="145" r="2.2" />
        <circle cx="604" cy="232" r="2" />
      </g>

      {/* Primary three trust nodes */}
      {(
        [
          { id: 'issuer' as const, cx: 340, cy: 108, lx: 340, ly: 91, label: labels.issuer },
          { id: 'holder' as const, cx: 548, cy: 88, lx: 548, ly: 71, label: labels.holder },
          { id: 'verifier' as const, cx: 486, cy: 218, lx: 486, ly: 238, label: labels.verifier },
        ] as const
      ).map((n) => {
        const active = activeNode === n.id;
        return (
          <g key={n.id} className={active ? 'av-lattice-node is-active' : 'av-lattice-node'}>
            <circle
              cx={n.cx}
              cy={n.cy}
              r={active ? 10 : 7}
              strokeWidth={active ? 1.5 : 1}
              fill="none"
            />
            <circle cx={n.cx} cy={n.cy} r={active ? 4 : 2.8} />
            <text
              x={n.lx}
              y={n.ly}
              textAnchor="middle"
              fontSize="10"
              letterSpacing="0.08em"
              fontWeight={active ? 600 : 500}
            >
              {n.label.toUpperCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
