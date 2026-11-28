# PDF Template Designer — Architecture

> Canonical copy: **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)**
> Revamp spec: **[docs/REVAMP-FLOW.md](./docs/REVAMP-FLOW.md)**

## Document flow (4 configurable sections)

```
┌─────────────────────────────────────────────┐
│  PAGE                 (every printed page)  │  footer / watermark / running header
├─────────────────────────────────────────────┤
│  START                (once at beginning)   │  logo, parties, document meta
├─────────────────────────────────────────────┤
│  TABLE                (flows across pages)  │  items / bill lines
├─────────────────────────────────────────────┤
│  BOTTOM               (after ALL rows)      │  totals, signature, notes
└─────────────────────────────────────────────┘
```

| Component | Prints | Content |
|-----------|--------|---------|
| `page` | Every page | Footer, watermark, running header |
| `start` | Once at top | Logo, addresses, document number |
| `table` | Flows (continuation options) | Bill / items table |
| `bottom` | After all rows | Totals, signature (`end` is a legacy alias) |

Each section has a `SectionConfig` in Redux (`sections[]`): label, order, enabled flag, print rule, accent colour and continuation options. The **Flow** sidebar edits them; elements are assigned via the section dropdown in Properties, the Layers panel, or "Move selection here" in the Flow rail. Section focus (which dims other sections) is opt-in via `focusMode` — the canvas shows template colours at full strength by default.

Continuation options (enable, repeat header, top/bottom reserve) drive both the live page-flow cards on the canvas and the exported CSS. Elements use content-driven height with a fixed width (`autoHeight`); the Properties panel can lock a fixed height instead. The Flow rail and toolbar can fill the template with short/medium/long dummy data to see real content lengths. The editor also has separate Light / Dark / System theme buttons; theme and dummy data are UI-only and are never exported.

See **docs/ARCHITECTURE.md** for full details and **docs/REVAMP-FLOW.md** for the design spec.
