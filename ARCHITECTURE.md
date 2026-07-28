# PDF Template Designer — Architecture

> Canonical copy: **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)**

## Bill components (4 parts)

```
┌─────────────────────────────────────────────┐
│  PAGE                 (every printed page)  │  footer / watermark / running header
├─────────────────────────────────────────────┤
│  START                (once at beginning)   │  logo, parties, doc meta
├─────────────────────────────────────────────┤
│  TABLE                (flows across pages)  │  items / bill lines
├─────────────────────────────────────────────┤
│  END                  (after ALL rows)      │  totals, signature, notes
└─────────────────────────────────────────────┘
```

| Component | Prints | Content |
|-----------|--------|---------|
| `page` | Every page | Footer, watermark, running header |
| `start` | Once at top | Logo, addresses, document number |
| `table` | Flows | Bill / items table |
| `end` | After all rows | Totals, signature |

See **docs/ARCHITECTURE.md** for full details (export, Redux, file map, backend path).
