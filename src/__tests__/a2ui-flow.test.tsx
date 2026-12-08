import {describe, expect, it} from 'vitest';
import {fireEvent, render, waitFor} from '@testing-library/react';
import {MessageProcessor, STRICT_VALIDATION, getValue, type ActionPayload} from '@a2ui/web_core';
import {A2uiSurface, type ReactCatalogComponent} from '@a2ui/react';
import {SEVENT_CATALOG_ID, seventRentalCatalog} from '../a2ui/catalog';
import {
  SURFACE_IDS,
  generateKeyMessages,
  generateOfferMessages,
  generatePlanMessages,
  generateUnlockMessages,
} from '../agent/local-agent';
import {TRIP_PRESETS} from '../agent/presets';
import {priceOption} from '../domain/fleet';
import type {TripFacts} from '../domain/types';

describe('A2UI v1.0 Sevent Catalog & MessageProcessor', () => {
  it('validates progressive Plan streams for all trip presets under STRICT_VALIDATION', () => {
    for (const preset of TRIP_PRESETS) {
      const processor = new MessageProcessor<ReactCatalogComponent>(
        [seventRentalCatalog],
        undefined,
        {version: '1.0', validationConfig: STRICT_VALIDATION},
      );
      const messages = generatePlanMessages(preset.sentence);

      // Process one message at a time to verify EVERY intermediate streaming chunk is valid!
      for (const msg of messages) {
        expect(() => processor.processMessages([msg])).not.toThrow();
      }

      const surface = processor.model.getSurface(SURFACE_IDS.plan);
      expect(surface).toBeDefined();
      expect(getValue(surface!.dataModel.getSignal('/trip/from'))).toBe('Munich');
    }
  });

  it('rejects unlisted components (security boundary)', () => {
    const processor = new MessageProcessor<ReactCatalogComponent>(
      [seventRentalCatalog],
      undefined,
      {version: '1.0', validationConfig: STRICT_VALIDATION},
    );

    expect(() =>
      processor.processMessages([
        {
          version: '1.0',
          createSurface: {
            surfaceId: 'rogue',
            catalogId: SEVENT_CATALOG_ID,
            components: [{id: 'root', component: 'ArbitraryScriptWidget', html: '<script />'}],
          },
        },
      ]),
    ).toThrow();
  });

  it('enforces allowedParents / allowedChildren composition guardrails', () => {
    const processor = new MessageProcessor<ReactCatalogComponent>(
      [seventRentalCatalog],
      undefined,
      {version: '1.0', validationConfig: STRICT_VALIDATION},
    );

    // RentalOptionCard is only allowed inside OfferDeck / Column — placing it inside PlanScreen must fail
    expect(() =>
      processor.processMessages([
        {
          version: '1.0',
          createSurface: {
            surfaceId: 'bad-tree',
            catalogId: SEVENT_CATALOG_ID,
            components: [
              {
                id: 'root',
                component: 'PlanScreen',
                title: 'Test',
                children: ['illegal_card'],
              },
              {
                id: 'illegal_card',
                component: 'RentalOptionCard',
                tag: 'Best',
                vehicle: 'coupe',
                cover: 'smart',
                extras: [],
                why: 'Test',
                risks: [
                  {risk: 'Chip', covered: true},
                  {risk: 'Tyre', covered: true},
                ],
                durationUnit: 'days',
                durationAmount: 2,
                onSelect: {event: {name: 'select_offer'}},
              },
            ],
          },
        },
      ]),
    ).toThrow();
  });

  it('supports two-way @path data binding, A2UI action dispatch, deterministic pricing, and reactive updateDataModel unlock', async () => {
    const dispatched: ActionPayload[] = [];
    const processor = new MessageProcessor<ReactCatalogComponent>(
      [seventRentalCatalog],
      action => {
        dispatched.push(action);
      },
      {version: '1.0', validationConfig: STRICT_VALIDATION},
    );

    // 1. Stream Plan surface
    const planMsgs = generatePlanMessages(TRIP_PRESETS[0].sentence);
    processor.processMessages(planMsgs);
    const planSurface = processor.model.getSurface(SURFACE_IDS.plan)!;

    const {getByText, rerender} = render(<A2uiSurface surface={planSurface} />);
    await waitFor(() => expect(getByText('Alpine lake weekend')).toBeTruthy());

    // Mutate ChoiceChips via two-way @path binding
    fireEvent.click(getByText('Weekend bags'));
    expect(getValue(planSurface.dataModel.getSignal('/answers/gear'))).toBe('bags');

    // Dispatch submit_plan action via ActionBar
    fireEvent.click(getByText('Show my 3 options'));
    await waitFor(() => expect(dispatched.length).toBe(1));
    expect(dispatched[0].name).toBe('submit_plan');

    const submittedTrip = dispatched[0].context?.trip as TripFacts;
    const submittedAnswers = dispatched[0].context?.answers as Record<string, unknown>;
    expect(submittedAnswers.gear).toBe('bags');

    // 2. Stream Offer surface
    const offerMsgs = generateOfferMessages(submittedTrip, submittedAnswers);
    for (const msg of offerMsgs) {
      processor.processMessages([msg]);
    }
    const offerSurface = processor.model.getSurface(SURFACE_IDS.offer)!;
    rerender(<A2uiSurface surface={offerSurface} />);

    await waitFor(() => expect(getByText('Three ways to do the lake')).toBeTruthy());

    // Verify deterministic pricing matches priceOption()
    const expectedPrice = priceOption('minivan', 'worry_free', ['winter_tyres', 'snow_chains'], {
      unit: 'days',
      amount: 2,
    });
    expect(getByText(`€${expectedPrice.total}`)).toBeTruthy();

    // 3. Stream Key surface & test pure updateDataModel unlock!
    const keyMsgs = generateKeyMessages(submittedTrip, {
      offerId: 'offer-1',
      tag: 'Best fit',
      vehicle: 'minivan',
      cover: 'worry_free',
      extras: ['winter_tyres', 'snow_chains'],
      why: 'AWD winter fit',
      risks: [],
    });
    processor.processMessages(keyMsgs);
    const keySurface = processor.model.getSurface(SURFACE_IDS.key)!;
    rerender(<A2uiSurface surface={keySurface} />);

    await waitFor(() => expect(getByText('Ready for Mercedes Vito?')).toBeTruthy());

    // Apply ONLY an updateDataModel message (no updateComponents!)
    processor.processMessages(generateUnlockMessages('minivan'));
    await waitFor(() => expect(getByText('Mercedes Vito is yours')).toBeTruthy());
    expect(getByText('NFC / Mobile Key Live')).toBeTruthy();
  });
});
