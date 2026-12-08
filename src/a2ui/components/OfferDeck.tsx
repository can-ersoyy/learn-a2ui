import {z} from 'zod';
import {CommonSchemas} from '@a2ui/web_core/v1_0';
import {createComponentImplementation} from '@a2ui/react';

export const OfferDeckApi = {
  name: 'OfferDeck',
  schema: z.object({
    headline: CommonSchemas.DynamicString.describe('Short headline, e.g. Three ways to do the lake'),
    summary: CommonSchemas.DynamicString.optional().describe('Compact trip summary line'),
    children: CommonSchemas.ChildList.describe('Three RentalOptionCard children plus ActionBar'),
  }),
  allowedParents: ['Surface'],
  allowedChildren: ['RentalOptionCard', 'ActionBar', 'Text', 'Divider'],
};

export const OfferDeck = createComponentImplementation(OfferDeckApi, ({props, buildChild}) => {
  const children = props.children ?? [];
  return (
    <section className="a2ui-offer-deck" aria-label={props.headline ?? 'Rental options'}>
      <header className="a2ui-screen-header">
        <span className="a2ui-step-kicker">Step 2 · Offers</span>
        <h2 className="a2ui-screen-title">{props.headline}</h2>
        {props.summary && <p className="a2ui-screen-subtitle">{props.summary}</p>}
      </header>
      <div className="a2ui-offer-stack">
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
