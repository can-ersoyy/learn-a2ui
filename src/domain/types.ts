import type {CoverId, DurationUnit, ExtraId, VehicleId} from './fleet';

export type TripKind = 'getaway' | 'long_drive' | 'moving' | 'city' | 'track' | 'other';

export interface TripFacts {
  summary: string;
  when: string;
  kind: TripKind;
  durationUnit: DurationUnit;
  durationAmount: number;
  distanceKm: number;
  conditions: string[];
  from: string;
  to: string;
  startDate: string;
}

export interface RiskItem {
  risk: string;
  covered: boolean;
}

export interface OfferSelection {
  offerId: string;
  tag: string;
  vehicle: VehicleId;
  cover: CoverId;
  extras: ExtraId[];
  why: string;
  risks: RiskItem[];
}

export type FlowStage = 'compose' | 'plan' | 'offer' | 'key' | 'unlocked';

export type AgentMode = 'local' | 'live';

export type StreamSpeed = 'realistic' | 'slow' | 'instant';

export type WireDirection = 'agent_to_renderer' | 'renderer_to_agent' | 'error';

export interface WireLogEntry {
  id: string;
  timestamp: number;
  direction: WireDirection;
  kind:
    | 'createSurface'
    | 'updateDataModel'
    | 'updateComponents'
    | 'deleteSurface'
    | 'action'
    | 'error';
  surfaceId?: string;
  summary: string;
  payload: unknown;
}
