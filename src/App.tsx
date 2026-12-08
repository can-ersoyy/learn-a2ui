import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  MessageProcessor,
  STRICT_VALIDATION,
  effect,
  getValue,
  type ActionPayload,
  type SurfaceModel,
} from '@a2ui/web_core';
import type {AgentToRendererMessage} from '@a2ui/web_core/v1_0';
import {A2uiSurface, MarkdownContext, type ReactCatalogComponent} from '@a2ui/react';
import {renderMarkdown} from '@a2ui/markdown-it';
import {AlertCircle, Loader2} from 'lucide-react';
import {SEVENT_CATALOG_ID, seventRentalCatalog} from './a2ui/catalog';
import {
  generateKeyMessages,
  generateOfferMessages,
  generatePlanMessages,
  generateUnlockMessages,
} from './agent/local-agent';
import {buildA2uiSystemPrompt} from './agent/prompt';
import type {
  AgentMode,
  FlowStage,
  OfferSelection,
  StreamSpeed,
  TripFacts,
  WireLogEntry,
} from './domain/types';
import {StageHeader} from './components/StageHeader';
import {TripComposer} from './components/TripComposer';
import {ProtocolInspector} from './components/ProtocolInspector';
import './a2ui/components.css';

const SPEED_DELAY_MS: Record<StreamSpeed, number> = {
  instant: 0,
  realistic: 180,
  slow: 550,
};

function describeMessage(msg: AgentToRendererMessage): {
  kind: WireLogEntry['kind'];
  surfaceId?: string;
  summary: string;
} {
  if ('createSurface' in msg) {
    return {
      kind: 'createSurface',
      surfaceId: msg.createSurface.surfaceId,
      summary: `Create surface "${msg.createSurface.surfaceId}"`,
    };
  }
  if ('updateDataModel' in msg) {
    return {
      kind: 'updateDataModel',
      surfaceId: msg.updateDataModel.surfaceId,
      summary: `Write ${msg.updateDataModel.path ?? '/'} on "${msg.updateDataModel.surfaceId}"`,
    };
  }
  if ('updateComponents' in msg) {
    const names = msg.updateComponents.components.map(c => `${c.id}:${c.component}`).join(', ');
    return {
      kind: 'updateComponents',
      surfaceId: msg.updateComponents.surfaceId,
      summary: `Patch [${names}]`,
    };
  }
  if ('deleteSurface' in msg) {
    return {
      kind: 'deleteSurface',
      surfaceId: msg.deleteSurface.surfaceId,
      summary: `Delete surface "${msg.deleteSurface.surfaceId}"`,
    };
  }
  return {kind: 'updateComponents', summary: 'A2UI v1.0 message'};
}

function makeLogId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

