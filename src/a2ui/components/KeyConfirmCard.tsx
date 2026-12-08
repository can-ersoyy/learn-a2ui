import {useState} from 'react';
import {z} from 'zod';
import {CommonSchemas} from '@a2ui/web_core/v1_0';
import {createComponentImplementation} from '@a2ui/react';
import {ArrowLeft, Check, KeyRound, MapPin, ShieldCheck} from 'lucide-react';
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

export const KeyConfirmCardApi = {
  name: 'KeyConfirmCard',
  schema: z.object({
    vehicle: z.enum(VEHICLE_IDS),
    cover: z.enum(COVER_IDS),
    extras: z.array(z.enum(EXTRA_IDS)).max(4),
    tag: z.string(),
    when: CommonSchemas.DynamicString.describe('Bound to {"@path": "/trip/when"}'),
    route: CommonSchemas.DynamicString.describe('Bound to {"@path": "/trip/routeLabel"}'),
    durationUnit: CommonSchemas.DynamicString.describe('Bound to {"@path": "/trip/durationUnit"}'),
    durationAmount: CommonSchemas.DynamicNumber.describe(
      'Bound to {"@path": "/trip/durationAmount"}',
    ),
    unlocked: CommonSchemas.DynamicBoolean.describe('Bound to {"@path": "/booking/unlocked"}'),
    pickupBay: CommonSchemas.DynamicString.optional().describe(
      'Bound to {"@path": "/booking/pickupBay"}',
    ),
    bookingCode: CommonSchemas.DynamicString.optional().describe(
      'Bound to {"@path": "/booking/code"}',
    ),
    onConfirm: CommonSchemas.Action.describe('A2UI action dispatched when user slides to unlock'),
    onBack: CommonSchemas.Action.optional().describe('A2UI action to return to offers'),
    onRestart: CommonSchemas.Action.optional().describe('A2UI action to plan another trip'),
  }),
  allowedParents: ['Surface', 'Column'],
};

export const KeyConfirmCard = createComponentImplementation(KeyConfirmCardApi, ({props}) => {
  const [slideProgress, setSlideProgress] = useState(0);
  const unlocked = Boolean(props.unlocked);

  const vehicleId = props.vehicle as VehicleId;
  const coverId = props.cover as CoverId;
  const extraIds = (props.extras ?? []) as ExtraId[];

  const vehicle = VEHICLES[vehicleId] ?? VEHICLES.coupe;
  const cover = COVERS[coverId] ?? COVERS.basic;
  const durationUnit: DurationUnit = props.durationUnit === 'hours' ? 'hours' : 'days';
  const durationAmount = typeof props.durationAmount === 'number' ? props.durationAmount : 2;
  const priced = priceOption(vehicleId, coverId, extraIds, {
    unit: durationUnit,
    amount: durationAmount,
  });

  const handleSlideChange = (nextVal: number) => {
    setSlideProgress(nextVal);
    if (nextVal >= 92 && !unlocked) {
      setSlideProgress(100);
      props.onConfirm?.();
    }
  };

  return (
    <section className={`a2ui-key-card ${unlocked ? 'is-unlocked' : ''}`}>
      <header className="a2ui-screen-header">
        <span className="a2ui-step-kicker">
          {unlocked ? 'Digital key active' : 'Step 3 · Confirm & unlock'}
        </span>
        <h2 className="a2ui-screen-title">
          {unlocked ? `${vehicle.name} is yours` : `Ready for ${vehicle.name}?`}
        </h2>
        <p className="a2ui-screen-subtitle">
          {props.route} · {props.when}
        </p>
      </header>

      <div className={`a2ui-key-stage ${unlocked ? 'is-unlocked' : ''}`}>
        <VehicleArt
          vehicleId={vehicleId}
          accent={unlocked ? '#FF5F00' : '#242320'}
          className="a2ui-key-svg"
        />
        <div className="a2ui-key-stage-caption">
          <span>{vehicle.category}</span>
          <span className="a2ui-mono">{formatEuro(priced.total)}</span>
        </div>
      </div>

      {unlocked ? (
        <div className="a2ui-key-pass">
          <div className="a2ui-key-pass-row">
            <span className="a2ui-key-pass-badge">
              <KeyRound size={15} />
              <span>NFC / Mobile Key Live</span>
            </span>
            <span className="a2ui-mono a2ui-key-code">{props.bookingCode || 'SVT-9421'}</span>
          </div>
          <div className="a2ui-key-bay">
            <MapPin size={15} />
            <span>{props.pickupBay || 'Munich Central · Deck P2, Bay 14'}</span>
          </div>
          <p className="a2ui-key-note">
            Notice how the agent only sent an <code>updateDataModel</code> message to flip{' '}
            <code>/booking/unlocked</code> — A2UI updated this component reactively without
            re-streaming the layout tree.
          </p>
          {props.onRestart && (
            <button
              type="button"
              className="a2ui-primary-btn"
              onClick={() => props.onRestart?.()}
            >
              Plan another trip
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="a2ui-key-summary">
            <div className="a2ui-key-summary-row">
              <span>
                <ShieldCheck size={14} aria-hidden="true" /> {cover.name} cover (max excess{' '}
                {formatEuro(priced.excess)})
              </span>
              <span className="a2ui-mono">{formatEuro(priced.total)}</span>
            </div>
            {extraIds.length > 0 && (
              <div className="a2ui-key-extras">
                Extras: {extraIds.map(id => EXTRAS[id]?.name ?? id).join(' · ')}
              </div>
            )}
          </div>

          <div className="a2ui-slide-box">
            <div className="a2ui-slide-track">
              <div
                className="a2ui-slide-fill"
                style={{width: `${Math.max(12, slideProgress)}%`}}
              />
              <span className="a2ui-slide-label">
                {slideProgress >= 92 ? (
                  <>
                    <Check size={15} /> Unlocking key...
                  </>
                ) : (
                  'Slide to get your digital key →'
                )}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={slideProgress}
                onChange={e => handleSlideChange(Number(e.target.value))}
                onPointerUp={() => {
                  if (slideProgress < 92) setSlideProgress(0);
                }}
                aria-label="Slide to confirm booking and get digital key"
                className="a2ui-slide-input"
              />
            </div>

            <div className="a2ui-key-fallback-row">
              {props.onBack && (
                <button
                  type="button"
                  className="a2ui-ghost-btn"
                  onClick={() => props.onBack?.()}
                >
                  <ArrowLeft size={14} /> Back to offers
                </button>
              )}
              <button
                type="button"
                className="a2ui-text-confirm-btn"
                onClick={() => {
                  setSlideProgress(100);
                  props.onConfirm?.();
                }}
              >
                Or tap to confirm
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
});
