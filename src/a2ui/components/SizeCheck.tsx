import {z} from 'zod';
import {createComponentImplementation} from '@a2ui/react';
import {CheckCircle2, Package, XCircle} from 'lucide-react';
import {VEHICLE_IDS, VEHICLES, type VehicleId} from '../../domain/fleet';

export const SizeCheckApi = {
  name: 'SizeCheck',
  schema: z.object({
    item: z.string().describe('Bulky item name, e.g. 3-seat sofa'),
    size: z.string().describe('Estimated dimensions, e.g. ≈ 2.1 m long'),
    fits: z.array(z.enum(VEHICLE_IDS)).describe('Vehicle IDs that fit this item'),
    tooSmall: z.array(z.enum(VEHICLE_IDS)).describe('Vehicle IDs that cannot fit this item'),
  }),
  allowedParents: ['PlanScreen', 'Column'],
};

export const SizeCheck = createComponentImplementation(SizeCheckApi, ({props}) => {
  const fits = (props.fits ?? []) as VehicleId[];
  const tooSmall = (props.tooSmall ?? []) as VehicleId[];

  return (
    <div className="a2ui-control-card a2ui-size-check">
      <div className="a2ui-size-header">
        <span className="a2ui-size-icon" aria-hidden="true">
          <Package size={16} />
        </span>
        <div>
          <div className="a2ui-control-question">Cargo fit check: {props.item}</div>
          <div className="a2ui-choice-hint">{props.size}</div>
        </div>
      </div>
      <div className="a2ui-size-rows">
        {fits.map(id => (
          <span key={`fit-${id}`} className="a2ui-size-pill is-fit">
            <CheckCircle2 size={13} aria-hidden="true" />
            {VEHICLES[id]?.name ?? id} fits
          </span>
        ))}
        {tooSmall.map(id => (
          <span key={`small-${id}`} className="a2ui-size-pill is-too-small">
            <XCircle size={13} aria-hidden="true" />
            {VEHICLES[id]?.name ?? id} too tight
          </span>
        ))}
      </div>
    </div>
  );
});
