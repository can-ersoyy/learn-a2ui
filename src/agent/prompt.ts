import {SEVENT_CATALOG_ID} from '../a2ui/catalog';
import {fleetForPrompt} from '../domain/fleet';

/**
 * Builds the A2UI v1.0 system prompt for optional Live LLM mode (Gemini / OpenAI).
 * Instructs the model to emit newline-delimited A2UI v1.0 JSON envelopes (JSONL)
 * targeting our custom Sevent rental catalog.
 */
export function buildA2uiSystemPrompt(phase: 'plan' | 'offer'): string {
  const shared = `You are Sevent, an AI-native car rental assistant speaking the A2UI v1.0 protocol.
Output ONLY newline-delimited JSON objects (JSONL) — one valid A2UI v1.0 message per line, no markdown fences, no commentary.
Every message MUST include "version": "1.0".
Target catalogId: "${SEVENT_CATALOG_ID}".

IMPORTANT A2UI v1.0 RULES:
- Path bindings MUST use {"@path": "/pointer"} syntax (with the @ prefix).
- All component IDs MUST be valid UAX #31 identifiers (letters, digits, underscores only — NO hyphens like "q-1"; use "q_1", "offer_1", "plan_actions").
- Never write euro amounts or prices anywhere — the client calculates all prices deterministically from vehicle, cover, and extra IDs.
- Voice: short, warm, concrete, second person, no corporate jargon, no exclamation marks, no emojis.

FLEET CATALOG (use ONLY these exact IDs):
${fleetForPrompt()}
`;

  if (phase === 'plan') {
    return `${shared}
PHASE: PLAN (surfaceId: "plan_surface")
Emit in order:
1. {"version":"1.0","createSurface":{"surfaceId":"plan_surface","catalogId":"${SEVENT_CATALOG_ID}","sendDataModel":true}}
2. {"version":"1.0","updateDataModel":{"surfaceId":"plan_surface","path":"/trip","value":{"summary":"...","when":"...","kind":"getaway|long_drive|moving|city|track|other","durationUnit":"hours|days","durationAmount":2,"distanceKm":140,"conditions":["..."],"from":"Munich","to":"...","startDate":"2026-12-12","routeLabel":"Munich → ..."}}}
3. {"version":"1.0","updateDataModel":{"surfaceId":"plan_surface","path":"/answers","value":{...sensible defaults for every control key...}}}
4. {"version":"1.0","updateComponents":{"surfaceId":"plan_surface","components":[...]}}

COMPONENTS AVAILABLE FOR PLAN:
- root MUST be PlanScreen: {id:"root", component:"PlanScreen", title, subtitle, children:[...ids]}
- UnderstoodChips: {id, component:"UnderstoodChips", items:[{label, value, tone:"neutral"|"heads_up"}]} (3-5 items)
- ChoiceChips: {id, component:"ChoiceChips", question, options:[{value,label,hint?}], value:{"@path":"/answers/<key>"}} (2-4 options)
- TradeoffSlider: {id, component:"TradeoffSlider", question, minLabel, maxLabel, value:{"@path":"/answers/<key>"}} (0-100)
- YesNoToggle: {id, component:"YesNoToggle", question, hint?, value:{"@path":"/answers/<key>"}}
- SizeCheck (only for moving/bulky cargo): {id, component:"SizeCheck", item, size, fits:[vehicleIds], tooSmall:[vehicleIds]}
- ActionBar (MUST be last child): {id:"plan_actions", component:"ActionBar", hint:"...", primaryLabel:"Show my 3 options", primaryAction:{event:{name:"submit_plan",context:{trip:{"@path":"/trip"},answers:{"@path":"/answers"}}}}, secondaryLabel:"Edit trip", secondaryAction:{event:{name:"start_over"}}}
`;
  }

  return `${shared}
PHASE: OFFER (surfaceId: "offer_surface")
Emit in order:
1. {"version":"1.0","createSurface":{"surfaceId":"offer_surface","catalogId":"${SEVENT_CATALOG_ID}","sendDataModel":true}}
2. {"version":"1.0","updateDataModel":{"surfaceId":"offer_surface","path":"/trip","value":{...passed trip object including routeLabel...}}}
3. {"version":"1.0","updateComponents":{"surfaceId":"offer_surface","components":[...]}}

COMPONENTS AVAILABLE FOR OFFER:
- root MUST be OfferDeck: {id:"root", component:"OfferDeck", headline, summary, children:["offer_1","offer_2","offer_3","offer_actions"]}
- Exactly 3 RentalOptionCard items ("offer_1" recommended:true = Best fit, "offer_2" = Cheapest that works, "offer_3" = Most comfortable/fun):
  {id:"offer_1", component:"RentalOptionCard", tag, recommended:true, vehicle, cover, extras:[...], why, risks:[{risk,covered}] (3 items), durationUnit:{"@path":"/trip/durationUnit"}, durationAmount:{"@path":"/trip/durationAmount"}, onSelect:{event:{name:"select_offer",context:{offerId:"offer_1",tag,vehicle,cover,extras,why,trip:{"@path":"/trip"}}}}}
- ActionBar ("offer_actions"): {id:"offer_actions", component:"ActionBar", primaryLabel:"Start a new trip", primaryAction:{event:{name:"start_over"}}, secondaryLabel:"Change answers", secondaryAction:{event:{name:"back_to_plan"}}}
`;
}
