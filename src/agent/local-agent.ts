import type {AgentToRendererMessage} from '@a2ui/web_core/v1_0';
import {SEVENT_CATALOG_ID} from '../a2ui/catalog';
import type {CoverId, ExtraId, VehicleId} from '../domain/fleet';
import type {OfferSelection, RiskItem, TripFacts, TripKind} from '../domain/types';

export const SURFACE_IDS = {
  plan: 'plan_surface',
  offer: 'offer_surface',
  key: 'key_surface',
} as const;

interface ParsedIntent {
  trip: TripFacts;
  title: string;
  subtitle: string;
  isWinter: boolean;
  isMoving: boolean;
  isAirportOrFast: boolean;
  isTrack: boolean;
  isGroup: boolean;
  isLongDrive: boolean;
  hasSkis: boolean;
  hasSofa: boolean;
}

function parseTripSentence(rawSentence: string): ParsedIntent {
  const s = rawSentence.trim();
  const lower = s.toLowerCase();

  const isTrack = /\b(formula|f1|f2|track|circuit|race\s*car)\b/.test(lower);
  const isMoving = /\b(mov(e|ing)|sofa|couch|ikea|furniture|boxes|bed|van|truck|deliver)\b/.test(
    lower,
  );
  const isWinter =
    /\b(alps|alpine|snow|ski|snowboard|winter|mountain|tegernsee|eibsee|garmisch|dolomites|tirol|pass)\b/.test(
      lower,
    );
  const isAirportOrFast =
    /\b(airport|fast|quick|porsche|bmw|coupe|cabrio|convertible|sport|fun|autobahn)\b/.test(lower);
  const isGroup = /\b(friends|family|group|6 people|7 people|8 people|kids|stroller|team)\b/.test(
    lower,
  );
  const hasSkis = /\b(ski|skis|snowboard|gear|boards)\b/.test(lower);
  const hasSofa = /\b(sofa|couch|bed|wardrobe|mattress)\b/.test(lower);

  const kmMatch = lower.match(/(\d{2,4})\s*km/);
  const hoursMatch = lower.match(/(\d{1,2})\s*(hours?|hrs?|h\b)/);
  const daysMatch = lower.match(/(\d{1,2})\s*(days?|d\b)/);

  let durationUnit: 'hours' | 'days' = 'days';
  let durationAmount = 2;

  if (hoursMatch) {
    durationUnit = 'hours';
    durationAmount = Math.min(12, Math.max(2, Number(hoursMatch[1])));
  } else if (daysMatch) {
    durationUnit = 'days';
    durationAmount = Math.min(14, Math.max(1, Number(daysMatch[1])));
  } else if (isMoving) {
    durationUnit = 'hours';
    durationAmount = 5;
  } else if (/\b(tomorrow|day trip|today|morning|airport|track)\b/.test(lower)) {
    durationUnit = 'days';
    durationAmount = 1;
  } else if (/\b(christmas|week|4 days|23rd|27th)\b/.test(lower)) {
    durationUnit = 'days';
    durationAmount = 4;
  } else if (/\b(weekend|sat|sun|saturday)\b/.test(lower)) {
    durationUnit = 'days';
    durationAmount = 2;
  }

  let distanceKm = kmMatch ? Number(kmMatch[1]) : 140;
  if (!kmMatch) {
    if (isMoving) distanceKm = 25;
    else if (isTrack) distanceKm = 180;
    else if (/\bairport\b/.test(lower)) distanceKm = 42;
    else if (/\bchristmas\b/.test(lower)) distanceKm = 400;
    else if (isWinter) distanceKm = 120;
    else distanceKm = 160;
  }

  const isLongDrive = distanceKm >= 250 || durationAmount >= 4;

  let kind: TripKind = 'getaway';
  if (isTrack) kind = 'track';
  else if (isMoving) kind = 'moving';
  else if (isLongDrive) kind = 'long_drive';
  else if (/\bairport\b/.test(lower) || durationUnit === 'hours') kind = 'city';

  let to = 'Tegernsee';
  if (isMoving) to = 'Munich (cross-town)';
  else if (/\bairport\b/.test(lower)) to = 'Munich Airport (MUC)';
  else if (isTrack) to = 'Salzburgring';
  else if (/\beibsee|garmisch|partnach\b/.test(lower)) to = 'Garmisch-Partenkirchen';
  else if (/\bdolomites\b/.test(lower)) to = 'Dolomites';
  else if (/\bchristmas|home\b/.test(lower)) to = 'Stuttgart';
  else if (!isWinter && !isMoving) to = 'Lake Starnberg';

  const conditions: string[] = [];
  if (isWinter) conditions.push('snow likely', 'mountain roads');
  if (isMoving) conditions.push('bulky load', 'city loading');
  if (isLongDrive) conditions.push('long motorway');
  if (isTrack) conditions.push('track tarmac');
  if (isAirportOrFast && !isTrack) conditions.push('fast motorway');
  if (conditions.length === 0) conditions.push('mixed roads');

  const when =
    durationUnit === 'hours'
      ? `Sat, ${durationAmount} hours`
      : durationAmount === 1
        ? 'Tomorrow, 1 day'
        : durationAmount === 2
          ? 'Sat → Sun (2 days)'
          : `${durationAmount} days`;

  const title = isTrack
    ? 'Track day sprint'
    : isMoving
      ? 'Cross-town move'
      : isWinter
        ? 'Alpine lake weekend'
        : /\bairport\b/.test(lower)
          ? 'Munich Airport run'
          : isLongDrive
            ? 'Long highway drive'
            : 'Weekend road trip';

  const subtitle = isTrack
    ? `${when}, ${distanceKm} km, closed-circuit pace`
    : isMoving
      ? `${when}, about ${distanceKm} km across town, bulky cargo`
      : isWinter
        ? `${when}, about ${distanceKm} km each way, snow likely near the lake`
        : `${when}, about ${distanceKm} km, ${conditions[0]}`;

  return {
    trip: {
      summary: s.slice(0, 120),
      when,
      kind,
      durationUnit,
      durationAmount,
      distanceKm,
      conditions,
      from: 'Munich',
      to,
      startDate: '2026-12-12',
    },
    title,
    subtitle,
    isWinter,
    isMoving,
    isAirportOrFast,
    isTrack,
    isGroup,
    isLongDrive,
    hasSkis,
    hasSofa,
  };
}

