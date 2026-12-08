import {z} from 'zod';
import {Catalog, createFunctionImplementation} from '@a2ui/web_core';
import {basicCatalog} from '@a2ui/web_core/catalogs/basic/v1';
import type {ReactCatalogComponent} from '@a2ui/react';
import {PlanScreen, PlanScreenApi} from './components/PlanScreen';
import {UnderstoodChips, UnderstoodChipsApi} from './components/UnderstoodChips';
import {ChoiceChips, ChoiceChipsApi} from './components/ChoiceChips';
import {TradeoffSlider, TradeoffSliderApi} from './components/TradeoffSlider';
import {YesNoToggle, YesNoToggleApi} from './components/YesNoToggle';
import {SizeCheck, SizeCheckApi} from './components/SizeCheck';
import {OfferDeck, OfferDeckApi} from './components/OfferDeck';
import {RentalOptionCard, RentalOptionCardApi} from './components/RentalOptionCard';
import {KeyConfirmCard, KeyConfirmCardApi} from './components/KeyConfirmCard';
import {ActionBar, ActionBarApi} from './components/ActionBar';
import {formatEuro} from '../domain/fleet';

export const SEVENT_CATALOG_ID = 'https://learn-a2ui.dev/catalogs/sevent-rental/v1.json';

/**
 * Custom A2UI v1.0 catalog function demonstrating extensible expression logic
 * alongside the standard basic catalog functions (`formatString`, `required`, etc.).
 */
export const formatEuroFunction = createFunctionImplementation(
  {
    name: 'format_euro',
    returnType: 'string',
    schema: z.object({
      amount: z.number(),
    }),
  },
  args => formatEuro(args.amount),
);

export const CUSTOM_COMPONENTS: ReactCatalogComponent[] = [
  PlanScreen,
  UnderstoodChips,
  ChoiceChips,
  TradeoffSlider,
  YesNoToggle,
  SizeCheck,
  OfferDeck,
  RentalOptionCard,
  KeyConfirmCard,
  ActionBar,
];

export interface CatalogEntryMeta {
  name: string;
  origin: 'custom' | 'basic';
  role: string;
  binding?: string;
  allowedParents?: string[];
  allowedChildren?: string[];
}

export const CUSTOM_CATALOG_DOCS: CatalogEntryMeta[] = [
  {
    name: PlanScreenApi.name,
    origin: 'custom',
    role: 'Root container for Step 1 planning surface',
    allowedParents: PlanScreenApi.allowedParents,
    allowedChildren: PlanScreenApi.allowedChildren,
  },
  {
    name: UnderstoodChipsApi.name,
    origin: 'custom',
    role: 'Displays inferred facts & weather/load heads-ups',
    allowedParents: UnderstoodChipsApi.allowedParents,
  },
  {
    name: ChoiceChipsApi.name,
    origin: 'custom',
    role: 'Single-select option list (2–4 tappable choices)',
    binding: 'Two-way @path → /answers/<key>',
    allowedParents: ChoiceChipsApi.allowedParents,
  },
  {
    name: TradeoffSliderApi.name,
    origin: 'custom',
    role: 'Continuous preference slider (e.g. price vs comfort)',
    binding: 'Two-way @path → /answers/<key>',
    allowedParents: TradeoffSliderApi.allowedParents,
  },
  {
    name: YesNoToggleApi.name,
    origin: 'custom',
    role: 'Boolean toggle that changes vehicle, cover, or extras',
    binding: 'Two-way @path → /answers/<key>',
    allowedParents: YesNoToggleApi.allowedParents,
  },
  {
    name: SizeCheckApi.name,
    origin: 'custom',
    role: 'Shows cargo fit across fleet vehicles for bulky items',
    allowedParents: SizeCheckApi.allowedParents,
  },
  {
    name: OfferDeckApi.name,
    origin: 'custom',
    role: 'Root container for Step 2 tailored rental offers',
    allowedParents: OfferDeckApi.allowedParents,
    allowedChildren: OfferDeckApi.allowedChildren,
  },
  {
    name: RentalOptionCardApi.name,
    origin: 'custom',
    role: 'Vehicle + cover + extras card with deterministic pricing',
    binding: 'Reads /trip/duration* · Emits select_offer action',
    allowedParents: RentalOptionCardApi.allowedParents,
  },
  {
    name: KeyConfirmCardApi.name,
    origin: 'custom',
    role: 'Step 3 slide-to-unlock digital key & live unlock state',
    binding: 'Reads /booking/unlocked · Emits confirm_booking action',
    allowedParents: KeyConfirmCardApi.allowedParents,
  },
  {
    name: ActionBarApi.name,
    origin: 'custom',
    role: 'Footer bar dispatching primary/secondary A2UI actions',
    binding: 'Emits submit_plan / back actions with @path context',
    allowedParents: ActionBarApi.allowedParents,
  },
];

export const BASIC_CATALOG_NAMES = Array.from(basicCatalog.components.keys());

/**
 * Unified A2UI v1.0 catalog combining:
 *  - All official A2UI Basic Catalog v1.0 components (Column, Row, Text, Card, Button, ...)
 *  - Custom Sevent domain React components with strict Zod schemas & composition constraints
 *  - All Basic Catalog functions + custom `format_euro` function
 */
export const seventRentalCatalog = new Catalog<ReactCatalogComponent>(
  SEVENT_CATALOG_ID,
  '1.0',
  [...Array.from(basicCatalog.components.values()), ...CUSTOM_COMPONENTS],
  [...Array.from(basicCatalog.functions.values()), formatEuroFunction],
);
