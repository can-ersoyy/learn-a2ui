# learn-a2ui — Sevent × A2UI v1.0 Showcase

An AI-native car rental flow built with Google's **[A2UI v1.0](https://a2ui.org/)** generative UI protocol (`@a2ui/react` + `@a2ui/web_core`), designed as an architectural alternative to **[feelinLit/sevent](https://github.com/feelinLit/sevent)** (which uses `@json-render/core`).

Type one sentence about your trip. The agent streams a tailored **Plan Surface**, then an **Offer Deck** with deterministic transparent pricing, and finally an interactive **Digital Key Surface** — while a live **A2UI Protocol Inspector** beside the phone lets you watch every JSON envelope, two-way `@path` binding, and catalog security guardrail in real time.

---

## Why A2UI? (`learn-a2ui` vs `feelinLit/sevent`)

| Concept | `feelinLit/sevent` (`@json-render/core`) | `learn-a2ui` (A2UI v1.0) |
| :--- | :--- | :--- |
| **Wire Format** | Custom JSONL patch stream (`pipeJsonRender`) | Standardized **A2UI v1.0** envelopes: `createSurface`, `updateDataModel`, `updateComponents`, `deleteSurface` |
| **Portability** | React / web-focused | **Framework-agnostic** — the exact same JSON stream renders natively in React, Angular, Lit, Flutter, SwiftUI, or Jetpack Compose |
| **Layout vs State** | Component patches + `$bindState` | Strict separation: flat component adjacency list + reactive JSON Pointer `DataModel` (`{"@path": "/answers/..."}`) |
| **Incremental State Updates** | Re-renders through patch stream | Unlocking the digital key in Step 3 sends **one `updateDataModel` message** (`{"/booking": {"unlocked": true}}`) with zero UI re-generation |
| **Security & Guardrails** | Zod catalog schema | Zod catalog schemas **plus** A2UI v1.0 `allowedParents` / `allowedChildren` topology enforcement & `STRICT_VALIDATION` |
| **Pricing Safety Boundary** | Agent selects IDs only; client computes euros | Preserved identically: `RentalOptionCard` binds `/trip/duration*` and computes exact euro totals deterministically via `priceOption()` |

---

## What's Inside

- **Official A2UI v1.0 Runtime**: Uses `@a2ui/react` (`<A2uiSurface />`, `createComponentImplementation`), `@a2ui/web_core` (`MessageProcessor`, `Catalog`, `STRICT_VALIDATION`, reactive signals), and `@a2ui/web_core/catalogs/basic/v1` (`basicCatalog`).
- **Custom Domain Catalog (`src/a2ui/catalog.ts`)**: Extends A2UI's Basic Catalog with 10 strongly-typed React components (`PlanScreen`, `UnderstoodChips`, `ChoiceChips`, `TradeoffSlider`, `YesNoToggle`, `SizeCheck`, `OfferDeck`, `RentalOptionCard`, `KeyConfirmCard`, `ActionBar`) plus a custom `format_euro` catalog function.
- **Zero-API-Key Local A2UI Agent (`src/agent/local-agent.ts`)**: Works out of the box with no API keys! Parses any natural-language trip sentence (plus 4 curated one-click scenarios and a Formula track-day easter egg) and streams progressive, strictly-valid A2UI v1.0 messages.
- **Optional Live LLM Mode (`vite.config.ts` `/api/a2ui`)**: Add a `GEMINI_API_KEY` or `OPENAI_API_KEY` to `.env.local` and flip the top bar toggle to **Live LLM** to watch a real model generate A2UI v1.0 JSONL streams validated against the exact same catalog.
- **Interactive A2UI Protocol Inspector (`src/components/ProtocolInspector.tsx`)**:
  - **Wire Stream**: Inspect every `Agent → Renderer` message and `Renderer → Agent` `action` envelope, switch streaming speed (`180ms`, `Slow-Mo 550ms`, `Instant`), and click **Test Guardrail** to watch `MessageProcessor` block an unlisted/untrusted component before it touches the DOM.
  - **Data Model**: Live reactive JSON view of the active surface's `DataModel` updating instantaneously as you tap chips, drag sliders, or toggle switches.
  - **Catalog**: Browse registered custom + basic components, composition rules, and the live `getRendererCapabilities({ versions: ['1.0'] })` handshake payload.

---

## Quick Start

```bash
git clone https://github.com/can-ersoyy/learn-a2ui.git
cd learn-a2ui
npm install
npm run dev
```

Open the local Vite URL printed in your terminal (default `http://localhost:5173`). No API key is required — **Local Agent** mode runs immediately.

### Optional: Enable Live LLM Mode

```bash
cp .env.example .env.local
# Add GEMINI_API_KEY=... (or OPENAI_API_KEY=...) to .env.local
npm run dev
```

Then switch the header toggle from **Local Agent** to **Live LLM**.

---

## Scripts

```bash
npm run dev      # Start local dev server (with optional /api/a2ui middleware)
npm test         # Run Vitest + React Testing Library A2UI integration tests
npm run build    # Type-check and build production bundle
npm run lint     # Lint with oxlint
```

---

## Project Structure

```
src/
├── a2ui/
│   ├── catalog.ts                   # Unified A2UI v1.0 Catalog (basicCatalog + custom components + format_euro)
│   ├── components.css               # Styles for custom A2UI catalog components
│   └── components/                  # React A2UI component implementations (createComponentImplementation)
│       ├── PlanScreen.tsx
│       ├── UnderstoodChips.tsx
│       ├── ChoiceChips.tsx
│       ├── TradeoffSlider.tsx
│       ├── YesNoToggle.tsx
│       ├── SizeCheck.tsx
│       ├── OfferDeck.tsx
│       ├── RentalOptionCard.tsx
│       ├── KeyConfirmCard.tsx
│       └── ActionBar.tsx
├── agent/
│   ├── local-agent.ts               # Built-in progressive A2UI v1.0 message generator
│   ├── prompt.ts                    # A2UI v1.0 JSONL system prompt for optional Live LLM mode
│   └── presets.ts                   # Curated trip scenarios
├── domain/
│   ├── fleet.ts                     # Fleet definitions & deterministic priceOption()
│   ├── types.ts                     # Domain & wire-log TypeScript interfaces
│   └── vehicle-art.tsx              # Vector side-profile vehicle artwork
├── components/
│   ├── StageHeader.tsx              # Top controls (mode, stream speed, inspector toggle)
│   ├── TripComposer.tsx             # One-sentence prompt entry screen
│   └── ProtocolInspector.tsx        # Live Wire Stream, Data Model, Catalog & comparison workbench
├── __tests__/
│   └── a2ui-flow.test.tsx           # End-to-end A2UI v1.0 validation, binding & guardrail tests
└── App.tsx                          # MessageProcessor + A2uiSurface orchestrator
```

---

## License

Apache-2.0
