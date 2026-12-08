import React, {useState} from 'react';
import {ArrowRight, Sparkles} from 'lucide-react';
import {TRIP_PRESETS} from '../agent/presets';

interface TripComposerProps {
  onSubmit: (sentence: string) => void;
  isStreaming: boolean;
}

export const TripComposer: React.FC<TripComposerProps> = ({onSubmit, isStreaming}) => {
  const [sentence, setSentence] = useState('');

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sentence.trim();
    if (!cleaned || isStreaming) return;
    onSubmit(cleaned);
  };

  return (
    <section className="composer-screen" aria-label="Describe your trip">
      <div className="composer-hero">
        <div className="composer-greeting">
          <Sparkles size={14} aria-hidden="true" />
          <span>One sentence · A2UI builds the flow</span>
        </div>
        <h1 className="composer-title">Where are you headed?</h1>
        <p className="composer-copy">
          Tell Sevent your plan in plain words. The agent streams an A2UI v1.0 planning screen with
          only the questions that change your car, cover, or extras.
        </p>
      </div>

      <form className="composer-form" onSubmit={handleFormSubmit}>
        <label htmlFor="trip-input" className="sr-only">
          Describe your trip in one sentence
        </label>
        <textarea
          id="trip-input"
          rows={3}
          value={sentence}
          onChange={e => setSentence(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleFormSubmit(e);
            }
          }}
          placeholder="e.g. Alpine lake Saturday to Sunday with skis, snow expected..."
          className="composer-textarea"
          disabled={isStreaming}
        />
        <button
          type="submit"
          className="composer-submit-btn"
          disabled={!sentence.trim() || isStreaming}
        >
          <span>{isStreaming ? 'Streaming A2UI surface...' : 'Compose my rental'}</span>
          <ArrowRight size={16} />
        </button>
      </form>

      <div className="composer-presets">
        <div className="composer-presets-label">Try a scenario</div>
        <div className="preset-grid">
          {TRIP_PRESETS.map(preset => (
            <button
              key={preset.id}
              type="button"
              className="preset-card"
              disabled={isStreaming}
              onClick={() => {
                setSentence(preset.sentence);
                onSubmit(preset.sentence);
              }}
            >
              <div className="preset-card-top">
                <span className="preset-label">{preset.label}</span>
                <span className="preset-tag">{preset.tag}</span>
              </div>
              <p className="preset-sentence">{preset.sentence}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="composer-footnote">
        Hint: type <code>Formula track day</code> for an easter egg, or open the{' '}
        <strong>A2UI Inspector</strong> to watch live v1.0 JSON envelopes &amp; data bindings.
      </div>
    </section>
  );
};
