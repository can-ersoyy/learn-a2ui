import React, {useState} from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Boxes,
  Check,
  Copy,
  Database,
  Radio,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  BASIC_CATALOG_NAMES,
  CUSTOM_CATALOG_DOCS,
  SEVENT_CATALOG_ID,
} from '../a2ui/catalog';
import type {WireLogEntry} from '../domain/types';

type InspectorTab = 'wire' | 'data' | 'catalog' | 'compare';

interface ProtocolInspectorProps {
  wireLogs: WireLogEntry[];
  dataModelSnapshot: Record<string, unknown>;
  activeSurfaceId: string | null;
  capabilities: unknown;
  onClearLogs: () => void;
  onTestSecurityGuardrail: () => void;
}

export const ProtocolInspector: React.FC<ProtocolInspectorProps> = ({
  wireLogs,
  dataModelSnapshot,
  activeSurfaceId,
  capabilities,
  onClearLogs,
  onTestSecurityGuardrail,
}) => {
  const [tab, setTab] = useState<InspectorTab>('wire');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => ({...prev, [id]: !prev[id]}));
  };

  const handleCopy = async (id: string, payload: unknown) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1400);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <aside className="inspector-panel" aria-label="A2UI v1.0 Protocol Inspector">
      <div className="inspector-head">
        <div>
          <div className="inspector-eyebrow">A2UI v1.0 Protocol Workbench</div>
          <div className="inspector-sub">
            {activeSurfaceId ? (
              <>
                Active surface: <code>{activeSurfaceId}</code>
              </>
            ) : (
              'No active surface yet — submit a trip to start streaming'
            )}
          </div>
        </div>
        <button
          type="button"
          className="guardrail-btn"
          onClick={onTestSecurityGuardrail}
          title="Attempt to inject an unlisted component / illegal parent into MessageProcessor"
        >
          <ShieldAlert size={13} />
          <span>Test Guardrail</span>
        </button>
      </div>

      <div className="inspector-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'wire'}
          className={`inspector-tab ${tab === 'wire' ? 'is-active' : ''}`}
          onClick={() => setTab('wire')}
        >
          <Radio size={13} />
          <span>Wire Stream ({wireLogs.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'data'}
          className={`inspector-tab ${tab === 'data' ? 'is-active' : ''}`}
          onClick={() => setTab('data')}
        >
          <Database size={13} />
          <span>Data Model</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'catalog'}
          className={`inspector-tab ${tab === 'catalog' ? 'is-active' : ''}`}
          onClick={() => setTab('catalog')}
        >
          <Boxes size={13} />
          <span>Catalog</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'compare'}
          className={`inspector-tab ${tab === 'compare' ? 'is-active' : ''}`}
          onClick={() => setTab('compare')}
        >
          <BookOpen size={13} />
          <span>vs Sevent</span>
        </button>
      </div>

      <div className="inspector-body">
        {tab === 'wire' && (
          <div className="wire-tab">
            <div className="wire-toolbar">
              <span className="wire-legend">
                <span className="dot dot-in" /> Agent → Renderer
                <span className="dot dot-out" /> Renderer → Agent
              </span>
              {wireLogs.length > 0 && (
                <button type="button" className="wire-clear-btn" onClick={onClearLogs}>
                  <Trash2 size={12} /> Clear
                </button>
              )}
            </div>

            {wireLogs.length === 0 ? (
              <div className="inspector-empty">
                Submit a trip sentence on the left (or click <strong>Test Guardrail</strong>) to
                inspect live A2UI v1.0 JSON envelopes as they flow through{' '}
                <code>MessageProcessor</code>.
              </div>
            ) : (
              <div className="wire-list">
                {wireLogs.map(entry => {
                  const isOpen = Boolean(expandedIds[entry.id]);
                  const timeStr = new Date(entry.timestamp).toLocaleTimeString([], {
                    hour12: false,
                    minute: '2-digit',
                    second: '2-digit',
                  });

                  return (
                    <div
                      key={entry.id}
                      className={`wire-card dir-${entry.direction} kind-${entry.kind}`}
                    >
                      <button
                        type="button"
                        className="wire-card-head"
                        onClick={() => toggleExpand(entry.id)}
                        aria-expanded={isOpen}
                      >
                        <span className="wire-dir-icon" aria-hidden="true">
                          {entry.direction === 'agent_to_renderer' ? (
                            <ArrowDownLeft size={13} />
                          ) : entry.direction === 'renderer_to_agent' ? (
                            <ArrowUpRight size={13} />
                          ) : (
                            <ShieldAlert size={13} />
                          )}
                        </span>
                        <span className={`wire-kind-badge kind-${entry.kind}`}>{entry.kind}</span>
                        <span className="wire-summary">{entry.summary}</span>
                        <span className="wire-time">{timeStr}</span>
                      </button>

                      {isOpen && (
                        <div className="wire-json-wrap">
                          <button
                            type="button"
                            className="wire-copy-btn"
                            onClick={() => handleCopy(entry.id, entry.payload)}
                          >
                            {copiedId === entry.id ? <Check size={12} /> : <Copy size={12} />}
                            <span>{copiedId === entry.id ? 'Copied' : 'Copy'}</span>
                          </button>
                          <pre className="wire-json">
                            {JSON.stringify(entry.payload, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'data' && (
          <div className="data-tab">
            <p className="inspector-note">
              Live snapshot of the active A2UI surface&apos;s <code>DataModel</code>. Click chips,
              drag the slider, or toggle switches in the app to watch two-way <code>@path</code>{' '}
              bindings mutate in real time.
            </p>
            <pre className="data-json">
              {JSON.stringify(dataModelSnapshot, null, 2)}
            </pre>
          </div>
        )}

        {tab === 'catalog' && (
          <div className="catalog-tab">
            <div className="catalog-id-box">
              <span className="catalog-id-label">Catalog ID (v1.0)</span>
              <code>{SEVENT_CATALOG_ID}</code>
            </div>

            <h3 className="catalog-section-title">
              Custom Sevent Components ({CUSTOM_CATALOG_DOCS.length})
            </h3>
            <div className="catalog-list">
              {CUSTOM_CATALOG_DOCS.map(item => (
                <div key={item.name} className="catalog-item">
                  <div className="catalog-item-top">
                    <code className="catalog-comp-name">{item.name}</code>
                    {item.binding && <span className="catalog-binding-tag">{item.binding}</span>}
                  </div>
                  <p className="catalog-item-role">{item.role}</p>
                  {(item.allowedParents || item.allowedChildren) && (
                    <div className="catalog-constraints">
                      {item.allowedParents && (
                        <span>
                          parents: <code>{item.allowedParents.join(', ')}</code>
                        </span>
                      )}
                      {item.allowedChildren && (
                        <span>
                          children: <code>{item.allowedChildren.join(', ')}</code>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <h3 className="catalog-section-title">
              Included A2UI Basic Catalog ({BASIC_CATALOG_NAMES.length})
            </h3>
            <div className="basic-pill-wrap">
              {BASIC_CATALOG_NAMES.map(name => (
                <code key={name} className="basic-pill">
                  {name}
                </code>
              ))}
            </div>

            <details className="capabilities-details">
              <summary>Renderer Capabilities Handshake JSON</summary>
              <pre className="wire-json">{JSON.stringify(capabilities, null, 2)}</pre>
            </details>
          </div>
        )}

        {tab === 'compare' && (
          <div className="compare-tab">
            <p className="inspector-note">
              How <strong>learn-a2ui</strong> reimagines <code>feelinLit/sevent</code> using
              Google&apos;s <strong>A2UI v1.0</strong> open protocol instead of{' '}
              <code>@json-render/core</code>:
            </p>
            <div className="compare-grid">
              <div className="compare-card">
                <h4>1. Standardized Envelope Protocol</h4>
                <p>
                  Instead of framework-specific JSON patches, the agent emits typed A2UI v1.0
                  messages: <code>createSurface</code>, <code>updateDataModel</code>,{' '}
                  <code>updateComponents</code>, and <code>deleteSurface</code>. The exact same
                  stream can render natively in React, Angular, Lit, Flutter, SwiftUI, or Jetpack
                  Compose.
                </p>
              </div>
              <div className="compare-card">
                <h4>2. Separation of Layout &amp; State</h4>
                <p>
                  Notice Step 3 (Digital Key): sliding to unlock sends an A2UI{' '}
                  <code>action</code> to the agent, and the agent responds with a single{' '}
                  <code>updateDataModel</code> at <code>/booking</code> — updating the car color and
                  key pass reactively without re-sending any component definitions.
                </p>
              </div>
              <div className="compare-card">
                <h4>3. Catalog Guardrails &amp; Composition Rules</h4>
                <p>
                  Every component is validated by Zod schemas plus A2UI v1.0{' '}
                  <code>allowedParents</code> / <code>allowedChildren</code> rules. Click{' '}
                  <strong>Test Guardrail</strong> above to watch <code>MessageProcessor</code>{' '}
                  reject an unlisted component before it can touch the DOM.
                </p>
              </div>
              <div className="compare-card">
                <h4>4. Same Deterministic Pricing Boundary</h4>
                <p>
                  Keeping Sevent&apos;s best architectural rule: the agent only selects fleet,
                  cover, and extra IDs. <code>RentalOptionCard</code> reads duration via{' '}
                  <code>@path</code> from the surface DataModel and computes every euro locally.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
