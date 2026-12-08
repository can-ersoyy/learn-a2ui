/**
 * Demo fleet, cover tiers, and extras inspired by feelinLit/sevent.
 *
 * Key architectural boundary:
 * The AI agent ONLY selects catalog IDs (vehicle, cover, extras).
 * Every euro shown in the UI is deterministically calculated by `priceOption()`
 * on the client from the surface DataModel, so prices are never hallucinated
 * and mandatory fees (like the under-23 driver fee) are always transparent.
 */

export type VehicleId = 'coupe' | 'van' | 'minivan' | 'cabrio' | 'formula';
export type CoverId = 'basic' | 'smart' | 'worry_free';
export type ExtraId =
  | 'winter_tyres'
  | 'snow_chains'
  | 'roof_box'
  | 'child_seat'
  | 'blankets_straps'
  | 'hand_truck'
  | 'unlimited_km'
  | 'second_key';

export type DurationUnit = 'hours' | 'days';

export interface Vehicle {
  id: VehicleId;
  name: string;
  category: string;
  seats: number;
  luggage: string;
  range: string;
  traits: string[];
  perDay: number;
  perHour: number;
  drive: 'AWD' | 'FWD' | 'RWD';
  maxKmTrip: number | null;
}

export const VEHICLES: Record<VehicleId, Vehicle> = {
  coupe: {
    id: 'coupe',
    name: 'BMW M4',
    category: 'Sports coupe',
    seats: 4,
    luggage: '2 medium suitcases',
    range: '600 km',
    traits: ['twin-turbo inline-six', 'fast motorway cruising', 'heated seats', 'sporty handling'],
    perDay: 149,
    perHour: 31,
    drive: 'RWD',
    maxKmTrip: null,
  },
  van: {
    id: 'van',
    name: 'Iveco Daily',
    category: 'Cargo van, 12 m³',
    seats: 3,
    luggage: 'a 3-seat sofa, bed & 20 boxes',
    range: '500 km',
    traits: ['fits a 3-seat sofa', 'low loading floor', 'hourly rental', 'tie-down rails'],
    perDay: 89,
    perHour: 19,
    drive: 'RWD',
    maxKmTrip: null,
  },
  minivan: {
    id: 'minivan',
    name: 'Mercedes Vito',
    category: '8-seat minivan',
    seats: 8,
    luggage: '6 suitcases + skis or bikes',
    range: '650 km',
    traits: ['8 seats', 'sliding doors', 'winter-ready cabin', 'group & gear trips'],
    perDay: 85,
    perHour: 17,
    drive: 'AWD',
    maxKmTrip: null,
  },
  cabrio: {
    id: 'cabrio',
    name: 'Porsche 911 4S Cabrio',
    category: 'Sports convertible',
    seats: 2,
    luggage: '2 weekend bags',
    range: '550 km',
    traits: ['all-wheel drive grip', '450 hp flat-six', 'retractable roof', 'alpine & coastal drives'],
    perDay: 189,
    perHour: 39,
    drive: 'AWD',
    maxKmTrip: null,
  },
  formula: {
    id: 'formula',
    name: 'Formula 2',
    category: 'Open-wheel race car',
    seats: 1,
    luggage: 'helmet & race suit',
    range: '300 km',
    traits: ['single-seater', 'track day only', 'aero downforce', 'high-revving V6'],
    perDay: 349,
    perHour: 75,
    drive: 'RWD',
    maxKmTrip: 300,
  },
};

export interface Cover {
  id: CoverId;
  name: string;
  excess: number;
  perDay: number;
  covers: string[];
}

export const COVERS: Record<CoverId, Cover> = {
  basic: {
    id: 'basic',
    name: 'Basic',
    excess: 1500,
    perDay: 0,
    covers: ['collision damage above €1,500', 'theft above €1,500'],
  },
  smart: {
    id: 'smart',
    name: 'Smart',
    excess: 300,
    perDay: 14,
    covers: ['collision above €300', 'theft above €300', 'glass & windscreen', 'tyres'],
  },
  worry_free: {
    id: 'worry_free',
    name: 'Worry-free',
    excess: 0,
    perDay: 24,
    covers: [
      'any damage, €0 to pay',
      'glass, windscreen & tyres',
      'underbody & roof',
      'loading damage inside cabin',
    ],
  },
};

