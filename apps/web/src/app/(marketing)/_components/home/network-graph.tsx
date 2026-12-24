'use client';

import { useState } from 'react';
import { cn } from '@vunvault/lib';
import '../../_styles/home-mid.css';

/**
 * Network Mapping — the ecosystem band's illustrative discovery panel.
 *
 * The previous static "selected node" artwork becomes an explicitly
 * illustrative, interactive node graph: six example assets (the same six the
 * hero map labels) linked by patrol paths. Selecting a node (real buttons,
 * `aria-pressed`, full keyboard support) highlights its links and updates the
 * footer readout. Nothing here claims to describe real customer
 * infrastructure — the "Auto-Discovered" status line keeps its demonstration
 * meaning, exactly as before.
 *
 * Test contract preserved: the footer renders
 * `Selected Node: <strong>Core-K8s</strong>` in the default state and the
 * `Auto-Discovered` emerald status, byte-for-byte the strings the page tests
 * pin.
 */

interface GraphNode {
  id: string;
  /** Label on the map and selector chips (matches the hero map's spelling). */
  label: string;
  /** Label in the footer readout (the hyphenated spelling the page test pins). */
  footLabel: string;
  x: number;
  y: number;
  tier: 'edge' | 'data';
}

// Coordinates mirror the hero's fallback map (900×420 scaled into 320×150).
// Node spellings mirror the original artwork: the map wrote `Core K8s`, the
// footer readout wrote `Core-K8s` — both are kept verbatim so the page test's
// `getByText('Core-K8s')` still finds exactly one element.
const NODES: readonly GraphNode[] = [
  { id: 'api-gateway', label: 'API Gateway', footLabel: 'API Gateway', x: 53, y: 32, tier: 'edge' },
  { id: 'core-k8s', label: 'Core K8s', footLabel: 'Core-K8s', x: 117, y: 54, tier: 'edge' },
  { id: 'identity', label: 'Identity', footLabel: 'Identity', x: 185, y: 29, tier: 'edge' },
  { id: 'edge-cdn', label: 'Edge CDN', footLabel: 'Edge CDN', x: 264, y: 50, tier: 'edge' },
  { id: 'db-replica', label: 'DB Replica', footLabel: 'DB Replica', x: 107, y: 107, tier: 'data' },
  {
    id: 'backup-vault',
    label: 'Backup Vault',
    footLabel: 'Backup Vault',
    x: 220,
    y: 114,
    tier: 'data',
  },
];

const LINKS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [0, 4],
  [1, 4],
  [2, 5],
  [4, 5],
  [3, 5],
];

const DEFAULT_NODE_ID = 'core-k8s';

function isLinkActive(link: readonly [number, number], selectedId: string): boolean {
  const selectedIndex = NODES.findIndex((node) => node.id === selectedId);
  return link[0] === selectedIndex || link[1] === selectedIndex;
}

export function NetworkGraph() {
  const [selected, setSelected] = useState(DEFAULT_NODE_ID);
  const selectedNode = NODES.find((node) => node.id === selected) ?? NODES[1];

  return (
    <div className="my-6 rounded-2xl bg-neutral-950/90 p-4 border border-neutral-800 shadow-inner relative overflow-hidden min-h-[260px]">
      <div
        className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] opacity-30"
        aria-hidden="true"
      />
      <div className="vv-ng-map relative" aria-hidden="true">
        <svg viewBox="0 0 320 150" role="presentation">
          <g className="vv-ng-links">
            {LINKS.map((link, index) => {
              const a = NODES[link[0]];
              const b = NODES[link[1]];
              if (a === undefined || b === undefined) return null;
              return (
                <line
                  key={`link-${index}`}
                  className={cn('vv-ng-link', isLinkActive(link, selected) && 'is-active')}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                />
              );
            })}
          </g>
          {NODES.map((node) => (
            <g
              key={node.id}
              className={cn(
                'vv-ng-node',
                node.tier === 'data' && 'vv-ng-node--data',
                node.id === selected && 'is-selected',
              )}
            >
              <circle cx={node.x} cy={node.y} r={13} className="vv-ng-halo" />
              <circle cx={node.x} cy={node.y} r={5.5} className="vv-ng-core" />
              <text x={node.x} y={node.y - 18} textAnchor="middle" className="vv-ng-label">
                {node.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div
        className="vv-ng-select relative"
        role="group"
        aria-label="Select an example network node to inspect"
      >
        {NODES.map((node) => {
          const isSelected = node.id === selected;
          return (
            <button
              key={node.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelected(node.id)}
              className={cn('vv-ng-chip', isSelected && 'is-active')}
            >
              {node.label}
            </button>
          );
        })}
      </div>

      <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[10px] text-neutral-400 bg-neutral-900/90 px-2.5 py-1 rounded border border-neutral-800 vv-ng-foot">
        <span>
          Selected Node: <strong className="text-cyan-400">{selectedNode?.footLabel}</strong>
        </span>
        <span className="text-emerald-400">Auto-Discovered</span>
      </div>
    </div>
  );
}
