# Template Flow Revamp — Design Spec

> Status: **implemented** (phases 1–6). Companion to [ARCHITECTURE.md](./ARCHITECTURE.md).
>
> Decisions taken: section roles stay fixed (four configurable roles, not user-added ones); only `start`/`table`/`bottom` are reorderable; disabled sections are dimmed in the editor and skipped in export; continuation is a document-wide table-section option; page cards are live derived previews, not interactive mini-canvases; theme is a three-state light/dark/system setting persisted per browser, controlled by separate Light / Dark / System buttons; element height is content-driven while width stays fixed; a dummy-data button fills the template with short/medium/long content so growth is visible.

## 1. Goal

Revamp the editor flow and UX around **four explicit sections**, made dynamic and configurable:

| Section | Prints | Role |
|---------|--------|------|
| `page` | Every printed page | Running chrome: header, footer, watermark |
| `start` | Once, at the top of the document | Logo, title, parties, document meta |
| `table` | Flows across pages | Line items / bill rows |
| `bottom` | After the last row | Totals, notes, signature, QR |

Plus a first-class **continuation-page option**: the user can decide whether/how the table continues onto later pages, and see that result in the editor instead of a static hint.

Also add a **dark mode option** for the editor UI: a user-facing light/dark/system theme control that reskins the workspace without changing the document's own colours.

Naming note: today the fourth section is called `end`. The revamp renames it to `bottom` (`end` kept as a legacy alias).

---

## 2. How it works today (as-is)

### 2.1 Data model

- There is **no `Page` object**. `PageSettings` is a single global geometry (`src/types/elements.ts:104`), and printed pages are an emergent result of CSS flow in the exported HTML.
- Elements live in one flat array with an optional `section?: SectionId` tag (`src/types/elements.ts:18`, `52-93`).
- Sections are *tags*, not containers: no per-section geometry, ordering, or config.
- Section ids today: `start | table | end | page` (`src/architecture/sections.ts:10`). `DOCUMENT_SECTIONS` (`21-50`) only holds label/description/`repeats`, and `repeats` is currently unused.
- `normalizeSectionId()` (`57-73`) maps legacy ids (`firstPage`, `flowBody`, `afterFlow`, `pageHeader`, `pageFooter`) onto the canonical four.
- Section resolution falls back by element type in `resolveSection()` (`src/utils/pagination.ts:5-21`): `table → table`, `header/footer → page`, `signature → end`, everything else → `start`.

### 2.2 State

`EditorState` (`src/store/editorSlice.ts:38-84`):

```ts
page, background, elements[], selection[], clipboard[]
history[], future[], zoom, pan, guides[],
previewMode, generatedHtml,
leftPanel, activeSection
```

- `activeSection` only drives (a) default section + default Y of newly added elements (`editorSlice.ts:156-183`), and (b) which group is expanded in Layers / which card is highlighted in the Bill panel. **The canvas ignores it** — all elements are always drawn on one page.
- Reassignment of an element to a section currently exists only as a `<select>` inside `LayersPanel.tsx:56-74` (docs claim it is in Properties; that is stale).

### 2.3 Canvas UX

`PageCanvas.tsx` renders one Konva stage:

- one page rect + grid/rulers + all elements sorted by `zIndex` (`51-54`, `318-387`);
- translucent header/footer band overlays inferred from Y position (`measurePageBands()`, `pagination.ts:23-65`);
- a dashed **page-break guide** — `Page break · ~N rows on page 1` (`PageCanvas.tsx:410-436`);
- a **static continuation-page hint** below the page (`438-508`) describing "header + footer every page · table header repeats · totals after last row", with a mock header and three fake continued rows. It is not editable and not tied to the options.

Sidebar: `LeftSidebar.tsx` tabs are `sections` (labelled "Bill"), components, layers, background, assets, variables. `SectionsPanel.tsx` is a read-only selector with counts/badges ("Every page", "Once at top", "Flows pages", "After all rows"); it cannot create, reorder, or configure sections.

### 2.4 Pagination math (advisory only)

`src/utils/pagination.ts`:

- `getFlowTable()` (`76-78`) picks only the **first** visible table in the `table` section;
- `getRowsFittingOnFirstPage()` / `...ContinuationPage()` / `estimatePageCount()` (`80-121`) estimate capacity from `page.height`, header/footer bands, start height and `rowHeight`;
- `paginationBottomReserve` / `paginationTopReserve` exist in the type and the Properties form (`PropertiesPanel.tsx:574-589`) but **are never consumed** by any calculation.