/**
 * Generates an incremental stream of A2UI v1.0 messages for Step 1 (Planning).
 * Each `updateComponents` chunk keeps the surface tree 100% valid under STRICT_VALIDATION
 * while demonstrating progressive streaming assembly!
 */
export function generatePlanMessages(sentence: string): AgentToRendererMessage[] {
  const parsed = parseTripSentence(sentence);
  const {trip} = parsed;
  const surfaceId = SURFACE_IDS.plan;

  const understoodItems: Array<{label: string; value: string; tone: 'neutral' | 'heads_up'}> = [
    {label: 'When', value: trip.when, tone: 'neutral'},
    {label: 'Route', value: `${trip.from} → ${trip.to}`, tone: 'neutral'},
    {label: 'Distance', value: `≈ ${trip.distanceKm} km`, tone: 'neutral'},
  ];

  if (parsed.isWinter) {
    understoodItems.push({label: 'Weather', value: 'Snow likely', tone: 'heads_up'});
  } else if (parsed.isMoving) {
    understoodItems.push({label: 'Load', value: 'Bulky cargo', tone: 'heads_up'});
  } else if (parsed.isTrack) {
    understoodItems.push({label: 'Venue', value: 'Closed circuit', tone: 'heads_up'});
  } else if (parsed.isLongDrive) {
    understoodItems.push({label: 'Roads', value: 'Autobahn heavy', tone: 'heads_up'});
  }

  // Build tailored clarifying controls & defaults
  const defaultAnswers: Record<string, string | number | boolean> = {};
  const controlComponents: Array<Record<string, unknown>> = [];
  const controlIds: string[] = [];

  if (parsed.isMoving) {
    controlIds.push('size_check');
    controlComponents.push({
      id: 'size_check',
      component: 'SizeCheck',
      item: parsed.hasSofa ? '3-seat sofa & boxes' : 'Moving boxes & furniture',
      size: '≈ 2.1 m length · 12 m³ bay recommended',
      fits: ['van'],
      tooSmall: ['minivan', 'coupe'],
    });

    defaultAnswers.loadHelpers = 'blankets';
    controlIds.push('q_helpers');
    controlComponents.push({
      id: 'q_helpers',
      component: 'ChoiceChips',
      question: 'Need loading gear?',
      options: [
        {value: 'blankets', label: 'Blankets + straps', hint: 'Protects furniture & walls'},
        {value: 'full_kit', label: 'Blankets + hand truck', hint: 'Best for stairs & heavy boxes'},
        {value: 'none', label: 'Just the van', hint: 'Bringing my own gear'},
      ],
      value: {'@path': '/answers/loadHelpers'},
    });

    defaultAnswers.worryFreeCover = true;
    controlIds.push('q_loading_cover');
    controlComponents.push({
      id: 'q_loading_cover',
      component: 'YesNoToggle',
      question: 'Cover loading scrapes inside?',
      hint: 'Worry-free cover drops your excess to €0',
      value: {'@path': '/answers/worryFreeCover'},
    });
  } else if (parsed.isWinter) {
    defaultAnswers.gear = parsed.hasSkis ? 'skis' : 'bags';
    controlIds.push('q_gear');
    controlComponents.push({
      id: 'q_gear',
      component: 'ChoiceChips',
      question: 'What are you bringing?',
      options: [
        {value: 'skis', label: 'Skis or snowboards', hint: 'Adds roof box or spacious cabin'},
        {value: 'bags', label: 'Weekend bags', hint: 'Fits most cars easily'},
        {value: 'group_gear', label: 'Friends + bulky gear', hint: 'Prioritizes 8-seat AWD van'},
      ],
      value: {'@path': '/answers/gear'},
    });

    defaultAnswers.priority = 55;
    controlIds.push('q_priority');
    controlComponents.push({
      id: 'q_priority',
      component: 'TradeoffSlider',
      question: 'What matters more on the pass?',
      minLabel: 'Cheapest',
      maxLabel: 'Comfiest & AWD',
      value: {'@path': '/answers/priority'},
    });

    defaultAnswers.snowChains = true;
    controlIds.push('q_chains');
    controlComponents.push({
      id: 'q_chains',
      component: 'YesNoToggle',
      question: 'Pack snow chains just in case?',
      hint: '€15 flat fee · required on steep alpine passes',
      value: {'@path': '/answers/snowChains'},
    });
  } else if (parsed.isTrack) {
    defaultAnswers.vibe = 'pure_track';
    controlIds.push('q_vibe');
    controlComponents.push({
      id: 'q_vibe',
      component: 'ChoiceChips',
      question: 'How extreme should we go?',
      options: [
        {value: 'pure_track', label: 'Full open-wheel F2', hint: 'Single-seater race machine'},
        {value: 'road_legal', label: 'Road-legal Porsche', hint: 'Drive there and back yourself'},
        {value: 'coupe_fun', label: 'BMW M4 coupe', hint: 'Fastest value option'},
      ],
      value: {'@path': '/answers/vibe'},
    });

    defaultAnswers.shareKey = false;
    controlIds.push('q_share');
    controlComponents.push({
      id: 'q_share',
      component: 'YesNoToggle',
      question: 'Sharing a digital key with a co-driver?',
      hint: 'Free extra mobile key',
      value: {'@path': '/answers/shareKey'},
    });
  } else {
    defaultAnswers.cabin = parsed.isGroup ? 'group' : parsed.isAirportOrFast ? 'sport' : 'balanced';
    controlIds.push('q_cabin');
    controlComponents.push({
      id: 'q_cabin',
      component: 'ChoiceChips',
      question: 'What kind of drive fits best?',
      options: [
        {value: 'sport', label: 'Fast & sharp', hint: 'BMW M4 or 911 Cabrio'},
        {value: 'balanced', label: 'Easy highway cruiser', hint: 'Roomy luggage & smooth ride'},
        {value: 'group', label: 'Space for everyone', hint: '8 seats + sliding doors'},
      ],
      value: {'@path': '/answers/cabin'},
    });

    defaultAnswers.priority = parsed.isAirportOrFast ? 70 : 50;
    controlIds.push('q_priority');
    controlComponents.push({
      id: 'q_priority',
      component: 'TradeoffSlider',
      question: 'Where should we land on budget vs thrill?',
      minLabel: 'Cheapest',
      maxLabel: 'Most fun',
      value: {'@path': '/answers/priority'},
    });

    defaultAnswers.unlimitedKm = parsed.isLongDrive;
    controlIds.push('q_km');
    controlComponents.push({
      id: 'q_km',
      component: 'YesNoToggle',
      question: 'Include unlimited kilometres?',
      hint: parsed.isLongDrive
        ? 'Recommended for 400+ km round trips'
        : 'Handy if you might take a detour',
      value: {'@path': '/answers/unlimitedKm'},
    });
  }

  const messages: AgentToRendererMessage[] = [
    {
      version: '1.0',
      createSurface: {
        surfaceId,
        catalogId: SEVENT_CATALOG_ID,
        sendDataModel: true,
      },
    },
    {
      version: '1.0',
      updateDataModel: {
        surfaceId,
        path: '/trip',
        value: {
          ...trip,
          routeLabel: `${trip.from} → ${trip.to}`,
        },
      },
    },
    {
      version: '1.0',
      updateDataModel: {
        surfaceId,
        path: '/answers',
        value: defaultAnswers,
      },
    },
    // Progressive chunk 1: root + inferred facts
    {
      version: '1.0',
      updateComponents: {
        surfaceId,
        components: [
          {
            id: 'root',
            component: 'PlanScreen',
            title: parsed.title,
            subtitle: parsed.subtitle,
            children: ['understood'],
          },
          {
            id: 'understood',
            component: 'UnderstoodChips',
            items: understoodItems,
          },
        ],
      },
    },
  ];

  // Stream each question control incrementally so the user can watch A2UI progressive rendering!
  const visibleChildren = ['understood'];
  for (let i = 0; i < controlComponents.length; i++) {
    const id = controlIds[i];
    visibleChildren.push(id);
    messages.push({
      version: '1.0',
      updateComponents: {
        surfaceId,
        components: [
          {
            id: 'root',
            component: 'PlanScreen',
            title: parsed.title,
            subtitle: parsed.subtitle,
            children: [...visibleChildren],
          },
          controlComponents[i],
        ],
      },
    });
  }

  // Final chunk: ActionBar binding /trip and /answers in its A2UI event context
  visibleChildren.push('plan_actions');
  messages.push({
    version: '1.0',
    updateComponents: {
      surfaceId,
      components: [
        {
          id: 'root',
          component: 'PlanScreen',
          title: parsed.title,
          subtitle: parsed.subtitle,
          children: [...visibleChildren],
        },
        {
          id: 'plan_actions',
          component: 'ActionBar',
          hint: 'Smart defaults are already set — tweak anything or continue.',
          primaryLabel: 'Show my 3 options',
          primaryAction: {
            event: {
              name: 'submit_plan',
              context: {
                trip: {'@path': '/trip'},
                answers: {'@path': '/answers'},
              },
            },
          },
          secondaryLabel: 'Edit trip',
          secondaryAction: {
            event: {
              name: 'start_over',
            },
          },
        },
      ],
    },
  });

  return messages;
}