export interface Extra {
  id: ExtraId;
  name: string;
  perDay?: number;
  once?: number;
}

export const EXTRAS: Record<ExtraId, Extra> = {
  winter_tyres: {id: 'winter_tyres', name: 'Winter tyres', perDay: 9},
  snow_chains: {id: 'snow_chains', name: 'Snow chains', once: 15},
  roof_box: {id: 'roof_box', name: 'Roof box', perDay: 12},
  child_seat: {id: 'child_seat', name: 'Child seat', perDay: 8},
  blankets_straps: {id: 'blankets_straps', name: 'Moving blankets + straps', once: 12},
  hand_truck: {id: 'hand_truck', name: 'Hand truck', once: 10},
  unlimited_km: {id: 'unlimited_km', name: 'Unlimited km', perDay: 11},
  second_key: {id: 'second_key', name: 'Share digital key', once: 0},
};

export const VEHICLE_IDS = Object.keys(VEHICLES) as [VehicleId, ...VehicleId[]];
export const COVER_IDS = Object.keys(COVERS) as [CoverId, ...CoverId[]];
export const EXTRA_IDS = Object.keys(EXTRAS) as [ExtraId, ...ExtraId[]];

/** Demo young-driver fee for a 22-year-old renter (illustrative values). */
export const YOUNG_DRIVER_PER_DAY = 12;

export interface Duration {
  unit: DurationUnit;
  amount: number;
}

export interface PriceLine {
  label: string;
  amount: number;
}

export interface PricedOption {
  lines: PriceLine[];
  total: number;
  excess: number;
}

export function priceOption(
  vehicleId: VehicleId,
  coverId: CoverId,
  extraIds: ExtraId[],
  duration: Duration,
): PricedOption {
  const vehicle = VEHICLES[vehicleId] ?? VEHICLES.coupe;
  const cover = COVERS[coverId] ?? COVERS.basic;
  const hourly = duration.unit === 'hours';
  const amountSafe = Math.max(1, Math.round(duration.amount || 1));
  const days = hourly ? 1 : amountSafe;
  const startedDays = Math.max(1, Math.ceil(amountSafe / 24));
  const lines: PriceLine[] = [];

  lines.push({
    label: hourly
      ? `${vehicle.name}, ${amountSafe} h`
      : `${vehicle.name}, ${days} ${days === 1 ? 'day' : 'days'}`,
    amount: hourly
      ? Math.min(vehicle.perHour * amountSafe, vehicle.perDay * startedDays)
      : vehicle.perDay * days,
  });

  if (cover.perDay > 0) {
    lines.push({
      label: `${cover.name} cover`,
      amount: hourly
        ? Math.min(Math.ceil((cover.perDay / 24) * amountSafe * 2), cover.perDay * startedDays)
        : cover.perDay * days,
    });
  }

  for (const id of extraIds) {
    const extra = EXTRAS[id];
    if (!extra) continue;
    const cost = extra.once ?? (extra.perDay ?? 0) * days;
    lines.push({label: extra.name, amount: cost});
  }

  lines.push({
    label: 'Under-23 driver fee',
    amount: hourly ? Math.ceil(YOUNG_DRIVER_PER_DAY / 2) : YOUNG_DRIVER_PER_DAY * days,
  });

  const total = lines.reduce((sum, item) => sum + item.amount, 0);
  return {lines, total, excess: cover.excess};
}

export function formatEuro(amount: number): string {
  return `€${amount.toLocaleString('en-IE')}`;
}

export function fleetForPrompt(): string {
  const vehicles = Object.values(VEHICLES)
    .map(
      v =>
        `- ${v.id}: ${v.name} (${v.category}); ${v.seats} seats; fits ${v.luggage}; range ${v.range}; ${v.drive}; ${v.traits.join(', ')}`,
    )
    .join('\n');
  const covers = Object.values(COVERS)
    .map(c => `- ${c.id}: ${c.name}; max excess €${c.excess}; covers ${c.covers.join(', ')}`)
    .join('\n');
  const extras = Object.values(EXTRAS)
    .map(e => `- ${e.id}: ${e.name}`)
    .join('\n');
  return `VEHICLES\n${vehicles}\n\nCOVERS\n${covers}\n\nEXTRAS\n${extras}`;
}