Estimates feed only: the canvas break guide, the Properties estimate text (`566-572`) and an HTML comment in the export. They do not control layout.

### 2.5 Export

`generateHandlebarsHtml()` (`src/renderer/index.ts:304-314`) chooses:

- **bill path** `generateBillHtml()` (`108-267`) when a flow table exists with `paginate !== false`;
- **single-page fallback** otherwise (`269-302`).

Bill HTML is one flowing document: `@page { margin: headerBand 0 footerBand 0 }`, fixed `position` header/footer/watermark, then `.bill-start`, the flowing table with `thead { display: table-header-group }`, then `.bill-end` with `page-break-inside: avoid`. Real page breaking is done by Chromium/Puppeteer at render time. `GenerateModal.tsx` just previews/copies/downloads the Handlebars HTML; no PDF is generated in this repo.

### 2.6 Friction to fix

1. Four sections exist conceptually but are invisible on the canvas — editing happens on one undifferentiated page.
2. `activeSection` changes what you add but not what you see; changing section requires the Layers dropdown.
3. Continuation behaviour is described by static text; toggles (`paginate`, `repeatHeader`, reserves) are buried in table properties and some are inert.
4. No notion of "page 1 vs continuation page" as a distinct, previewable/optioned state.
5. Only one flow table is supported; other `table`-section elements are dropped from bill export.
6. No per-section options (collapse, lock, enable/disable, order, reserve space) and no persistence.

---

## 3. Target design

### 3.1 Section model (dynamic config)

Replace the hard-coded `DOCUMENT_SECTIONS` constant with a **config-driven registry** in state, with the four defaults:

```ts
type SectionId = 'page' | 'start' | 'table' | 'bottom';

interface SectionConfig {
  id: SectionId;
  label: string;              // editable
  description: string;
  order: number;              // start → table → bottom; page is chrome
  enabled: boolean;
  printRule: 'once' | 'everyPage' | 'flow' | 'afterFlow';
  repeats: boolean;           // now actually consumed
  accent: string;             // canvas/sidebar colour
  continuation: {
    enabled: boolean;         // master option, replaces table.paginate for flow
    repeatHeader: boolean;    // default from table.repeatHeader
    topReserve: number;       // replaces dead paginationTopReserve
    bottomReserve: number;    // replaces dead paginationBottomReserve
  };
}
```

Rules:

- Every element still carries `section?: SectionId`; resolution keeps type-based fallbacks for robustness.
- `bottom` is canonical; `end` is normalized to `bottom` on load.
- Section config is undoable and exported in template JSON as `sections[]` (with a version field), while export HTML derives CSS from it.
- UI derives all four section cards/groups/badges from this registry — adding/renaming/reordering a section entry needs no component changes. "Dynamic" here means config-driven with a fixed four-role vocabulary (roles drive print behaviour).

### 3.2 Redux additions

```ts
sections: SectionConfig[];        // registry, undoable
continuationPreview: boolean;     // UI: show real continuation preview
updateSection(id, changes)
reorderSections(ids)
toggleSection(id)
setContinuationOption(id, changes)
moveElementsToSection(ids, section)  // bulk reassign from any panel
```

Keep `elements[]` as the single source of element truth; section config never duplicates element geometry.

### 3.3 Editor flow / UX

1. **Flow rail** replaces the current read-only Bill card list: a vertical, ordered list of the four sections with counts, colour accent, enable toggle, collapse, and drag-to-reorder. Clicking a section makes it the `activeSection`.
2. **Section-scoped canvas**: when a section is active, non-member elements dim (not hidden) and the active section's band is highlighted. Common actions ("Add text here", "Move selection here") operate on that section. Optional "Show all" returns today's flat view.
3. **Explicit page states**: below the design page show two live tabs/cards —
   - `Page 1` — chrome + start + first rows;
   - `Continuation` — chrome + repeated table header + continued rows, respecting `topReserve`/`bottomReserve`.
   Cards are generated from the same `pagination.ts` math used for estimates, so toggling an option visibly changes the preview and estimated page count.
