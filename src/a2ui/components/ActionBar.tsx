import {z} from 'zod';
import {CommonSchemas} from '@a2ui/web_core/v1_0';
import {createComponentImplementation} from '@a2ui/react';
import {ArrowLeft, ArrowRight} from 'lucide-react';

export const ActionBarApi = {
  name: 'ActionBar',
  schema: z.object({
    primaryLabel: z.string(),
    primaryAction: CommonSchemas.Action,
    secondaryLabel: z.string().optional(),
    secondaryAction: CommonSchemas.Action.optional(),
    hint: z.string().optional(),
  }),
  allowedParents: ['PlanScreen', 'OfferDeck', 'Column'],
};

export const ActionBar = createComponentImplementation(ActionBarApi, ({props}) => {
  return (
    <div className="a2ui-action-bar">
      {props.hint && <p className="a2ui-action-hint">{props.hint}</p>}
      <div className="a2ui-action-buttons">
        {props.secondaryLabel && props.secondaryAction && (
          <button
            type="button"
            className="a2ui-secondary-btn"
            onClick={() => props.secondaryAction?.()}
          >
            <ArrowLeft size={15} />
            <span>{props.secondaryLabel}</span>
          </button>
        )}
        <button
          type="button"
          className="a2ui-primary-btn"
          onClick={() => props.primaryAction?.()}
        >
          <span>{props.primaryLabel}</span>
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
});
