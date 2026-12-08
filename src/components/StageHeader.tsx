import React from 'react';
import {Code2, Cpu, RotateCcw, Sparkles, Zap} from 'lucide-react';
import type {AgentMode, FlowStage, StreamSpeed} from '../domain/types';

interface StageHeaderProps {
  stage: FlowStage;
  agentMode: AgentMode;
  onChangeAgentMode: (mode: AgentMode) => void;
  streamSpeed: StreamSpeed;
  onChangeStreamSpeed: (speed: StreamSpeed) => void;
  showInspector: boolean;
  onToggleInspector: () => void;
  onReset: () => void;
  wireCount: number;
}

const STAGE_STEPS: Array<{id: FlowStage; label: string}> = [
  {id: 'compose', label: '1. Prompt'},
  {id: 'plan', label: '2. Plan'},
  {id: 'offer', label: '3. Offers'},
  {id: 'key', label: '4. Key'},
];

export const StageHeader: React.FC<StageHeaderProps> = ({
  stage,
  agentMode,
  onChangeAgentMode,
  streamSpeed,
  onChangeStreamSpeed,
  showInspector,
  onToggleInspector,
  onReset,
  wireCount,
}) => {
  const activeStepId = stage === 'unlocked' ? 'key' : stage;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="brand-lockup" onClick={onReset} title="Start over">
          <span className="brand-mark">S</span>
          <span className="brand-name">
            SEVENT <span className="brand-x">×</span> <span className="brand-a2ui">A2UI</span>
          </span>
        </button>

        <nav className="stage-stepper" aria-label="Flow progress">
          {STAGE_STEPS.map(step => (
            <span
              key={step.id}
              className={`stage-pill ${activeStepId === step.id ? 'is-current' : ''}`}
            >
              {step.label}
            </span>
          ))}
        </nav>
      </div>

      <div className="topbar-controls">
        <div className="control-pill-group" role="group" aria-label="Agent backend mode">
          <button
            type="button"
            className={`control-pill ${agentMode === 'local' ? 'is-active' : ''}`}
            onClick={() => onChangeAgentMode('local')}
            title="Built-in deterministic A2UI v1.0 agent (zero API key required)"
          >
            <Cpu size={13} />
            <span>Local Agent</span>
          </button>
          <button
            type="button"
            className={`control-pill ${agentMode === 'live' ? 'is-active' : ''}`}
            onClick={() => onChangeAgentMode('live')}
            title="Calls /api/a2ui using GEMINI_API_KEY or OPENAI_API_KEY in .env.local (falls back gracefully)"
          >
            <Sparkles size={13} />
            <span>Live LLM</span>
          </button>
        </div>

        <label className="speed-select-wrap" title="Streaming speed to observe progressive A2UI assembly">
          <Zap size={13} aria-hidden="true" />
          <select
            value={streamSpeed}
            onChange={e => onChangeStreamSpeed(e.target.value as StreamSpeed)}
            aria-label="Stream speed"
            className="speed-select"
          >
            <option value="realistic">Stream · 180ms</option>
            <option value="slow">Slow-Mo · 550ms</option>
            <option value="instant">Instant · 0ms</option>
          </select>
        </label>

        {stage !== 'compose' && (
          <button
            type="button"
            className="icon-action-btn"
            onClick={onReset}
            title="Reset demo"
            aria-label="Reset demo"
          >
            <RotateCcw size={14} />
          </button>
        )}

        <button
          type="button"
          className={`inspector-toggle-btn ${showInspector ? 'is-open' : ''}`}
          onClick={onToggleInspector}
          aria-pressed={showInspector}
        >
          <Code2 size={14} />
          <span>A2UI Inspector</span>
          {wireCount > 0 && <span className="wire-count-badge">{wireCount}</span>}
        </button>
      </div>
    </header>
  );
};