4. **Continuation options panel** (in the Flow rail / Properties when table active): master enable, repeat header, top/bottom reserve, "keep end block with last rows", estimated rows per page and total pages. All inputs actually affect estimates and export CSS/HTML comments — no inert fields.
5. **Section reassignment everywhere**: a "Section" dropdown in Properties (fixing the stale doc), plus drag-from-layers-to-flow-rail and bulk "move selection to section".
6. **Bottom block guarantee**: a visible marker "After all rows" between table and bottom; with continuation disabled, bottom renders on the same page.

### 3.4 Export alignment

- `generateBillHtml()` reads `sections[]`: enabled flags, order, and continuation options.
- `printRule` maps to CSS/HTML structure:
  - `page` → fixed header/footer/watermark + `@page` margins;
  - `start` → normal block once;
  - `table` → flowing table, `thead` repeat from `continuation.repeatHeader`;
  - `bottom` → block after all rows with `break-inside: avoid`.
- `@page` margins use the **computed** band heights including reserves; reserve values stop being decorative.
- Template JSON gains `sections[]` + `version: 2`; loader normalizes older templates (including `end → bottom`) so existing files keep working.
- If a section is disabled, its elements are skipped in export (and shown greyed in the editor).

### 3.5 Migration / phases

1. **Types & registry** — add `bottom`, `SectionConfig`, `sections[]` in store, legacy normalizer, JSON version 2.
2. **Wire options** — make reserves and `repeats` feed `pagination.ts` and export; promote continuation flags from table to section config (with table fields as fallback).
3. **Flow rail + section-scoped canvas** — replace `SectionsPanel`, add active-section dimming and "move selection here".
4. **Live page cards** — replace static continuation hint with derived Page 1 / Continuation previews and an updated page-count badge.
5. **Properties & docs** — add Section dropdown, update `docs/ARCHITECTURE.md` and root `ARCHITECTURE.md`.
6. **Dark mode** — theme state + persistence, `[data-theme='dark']` variable overrides, toolbar toggle, chrome-only canvas restyle.

### 3.6 Dark mode (editor theme)

The stylesheet already centralises colours as CSS custom properties in `src/index.css:1-18` (`--bg`, `--surface`, `--surface-2`, `--border`, `--text`, `--text-muted`, `--accent`, etc.), so dark mode is a theme override rather than a component rewrite.

Design:

- **Theme state** in Redux: `theme: 'light' | 'dark' | 'system'` with `setTheme`. Resolve `system` via `matchMedia('(prefers-color-scheme: dark)')` and listen for changes while `system` is selected.
- **Persistence**: store the preference in `localStorage` (`template-editor:theme`) and apply it before first paint (small inline script in `index.html`) to avoid a flash of the wrong theme.
- **Application**: set `data-theme="light|dark"` on `<html>` (resolved value, so `system` also gets an explicit attribute). Override the existing variables under `[data-theme='dark']`; add `--shadow-dark`, adjust accents/soft backgrounds and `--danger` for contrast. `color-scheme` follows the resolved theme.
- **Toggle**: three separate buttons in `Toolbar.tsx` — Sun (light), Moon (dark), Monitor (system). The active choice is highlighted; tooltips show the resolved state.
- **Canvas behaviour**: the Konva page represents the printed document, so its paper/background colours stay document-driven (`page.background.color`, template media). Only workspace chrome — stage backdrop, grid/ruler lines, guides, band overlays, continuation cards — switches to theme variables. Section accent colours get dark variants for the flow rail and canvas overlays.
- **Export is unaffected**: generated Handlebars HTML/PDF template keeps its own colours; `theme` is editor-only UI state, not part of the template JSON.
- **Coverage check**: `GenerateModal`, dropdowns/popovers, input fields, the react-colorful picker and scrollbars need explicit dark styling since several use hard-coded hex values (e.g. the toolbar brand gradient at `index.css:87`). Add `:focus-visible` contrast checks in both themes.

Suggested implementation step: add `6. Dark mode` to the migration list after the flow rail/canvas work, or do it earlier as an isolated CSS/store change since it is independent of the section model.

### 3.7 Follow-up refinements (implemented)

