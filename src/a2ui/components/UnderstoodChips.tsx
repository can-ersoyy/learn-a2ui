import {z} from 'zod';
import {createComponentImplementation} from '@a2ui/react';
import {AlertTriangle, Sparkles} from 'lucide-react';

export const UnderstoodChipsApi = {
  name: 'UnderstoodChips',
  schema: z.object({
    items: z
      .array(
        z.object({
          label: z.string().describe('Short label like When, Route, Distance, Weather, Load'),
          value: z.string().describe('Compact inferred fact'),
          tone: z.enum(['neutral', 'heads_up']),
        }),
      )
      .min(2)
      .max(6),
  }),
  allowedParents: ['PlanScreen', 'Column'],
};

export const UnderstoodChips = createComponentImplementation(UnderstoodChipsApi, ({props}) => {
  const items = props.items ?? [];
  return (
    <div className="a2ui-understood">
      <div className="a2ui-section-eyebrow">
        <Sparkles size={13} aria-hidden="true" />
        <span>Understood from your sentence</span>
      </div>
      <div className="a2ui-chip-grid">
        {items.map((item, idx) => (
          <div
            key={`${item.label}-${idx}`}
            className={`a2ui-fact-chip ${item.tone === 'heads_up' ? 'is-heads-up' : ''}`}
          >
            <span className="a2ui-fact-label">
              {item.tone === 'heads_up' && <AlertTriangle size={11} aria-hidden="true" />}
              {item.label}
            </span>
            <span className="a2ui-fact-value">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
});