interface OfferSpec {
  id: string;
  tag: string;
  recommended?: boolean;
  vehicle: VehicleId;
  cover: CoverId;
  extras: ExtraId[];
  why: string;
  risks: RiskItem[];
}

function buildTailoredOffers(
  trip: TripFacts,
  answers: Record<string, unknown>,
): {headline: string; offers: OfferSpec[]} {
  const priority = typeof answers.priority === 'number' ? answers.priority : 55;
  const preferHighCover = priority >= 65 || Boolean(answers.worryFreeCover);
  const preferBudget = priority <= 30;

  if (trip.kind === 'moving') {
    const loadExtras: ExtraId[] =
      answers.loadHelpers === 'full_kit'
        ? ['blankets_straps', 'hand_truck']
        : answers.loadHelpers === 'none'
          ? []
          : ['blankets_straps'];

    return {
      headline: 'Three ways to move smoothly',
      offers: [
        {
          id: 'offer_1',
          tag: 'Best fit',
          recommended: true,
          vehicle: 'van',
          cover: answers.worryFreeCover === false ? 'smart' : 'worry_free',
          extras: loadExtras,
          why: 'Fits the sofa in one trip with zero excess on loading bumps.',
          risks: [
            {risk: 'Scrape inside cargo bay', covered: answers.worryFreeCover !== false},
            {risk: 'Kerb clip while parking', covered: true},
            {risk: 'Windscreen chip on ring road', covered: true},
          ],
        },
        {
          id: 'offer_2',
          tag: 'Cheapest that works',
          vehicle: 'van',
          cover: 'basic',
          extras: loadExtras.slice(0, 1),
          why: 'Same 12 m³ Iveco cargo space at the lowest hourly total.',
          risks: [
            {risk: 'Scrape inside cargo bay', covered: false},
            {risk: 'Tyre puncture near construction', covered: false},
            {risk: 'Major collision above €1,500', covered: true},
          ],
        },
        {
          id: 'offer_3',
          tag: 'Easier to park',
          vehicle: 'minivan',
          cover: 'smart',
          extras: [...loadExtras.slice(0, 1), 'second_key'],
          why: 'Tighter turning circle if boxes only — too tight for a full sofa.',
          risks: [
            {risk: 'Windscreen & tyres', covered: true},
            {risk: 'Scuff above €300 excess', covered: true},
            {risk: 'Interior loading dent', covered: false},
          ],
        },
      ],
    };
  }

  if (trip.conditions.includes('snow likely')) {
    const winterExtras: ExtraId[] = ['winter_tyres'];
    if (answers.snowChains !== false) winterExtras.push('snow_chains');
    if (answers.gear === 'skis') winterExtras.push('roof_box');

    const bestVehicle: VehicleId =
      answers.gear === 'group_gear' ? 'minivan' : priority > 65 ? 'cabrio' : 'minivan';

    return {
      headline: 'Three ways to do the lake',
      offers: [
        {
          id: 'offer_1',
          tag: 'Best fit',
          recommended: true,
          vehicle: bestVehicle,
          cover: preferBudget ? 'smart' : 'worry_free',
          extras: winterExtras,
          why:
            bestVehicle === 'cabrio'
              ? 'AWD 911 grip on snowy climbs with heated comfort and zero excess.'
              : 'AWD grip, loads of room for winter gear, and calm alpine handling.',
          risks: [
            {risk: 'Stone chip from winter grit', covered: true},
            {risk: 'Slip on icy car park', covered: true},
            {risk: 'Underbody scrape on snowbank', covered: !preferBudget},
          ],
        },
        {
          id: 'offer_2',
          tag: 'Cheapest that works',
          vehicle: 'minivan',
          cover: 'basic',
          extras: ['winter_tyres'],
          why: 'Keeps the total lean while still carrying all your alpine kit.',
          risks: [
            {risk: 'Stone chip on windscreen', covered: false},
            {risk: 'Tyre sidewall cut on slush', covered: false},
            {risk: 'Major collision above €1,500', covered: true},
          ],
        },
        {
          id: 'offer_3',
          tag: 'Most fun',
          vehicle: bestVehicle === 'cabrio' ? 'coupe' : 'cabrio',
          cover: 'smart',
          extras: ['winter_tyres', ...(answers.snowChains ? (['snow_chains'] as ExtraId[]) : [])],
          why: 'Sharp mountain road feel with glass and tyres covered.',
          risks: [
            {risk: 'Grit chip on windscreen', covered: true},
            {risk: 'Winter tyre damage', covered: true},
            {risk: 'Underbody scrape', covered: false},
          ],
        },
      ],
    };
  }

  if (trip.kind === 'track') {
    const shareExtra: ExtraId[] = answers.shareKey ? ['second_key'] : [];
    const primaryVehicle: VehicleId =
      answers.vibe === 'road_legal'
        ? 'cabrio'
        : answers.vibe === 'coupe_fun'
          ? 'coupe'
          : 'formula';

    return {
      headline: 'Three ways to hit the circuit',
      offers: [
        {
          id: 'offer_1',
          tag: 'Best fit',
          recommended: true,
          vehicle: primaryVehicle,
          cover: 'worry_free',
          extras: shareExtra,
          why:
            primaryVehicle === 'formula'
              ? 'Pure single-seater downforce and V6 howl with €0 excess.'
              : 'Track-ready pace you can drive straight out of Munich.',
          risks: [
            {risk: 'Gravel trap stone chips', covered: true},
            {risk: 'Tyre wear & puncture', covered: true},
            {risk: 'Track-day kerb scrape', covered: true},
          ],
        },
        {
          id: 'offer_2',
          tag: 'Cheapest thrill',
          vehicle: 'coupe',
          cover: 'smart',
          extras: shareExtra,
          why: 'Twin-turbo M4 speed at less than half the Formula rate.',
          risks: [
            {risk: 'Windscreen stone chip', covered: true},
            {risk: 'Tyre damage', covered: true},
            {risk: 'Underbody kerb hit', covered: false},
          ],
        },
        {
          id: 'offer_3',
          tag: 'Open-top icon',
          vehicle: primaryVehicle === 'cabrio' ? 'formula' : 'cabrio',
          cover: 'worry_free',
          extras: shareExtra,
          why: '450 hp AWD flat-six for the drive there and hot laps.',
          risks: [
            {risk: 'Stone chip at high speed', covered: true},
            {risk: 'Tyre & rim scuff', covered: true},
            {risk: 'Full €0 excess cover', covered: true},
          ],
        },
      ],
    };
  }

  // Default: sport / airport / highway / weekend getaway
  const baseExtras: ExtraId[] = [];
  if (answers.unlimitedKm) baseExtras.push('unlimited_km');

  const bestVehicle: VehicleId =
    answers.cabin === 'group'
      ? 'minivan'
      : answers.cabin === 'sport' || priority >= 65
        ? 'coupe'
        : 'minivan';

  const bestCover: CoverId = preferHighCover ? 'worry_free' : preferBudget ? 'basic' : 'smart';

  return {
    headline: `Three ways to ${trip.to}`,
    offers: [
      {
        id: 'offer_1',
        tag: 'Best fit',
        recommended: true,
        vehicle: bestVehicle,
        cover: bestCover,
        extras: baseExtras,
        why:
          bestVehicle === 'coupe'
            ? 'Quick, composed on the Autobahn, and sized right for your bags.'
            : 'Relaxed highway cabin with generous luggage room and calm pricing.',
        risks: [
          {risk: 'Motorway windscreen chip', covered: bestCover !== 'basic'},
          {risk: 'Tight car-park door ding', covered: bestCover === 'worry_free'},
          {risk: 'Tyre puncture on trip', covered: bestCover !== 'basic'},
        ],
      },
      {
        id: 'offer_2',
        tag: 'Cheapest that works',
        vehicle: 'minivan',
        cover: 'basic',
        extras: baseExtras,
        why: 'Lowest total for the whole trip with plenty of spare boot space.',
        risks: [
          {risk: 'Windscreen chip on Autobahn', covered: false},
          {risk: 'Tyre puncture', covered: false},
          {risk: 'Major collision above €1,500', covered: true},
        ],
      },
      {
        id: 'offer_3',
        tag: 'Most memorable',
        vehicle: 'cabrio',
        cover: 'worry_free',
        extras: baseExtras,
        why: 'Open-top 911 4S with AWD poise and €0 excess peace of mind.',
        risks: [
          {risk: 'Motorway stone chip', covered: true},
          {risk: 'Parking garage scuff', covered: true},
          {risk: 'Tyres, glass & underbody', covered: true},
        ],
      },
    ],
  };
}

