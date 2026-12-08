import {z} from 'zod';
import {CommonSchemas} from '@a2ui/web_core/v1_0';
import {createComponentImplementation} from '@a2ui/react';

export const PlanScreenApi = {
  name: 'PlanScreen',
  schema: z.object({
    title: CommonSchemas.DynamicString.describe('Trip headline in 2–4 words'),
    subtitle: CommonSchemas.DynamicString.optional().describe(
      'Short concrete summary of duration, distance, and conditions',
    ),
    children: CommonSchemas.ChildList.describe(
      'Child component IDs: UnderstoodChips, 1–3 question controls, and ActionBar',
    ),
  }),
  allowedParents: ['Surface'],
  allowedChildren: [
    'UnderstoodChips',
    'ChoiceChips',
    'TradeoffSlider',
    'YesNoToggle',
    'SizeCheck',
    'ActionBar',
    'Text',
    'Divider',
  ],
};

export const PlanScreen = createComponentImplementation(PlanScreenApi, ({props, buildChild}) => {
  const children = props.children ?? [];
  return (
    <section className="a2ui-plan-screen" aria-label={props.title ?? 'Trip plan'}>
      <header className="a2ui-screen-header">
        <span className="a2ui-step-kicker">Step 1 · Plan</span>
        <h2 className="a2ui-screen-title">{props.title}</h2>
        {props.subtitle && <p className="a2ui-screen-subtitle">{props.subtitle}</p>}
      </header>
      <div className="a2ui-plan-stack">
        {children.map(child => {
          const id = typeof child === 'string' ? child : child.id;
          const basePath = typeof child === 'string' ? undefined : child.basePath;
          return (
            <div key={`${id}:${basePath ?? ''}`} className="a2ui-stream-item">
              {buildChild(id, basePath)}
            </div>
          );
        })}
      </div>
    </section>
  );
});
