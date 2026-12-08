import {z} from 'zod';
import {CommonSchemas} from '@a2ui/web_core/v1_0';
import {createComponentImplementation} from '@a2ui/react';
import {Check} from 'lucide-react';

export const ChoiceChipsApi = {
  name: 'ChoiceChips',
  schema: z.object({
    question: CommonSchemas.DynamicString.describe('Short question under 36 chars'),
    options: z
      .array(
        z.object({
          value: z.string(),
          label: z.string(),
          hint: z.string().optional(),
        }),
      )
      .min(2)
      .max(4),
    value: CommonSchemas.DynamicString.describe('Bound to {"@path": "/answers/<key>"}'),
  }),
  allowedParents: ['PlanScreen', 'Column'],
};

export const ChoiceChips = createComponentImplementation(ChoiceChipsApi, ({props}) => {
  const options = props.options ?? [];
  const selected = props.value;

  return (
    <fieldset className="a2ui-control-card">
      <legend className="a2ui-control-question">{props.question}</legend>
      <div className="a2ui-choice-list" role="radiogroup" aria-label={props.question ?? 'Options'}>
        {options.map(option => {
          const isSelected = selected === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`a2ui-choice-btn ${isSelected ? 'is-selected' : ''}`}
              onClick={() => props.setValue?.(option.value)}
            >
              <span className="a2ui-choice-main">
                <span className="a2ui-choice-label">{option.label}</span>
                {option.hint && <span className="a2ui-choice-hint">{option.hint}</span>}
              </span>
              <span className="a2ui-choice-indicator" aria-hidden="true">
                {isSelected && <Check size={13} strokeWidth={2.75} />}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
});