/**
 * Generates progressive A2UI v1.0 messages for Step 2 (Offer Deck).
 */
export function generateOfferMessages(
  trip: TripFacts,
  answers: Record<string, unknown>,
): AgentToRendererMessage[] {
  const surfaceId = SURFACE_IDS.offer;
  const {headline, offers} = buildTailoredOffers(trip, answers);
  const summary = `${trip.from} → ${trip.to} · ${trip.when} · ≈ ${trip.distanceKm} km`;

  const messages: AgentToRendererMessage[] = [
    {
      version: '1.0',
      createSurface: {
        surfaceId,
        catalogId: SEVENT_CATALOG_ID,
        sendDataModel: true,
      },
    },
    {
      version: '1.0',
      updateDataModel: {
        surfaceId,
        path: '/trip',
        value: {
          ...trip,
          routeLabel: `${trip.from} → ${trip.to}`,
        },
      },
    },
    {
      version: '1.0',
      updateDataModel: {
        surfaceId,
        path: '/answers',
        value: answers,
      },
    },
  ];

  // Progressively stream each RentalOptionCard!
  const visibleChildren: string[] = [];
  for (const offer of offers) {
    visibleChildren.push(offer.id);
    messages.push({
      version: '1.0',
      updateComponents: {
        surfaceId,
        components: [
          {
            id: 'root',
            component: 'OfferDeck',
            headline,
            summary,
            children: [...visibleChildren],
          },
          {
            id: offer.id,
            component: 'RentalOptionCard',
            tag: offer.tag,
            recommended: Boolean(offer.recommended),
            vehicle: offer.vehicle,
            cover: offer.cover,
            extras: offer.extras,
            why: offer.why,
            risks: offer.risks,
            durationUnit: {'@path': '/trip/durationUnit'},
            durationAmount: {'@path': '/trip/durationAmount'},
            onSelect: {
              event: {
                name: 'select_offer',
                context: {
                  offerId: offer.id,
                  tag: offer.tag,
                  vehicle: offer.vehicle,
                  cover: offer.cover,
                  extras: offer.extras,
                  why: offer.why,
                  trip: {'@path': '/trip'},
                },
              },
            },
          },
        ],
      },
    });
  }

  visibleChildren.push('offer_actions');
  messages.push({
    version: '1.0',
    updateComponents: {
      surfaceId,
      components: [
        {
          id: 'root',
          component: 'OfferDeck',
          headline,
          summary,
          children: [...visibleChildren],
        },
        {
          id: 'offer_actions',
          component: 'ActionBar',
          hint: 'Every total includes the under-23 driver fee — zero surprise extras.',
          primaryLabel: 'Start a new trip',
          primaryAction: {
            event: {name: 'start_over'},
          },
          secondaryLabel: 'Change answers',
          secondaryAction: {
            event: {name: 'back_to_plan'},
          },
        },
      ],
    },
  });

  return messages;
}

