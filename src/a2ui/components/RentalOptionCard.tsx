import {useState} from 'react';
import {z} from 'zod';
import {CommonSchemas} from '@a2ui/web_core/v1_0';
import {createComponentImplementation} from '@a2ui/react';
import {ArrowRight, ChevronDown, ChevronUp, ShieldAlert, ShieldCheck} from 'lucide-react';
import {
  COVERS,
  COVER_IDS,
  EXTRAS,
  EXTRA_IDS,
  VEHICLES,
  VEHICLE_IDS,
  formatEuro,
  priceOption,
  type CoverId,
  type DurationUnit,
  type ExtraId,
  type VehicleId,
} from '../../domain/fleet';
import {VehicleArt} from '../../domain/vehicle-art';

export const RentalOptionCardApi = {
  name: 'RentalOptionCard',
  schema: z.object({
    tag: z.string().describe('2–3 words: Best fit, Cheapest that works, Most comfy'),
    recommended: z.boolean().optional(),
    vehicle: z.enum(VEHICLE_IDS),
    cover: z.enum(COVER_IDS),
    extras: z.array(z.enum(EXTRA_IDS)).max(4),
    why: z.string().describe('One concrete sentence on why this fits the trip'),
    risks: z
      .array(
        z.object({
          risk: z.string().describe('Trip-specific risk, e.g. stone chip on the pass'),
          covered: z.boolean(),
        }),
      )
      .min(2)
      .max(3),
    durationUnit: CommonSchemas.DynamicString.describe('Bound to {"@path": "/trip/durationUnit"}'),
    durationAmount: CommonSchemas.DynamicNumber.describe(
      'Bound to {"@path": "/trip/durationAmount"}',
    ),
    onSelect: CommonSchemas.Action.describe('A2UI action dispatched when user picks this option'),
  }),
  allowedParents: ['OfferDeck', 'Column'],
};

export const RentalOptionCard = createComponentImplementation(RentalOptionCardApi, ({props}) => {
  const [showBreakdown, setShowBreakdown] = useState(false);

  const vehicleId = props.vehicle as VehicleId;
  const coverId = props.cover as CoverId;
  const extraIds = (props.extras ?? []) as ExtraId[];

  const vehicle = VEHICLES[vehicleId] ?? VEHICLES.coupe;
  const cover = COVERS[coverId] ?? COVERS.basic;
  const durationUnit: DurationUnit = props.durationUnit === 'hours' ? 'hours' : 'days';
  const durationAmount = typeof props.durationAmount === 'number' ? props.durationAmount : 2;

  // Deterministic client-side pricing — the agent never generates euro amounts.
  const priced = priceOption(vehicleId, coverId, extraIds, {
    unit: durationUnit,
    amount: durationAmount,
  });

  return (
    <article className={`a2ui-option-card ${props.recommended ? 'is-recommended' : ''}`}>
      <div className="a2ui-option-top">
        <span className={`a2ui-option-tag ${props.recommended ? 'is-recommended' : ''}`}>
          {props.tag}
        </span>
        <div className="a2ui-option-price">
          <span className="a2ui-price-total">{formatEuro(priced.total)}</span>
          <span className="a2ui-price-sub">
            total · max excess {formatEuro(priced.excess)}
          </span>
        </div>
      </div>

      <div className="a2ui-option-hero">
        <div className="a2ui-option-meta">
          <h3 className="a2ui-vehicle-name">{vehicle.name}</h3>
          <p className="a2ui-vehicle-sub">
            {vehicle.category} · {vehicle.drive} · {vehicle.seats} seats
          </p>
        </div>
        <VehicleArt
          vehicleId={vehicleId}
          accent={props.recommended ? '#232220' : '#3E3C38'}
          className="a2ui-vehicle-svg"
        />
      </div>

      <p className="a2ui-option-why">{props.why}</p>

      <div className="a2ui-option-pills">
        <span className="a2ui-spec-pill is-cover">{cover.name} cover</span>
        {extraIds.map(id => (
          <span key={id} className="a2ui-spec-pill">
            {EXTRAS[id]?.name ?? id}
          </span>
        ))}
      </div>

      <ul className="a2ui-risk-list" aria-label="Trip risks and cover status">
        {(props.risks ?? []).map((item, idx) => (
          <li key={idx} className={`a2ui-risk-item ${item.covered ? 'is-covered' : 'is-uncovered'}`}>
            {item.covered ? (
              <ShieldCheck size={14} aria-hidden="true" />
            ) : (
              <ShieldAlert size={14} aria-hidden="true" />
            )}
            <span>{item.risk}</span>
            <span className="a2ui-risk-badge">{item.covered ? 'Covered' : 'On you'}</span>
          </li>
        ))}
      </ul>

      <div className="a2ui-option-footer">
        <button
          type="button"
          className="a2ui-breakdown-toggle"
          onClick={() => setShowBreakdown(v => !v)}
          aria-expanded={showBreakdown}
        >
          <span>Price breakdown</span>
          {showBreakdown ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        <button
          type="button"
          className={`a2ui-select-btn ${props.recommended ? 'is-primary' : ''}`}
          onClick={() => props.onSelect?.()}
        >
          <span>Pick this</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {showBreakdown && (
        <div className="a2ui-breakdown-drawer">
          {priced.lines.map((line, i) => (
            <div key={i} className="a2ui-breakdown-line">
              <span>{line.label}</span>
              <span className="a2ui-mono">{formatEuro(line.amount)}</span>
            </div>
          ))}
          <div className="a2ui-breakdown-note">
            Calculated deterministically on the client from catalog IDs — never generated by the LLM.
          </div>
        </div>
      )}
    </article>
  );
});