async function fetchLiveA2uiMessages(
  phase: 'plan' | 'offer',
  userPayload: string,
): Promise<AgentToRendererMessage[] | null> {
  try {
    const res = await fetch('/api/a2ui', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        phase,
        systemPrompt: buildA2uiSystemPrompt(phase),
        userPrompt: userPayload,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {messages?: AgentToRendererMessage[]};
    return Array.isArray(data.messages) && data.messages.length > 0 ? data.messages : null;
  } catch {
    return null;
  }
}

export function App() {
  const [stage, setStage] = useState<FlowStage>('compose');
  const [agentMode, setAgentMode] = useState<AgentMode>('local');
  const [streamSpeed, setStreamSpeed] = useState<StreamSpeed>('realistic');
  const [showInspector, setShowInspector] = useState(true);
  const [isStreaming, setIsStreaming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [wireLogs, setWireLogs] = useState<WireLogEntry[]>([]);
  const [dataModelSnapshot, setDataModelSnapshot] = useState<Record<string, unknown>>({});

  // Cached state for smooth back navigation across A2UI surfaces
  const lastSentenceRef = useRef<string>('');
  const lastTripRef = useRef<TripFacts | null>(null);
  const lastAnswersRef = useRef<Record<string, unknown>>({});
  const streamTokenRef = useRef(0);
  const streamSpeedRef = useRef<StreamSpeed>(streamSpeed);
  const agentModeRef = useRef<AgentMode>(agentMode);

  useEffect(() => {
    streamSpeedRef.current = streamSpeed;
  }, [streamSpeed]);

  useEffect(() => {
    agentModeRef.current = agentMode;
  }, [agentMode]);

  const appendLog = useCallback((entry: Omit<WireLogEntry, 'id' | 'timestamp'>) => {
    setWireLogs(prev => [
      {...entry, id: makeLogId(), timestamp: Date.now()},
      ...prev.slice(0, 120),
    ]);
  }, []);

  // Forward ref to break circular dependency between processor action listener and stream runner
  const actionHandlerRef = useRef<(action: ActionPayload) => void>(() => {});

  const [processor] = useState(() => {
    const dispatch = (action: ActionPayload) => actionHandlerRef.current(action);
    return new MessageProcessor<ReactCatalogComponent>([seventRentalCatalog], dispatch, {
      version: '1.0',
      validationConfig: STRICT_VALIDATION,
    });
  });

  const capabilities = useMemo(
    () => processor.getRendererCapabilities({versions: ['1.0']}),
    [processor],
  );

  const [surfaces, setSurfaces] = useState<SurfaceModel<ReactCatalogComponent>[]>(() =>
    Array.from(processor.model.surfacesMap.values()),
  );

  useEffect(() => {
    const sync = () => setSurfaces(Array.from(processor.model.surfacesMap.values()));
    const subCreated = processor.onSurfaceCreated(sync);
    const subDeleted = processor.onSurfaceDeleted(sync);
    return () => {
      subCreated.unsubscribe();
      subDeleted.unsubscribe();
    };
  }, [processor]);

  const activeSurface = surfaces[surfaces.length - 1] ?? null;

  // Reactively mirror the active surface's A2UI DataModel into the Protocol Inspector
  useEffect(() => {
    if (!activeSurface) return;

    const rootSignal = activeSurface.dataModel.getSignal<Record<string, unknown>>('/');
    const stop = effect(() => {
      const val = getValue(rootSignal);
      const clone = val ? (JSON.parse(JSON.stringify(val)) as Record<string, unknown>) : {};
      setDataModelSnapshot(clone);
    });
    return () => stop();
  }, [activeSurface]);

  const visibleDataModel = activeSurface ? dataModelSnapshot : {};

  const deleteAllSurfaces = useCallback(() => {
    const existing = Array.from(processor.model.surfacesMap.keys());
    for (const surfaceId of existing) {
      const msg: AgentToRendererMessage = {
        version: '1.0',
        deleteSurface: {surfaceId},
      };
      processor.processMessages([msg]);
      appendLog({
        direction: 'agent_to_renderer',
        kind: 'deleteSurface',
        surfaceId,
        summary: `Delete surface "${surfaceId}"`,
        payload: msg,
      });
    }
  }, [processor, appendLog]);

  const streamMessages = useCallback(
    async (messages: AgentToRendererMessage[], clearPriorSurfaces: boolean) => {
      const token = ++streamTokenRef.current;
      setIsStreaming(true);
      setNotice(null);

      if (clearPriorSurfaces) {
        deleteAllSurfaces();
      }

      const delayMs = SPEED_DELAY_MS[streamSpeedRef.current];

      try {
        for (let i = 0; i < messages.length; i++) {
          if (streamTokenRef.current !== token) return;
          const msg = messages[i];
          const meta = describeMessage(msg);
          processor.processMessages([msg]);
          appendLog({
            direction: 'agent_to_renderer',
            kind: meta.kind,
            surfaceId: meta.surfaceId,
            summary: meta.summary,
            payload: msg,
          });
          if (delayMs > 0 && i < messages.length - 1) {
            await new Promise(resolve => setTimeout(resolve, delayMs));
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setNotice(`A2UI validation rejected message: ${message}`);
        appendLog({
          direction: 'error',
          kind: 'error',
          summary: `Rejected: ${message.slice(0, 90)}`,
          payload: {error: message},
        });
      } finally {
        if (streamTokenRef.current === token) {
          setIsStreaming(false);
        }
      }
    },
    [processor, deleteAllSurfaces, appendLog],
  );

  const handleReset = useCallback(() => {
    streamTokenRef.current++;
    setIsStreaming(false);
    setNotice(null);
    deleteAllSurfaces();
    setStage('compose');
  }, [deleteAllSurfaces]);

  const handleSubmitSentence = useCallback(
    async (sentence: string) => {
      lastSentenceRef.current = sentence;
      setStage('plan');
      setNotice(null);

      let messages: AgentToRendererMessage[] | null = null;
      if (agentModeRef.current === 'live') {
        setIsStreaming(true);
        messages = await fetchLiveA2uiMessages('plan', `Trip request: "${sentence}"`);
        if (!messages) {
          setNotice(
            'Live LLM endpoint unavailable (no GEMINI_API_KEY / OPENAI_API_KEY configured). Seamlessly running Local A2UI Agent instead.',
          );
        }
      }

      if (!messages) {
        messages = generatePlanMessages(sentence);
      }
      await streamMessages(messages, true);
    },
    [streamMessages],
  );

  // Wire up A2UI Renderer -> Agent action handling!
  useEffect(() => {
    actionHandlerRef.current = async (action: ActionPayload) => {
      const ctx = (action.context ?? {}) as Record<string, unknown>;

      appendLog({
        direction: 'renderer_to_agent',
        kind: 'action',
        surfaceId: action.surfaceId,
        summary: `Action "${action.name}" from #${action.sourceComponentId}`,
        payload: {
          version: '1.0',
          action: {
            name: action.name,
            surfaceId: action.surfaceId,
            sourceComponentId: action.sourceComponentId,
            timestamp: action.timestamp,
            context: ctx,
          },
        },
      });

      if (action.name === 'start_over') {
        handleReset();
        return;
      }

      if (action.name === 'back_to_plan') {
        setStage('plan');
        const msgs = generatePlanMessages(
          lastSentenceRef.current || 'Alpine lake Saturday to Sunday with skis',
        );
        await streamMessages(msgs, true);
        return;
      }

      if (action.name === 'back_to_offers' && lastTripRef.current) {
        setStage('offer');
        const msgs = generateOfferMessages(lastTripRef.current, lastAnswersRef.current);
        await streamMessages(msgs, true);
        return;
      }

      if (action.name === 'submit_plan') {
        const trip = ctx.trip as TripFacts | undefined;
        const answers = (ctx.answers as Record<string, unknown> | undefined) ?? {};
        if (!trip) return;

        lastTripRef.current = trip;
        lastAnswersRef.current = answers;
        setStage('offer');

        let messages: AgentToRendererMessage[] | null = null;
        if (agentModeRef.current === 'live') {
          setIsStreaming(true);
          messages = await fetchLiveA2uiMessages(
            'offer',
            `Trip facts:\n${JSON.stringify(trip)}\n\nUser answers:\n${JSON.stringify(answers)}`,
          );
          if (!messages) {
            setNotice(
              'Live LLM endpoint unavailable — generated tailored offers using Local A2UI Agent.',
            );
          }
        }

        if (!messages) {
          messages = generateOfferMessages(trip, answers);
        }
        await streamMessages(messages, true);
        return;
      }

      if (action.name === 'select_offer') {
        const trip = (ctx.trip as TripFacts | undefined) ?? lastTripRef.current;
        if (!trip) return;
        const selection: OfferSelection = {
          offerId: String(ctx.offerId ?? 'offer-1'),
          tag: String(ctx.tag ?? 'Best fit'),
          vehicle: (ctx.vehicle as OfferSelection['vehicle']) ?? 'coupe',
          cover: (ctx.cover as OfferSelection['cover']) ?? 'smart',
          extras: Array.isArray(ctx.extras) ? (ctx.extras as OfferSelection['extras']) : [],
          why: String(ctx.why ?? ''),
          risks: [],
        };
        setStage('key');
        const msgs = generateKeyMessages(trip, selection);
        await streamMessages(msgs, true);
        return;
      }

      if (action.name === 'confirm_booking') {
        const vehicle = (ctx.vehicle as OfferSelection['vehicle']) ?? 'coupe';
        setStage('unlocked');
        // Pure updateDataModel message — demonstrates reactive A2UI state updates without re-sending layout!
        const msgs = generateUnlockMessages(vehicle);
        await streamMessages(msgs, false);
      }
    };
  }, [appendLog, handleReset, streamMessages]);

  // Interactive security guardrail showcase: prove that A2UI rejects untrusted/unlisted components!
  const handleTestSecurityGuardrail = useCallback(() => {
    const roguePayload: AgentToRendererMessage = {
      version: '1.0',
      createSurface: {
        surfaceId: 'untrusted-probe',
        catalogId: SEVENT_CATALOG_ID,
        components: [
          {
            id: 'root',
            component: 'ArbitraryScriptWidget',
            html: '<script>alert("xss")</script>',
          },
        ],
      },
    };

    try {
      processor.processMessages([roguePayload]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      appendLog({
        direction: 'error',
        kind: 'error',
        surfaceId: 'untrusted-probe',
        summary: `Guardrail blocked: ${msg.slice(0, 72)}`,
        payload: {
          blocked: true,
          reason: msg,
          attemptedPayload: roguePayload,
        },
      });
      setNotice(`A2UI Guardrail blocked untrusted component: ${msg}`);
    }
  }, [processor, appendLog]);

  return (
    <MarkdownContext.Provider value={renderMarkdown}>
      <div className={`app-shell ${showInspector ? 'has-inspector' : 'stage-only'}`}>
        <StageHeader
          stage={stage}
          agentMode={agentMode}
          onChangeAgentMode={setAgentMode}
          streamSpeed={streamSpeed}
          onChangeStreamSpeed={setStreamSpeed}
          showInspector={showInspector}
          onToggleInspector={() => setShowInspector(v => !v)}
          onReset={handleReset}
          wireCount={wireLogs.length}
        />

        <main className="workspace-grid">
          <div className="stage-column">
            <div className="phone-frame">
              <div className="phone-status-bar">
                <span className="phone-surface-pill">
                  {activeSurface ? (
                    <>
                      <span className="live-dot" />
                      <code>{activeSurface.id}</code>
                    </>
                  ) : (
                    <span>sevent-a2ui · v1.0</span>
                  )}
                </span>
                {isStreaming && (
                  <span className="streaming-pill">
                    <Loader2 size={12} className="spin" /> Streaming...
                  </span>
                )}
              </div>

              {notice && (
                <div className="stage-notice" role="status">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{notice}</span>
                  <button
                    type="button"
                    className="notice-dismiss"
                    onClick={() => setNotice(null)}
                    aria-label="Dismiss notice"
                  >
                    ×
                  </button>
                </div>
              )}

              <div className="phone-viewport">
                {stage === 'compose' || surfaces.length === 0 ? (
                  <TripComposer onSubmit={handleSubmitSentence} isStreaming={isStreaming} />
                ) : (
                  surfaces.map(surface => <A2uiSurface key={surface.id} surface={surface} />)
                )}
              </div>
            </div>
          </div>

          {showInspector && (
            <ProtocolInspector
              wireLogs={wireLogs}
              dataModelSnapshot={visibleDataModel}
              activeSurfaceId={activeSurface?.id ?? null}
              capabilities={capabilities}
              onClearLogs={() => setWireLogs([])}
              onTestSecurityGuardrail={handleTestSecurityGuardrail}
            />
          )}
        </main>
      </div>
    </MarkdownContext.Provider>
  );
}

export default App;