/**
 * Generates A2UI v1.0 messages for Step 3 (Confirm & Digital Key).
 */
export function generateKeyMessages(
  trip: TripFacts,
  selection: OfferSelection,
): AgentToRendererMessage[] {
  const surfaceId = SURFACE_IDS.key;
  return [
    {
      version: '1.0',
      createSurface: {
        surfaceId,
        catalogId: SEVENT_CATALOG_ID,
        sendDataModel: true,
      },
    },
    {
      version: '1.0',
      updateDataModel: {
        surfaceId,
        path: '/trip',
        value: {
          ...trip,
          routeLabel: `${trip.from} → ${trip.to}`,
        },
      },
    },
    {
      version: '1.0',
      updateDataModel: {
        surfaceId,
        path: '/booking',
        value: {
          unlocked: false,
          code: '',
          pickupBay: '',
        },
      },
    },
    {
      version: '1.0',
      updateComponents: {
        surfaceId,
        components: [
          {
            id: 'root',
            component: 'KeyConfirmCard',
            vehicle: selection.vehicle,
            cover: selection.cover,
            extras: selection.extras,
            tag: selection.tag,
            when: {'@path': '/trip/when'},
            route: {'@path': '/trip/routeLabel'},
            durationUnit: {'@path': '/trip/durationUnit'},
            durationAmount: {'@path': '/trip/durationAmount'},
            unlocked: {'@path': '/booking/unlocked'},
            pickupBay: {'@path': '/booking/pickupBay'},
            bookingCode: {'@path': '/booking/code'},
            onConfirm: {
              event: {
                name: 'confirm_booking',
                context: {
                  offerId: selection.offerId,
                  vehicle: selection.vehicle,
                  cover: selection.cover,
                  extras: selection.extras,
                  trip: {'@path': '/trip'},
                },
              },
            },
            onBack: {
              event: {name: 'back_to_offers'},
            },
            onRestart: {
              event: {name: 'start_over'},
            },
          },
        ],
      },
    },
  ];
}

/**
 * Generates a pure `updateDataModel` A2UI v1.0 message to activate the digital key!
 * No `updateComponents` needed — A2UI's reactive binder updates KeyConfirmCard in place.
 */
export function generateUnlockMessages(vehicle: VehicleId): AgentToRendererMessage[] {
  const bayByVehicle: Record<VehicleId, string> = {
    coupe: 'Munich Central · Deck P1, Bay 07',
    van: 'Munich East Cargo Hub · Gate B, Bay 03',
    minivan: 'Munich Central · Deck P2, Bay 19',
    cabrio: 'Munich Central · Deck P1, Bay 01',
    formula: 'Salzburgring Paddock · Pit Box 04',
  };
  const randomDigits = Math.floor(1000 + Math.random() * 8999);

  return [
    {
      version: '1.0',
      updateDataModel: {
        surfaceId: SURFACE_IDS.key,
        path: '/booking',
        value: {
          unlocked: true,
          code: `SVT-${randomDigits}`,
          pickupBay: bayByVehicle[vehicle] ?? 'Munich Central · Deck P2, Bay 14',
        },
      },
    },
  ];
}
