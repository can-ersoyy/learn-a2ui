import {z} from 'zod';
import {CommonSchemas} from '@a2ui/web_core/v1_0';
import {createComponentImplementation} from '@a2ui/react';

export const TradeoffSliderApi = {
  name: 'TradeoffSlider',
  schema: z.object({
    question: CommonSchemas.DynamicString.describe('Trade-off question'),
    minLabel: z.string().describe('Left pole label, e.g. Cheapest'),
    maxLabel: z.string().describe('Right pole label, e.g. Comfiest'),
    value: CommonSchemas.DynamicNumber.describe('Bound to {"@path": "/answers/<key>"}, 0–100'),
  }),
  allowedParents: ['PlanScreen', 'Column'],
};

export const TradeoffSlider = createComponentImplementation(
  TradeoffSliderApi,
  ({props, accessibilityRef}) => {
    const val = typeof props.value === 'number' ? props.value : 50;

    const posture =
      val < 35
        ? `Leaning ${props.minLabel.toLowerCase()}`
        : val > 65
          ? `Leaning ${props.maxLabel.toLowerCase()}`
          : 'Balanced';

    return (
      <div className="a2ui-control-card">
        <div className="a2ui-slider-header">
          <span className="a2ui-control-question">{props.question}</span>
          <span className="a2ui-slider-badge">{posture}</span>
        </div>
        <input
          ref={accessibilityRef}
          type="range"
          min={0}
          max={100}
          step={5}
          value={val}
          onChange={e => props.setValue?.(Number(e.target.value))}
          className="a2ui-range-input"
          aria-label={props.question ?? 'Trade-off preference'}
        />
        <div className="a2ui-slider-poles">
          <span>{props.minLabel}</span>
          <span>{props.maxLabel}</span>
        </div>
      </div>
    );
  },
);
