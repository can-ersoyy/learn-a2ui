import {z} from 'zod';
import {CommonSchemas} from '@a2ui/web_core/v1_0';
import {createComponentImplementation} from '@a2ui/react';

export const YesNoToggleApi = {
  name: 'YesNoToggle',
  schema: z.object({
    question: CommonSchemas.DynamicString.describe('Yes/no question that changes car, cover, or extras'),
    hint: z.string().optional(),
    value: CommonSchemas.DynamicBoolean.describe('Bound to {"@path": "/answers/<key>"}'),
  }),
  allowedParents: ['PlanScreen', 'Column'],
};

export const YesNoToggle = createComponentImplementation(YesNoToggleApi, ({props}) => {
  const checked = Boolean(props.value);

  return (
    <div className="a2ui-control-card a2ui-yesno-row">
      <div className="a2ui-yesno-copy">
        <span className="a2ui-control-question">{props.question}</span>
        {props.hint && <span className="a2ui-choice-hint">{props.hint}</span>}
      </div>
      <div className="a2ui-segmented" role="group" aria-label={props.question ?? 'Yes or no'}>
        <button
          type="button"
          className={`a2ui-seg-btn ${!checked ? 'is-active' : ''}`}
          aria-pressed={!checked}
          onClick={() => props.setValue?.(false)}
        >
          No
        </button>
        <button
          type="button"
          className={`a2ui-seg-btn ${checked ? 'is-active' : ''}`}
          aria-pressed={checked}
          onClick={() => props.setValue?.(true)}
        >
          Yes
        </button>
      </div>
    </div>
  );
});