- **Dark-mode contrast pass**: light theme is unchanged; dark theme raises surface/text/border contrast, gives inputs and focus rings dedicated dark styling and uses brighter per-section accent variants. The Konva grid is deliberately identical in both themes (`#f3f4f6` / `#e5e7eb`, full opacity); only the canvas backdrop is darkened. Paper/export colours remain template-driven.
- **Full-colour canvas by default**: section focus is opt-in (`focusMode`, default `false`). The canvas never dims elements on load; clicking a section card/flow card enables focus mode (other sections fade to 32%), and the "Show all" pill restores true colours. Page-chrome band overlays are also hidden outside focus mode so template colours are never washed out.
- **Auto height, fixed width**: `EditorElement.autoHeight` defaults to `true` for text-like elements, signatures and tables. Text height is measured from its resolved content at the fixed width (`src/utils/autoHeight.ts`); tables use their row count. The Properties panel disables the H field while auto height is on; export CSS uses `min-height` + `height: auto` for those elements. Shapes/media keep their geometry unless toggled.
- **Dummy-data preview**: `src/data/dummy-data.ts` provides short / medium / long datasets with varied string lengths and row counts (4 / 18 / 55). A toolbar button cycles the modes and the Flow rail has explicit Short / Medium / Long / Clear buttons. The mode feeds element text, table rows, the break guide and all page-count estimates; it is editor-only state and is never exported. It is a whole-template preview: activating it clears section focus, suppresses all section dimming and page-chrome overlays, and the focus pill reads "Dummy data · All sections".
- **Bottom follows the table dynamically**: `getFlowLayout()` (`src/utils/pagination.ts`) derives `rowsFirst`, `rowsPerPage`, `tablePages`, `bottomPage` and `totalPages`. The Bottom block is a `break-inside: avoid` fragment emitted after the table in export, so it stays on the last table page when there is room and moves wholesale to the next page when rows grow. The live page-flow card now shows `Page N · Bottom` (or "Pushed past N table pages"), the canvas break badge names the Bottom page, and an empty Bottom section no longer emits a 60px spacer.
- **Rendered HTML preview modal**: a second toolbar button opens a page-by-page preview built from the same element renderers used for export, with sample / short / medium / long data switched inside the modal. Each page sheet repeats page chrome, places Start once, splits table rows across pages, and puts Bottom on its computed page. Placeholders are resolved with the selected dataset (`src/renderer/preview.ts`), so the preview never shows `{{...}}` tokens; the actual Handlebars template remains available from the existing Generate modal.
- **Named safe area**: `PageSettings.safeArea` (`top/right/bottom/left`, default `16px`) is editable in the Flow rail. Start / Table / Bottom are wrapped in a body-only inset (`.bill-safe`) so they stay below the header, above the footer and inside the page edges; page chrome remains full bleed. The same insets reduce row-fit capacity and Bottom placement, and a faint dashed guide shows the safe box on the design canvas.
- **Configurable table columns**: `TableColumn` now carries `type` (`text/number/currency/percent/checkbox`) and an optional `dataKey`. The table Properties panel can reorder, show/hide, rename, retype, resize and rebind columns, and add presets including **GST Rate (%)**, **Tax Amount**, **Amount** and **Select** (checkbox). Column order is the single source for canvas, generated Handlebars and the preview.
- **Canvas ↔ preview sync**: `src/utils/tableData.ts` supplies the exact same sample/dummy rows to the canvas table, HTML preview and page-count estimates. Checkbox cells and alternating row colours match on both sides. The HTML preview has a **Sync canvas** button that enables resolved sample values on the template canvas (`previewMode`), so text and table output read the same in both views.

### 3.8 Out of scope for this pass

- Real `Page[]` objects with per-page element instances (CSS flow remains the paging engine).
- Multi-flow-table support (can follow after the registry is in place).
- Backend/Puppeteer rendering, persistence, drag-and-drop placement from Components (currently sets `dataTransfer` but has no canvas drop handler).

---

## 4. Open questions

1. Should reorder be limited to `start → table → bottom`, or allow arbitrary ordering of all four (with `page` always chrome)?
2. Should disabled sections keep their elements in the document (hidden in editor, skipped in export) or be removable entirely?
3. Should continuation be a document-wide setting or per-section (relevant once multiple flow tables are supported)?
4. Do you want the four sections to be fully user-extensible (add/remove arbitrary custom sections), or only configurable versions of these four roles?
5. Should the new page cards be static previews or fully interactive mini-canvases (select/drag elements in them)?
6. For dark mode, do you want a two-state light/dark toggle or a three-state light/dark/system option? Should the setting be remembered per browser (recommended) or per template?
