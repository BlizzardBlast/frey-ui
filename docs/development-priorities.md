# Development Priorities

Last reviewed on 2026-12-28

This document records the highest-value work for Frey UI across the whole
library, not only new components. It covers component development, maintenance,
accessibility, browser support, packaging, documentation, testing, and release
quality.

The order is a recommendation rather than a release commitment. Reassess it
after a major component lands, a production consumer reports a blocking need,
or the library changes its support policy.

## Current Recommendation

Do the next work in this order:

1. Build a staged `DataTable` as the next major product-oriented component.
2. Maintain the installed-package checks and review wildcard subpath policy.
3. Extend Firefox and WebKit coverage to more controls.
4. Improve adoption documentation and maintain a generated component-status
   inventory.

The immediate answer to "what should be made next?" is a deliberately scoped
`DataTable`. `EmptyState`, the previous small-component recommendation, is now
implemented and available for the table's loading and empty-state composition.

## Recently Completed

The previous component-focused roadmap is now substantially complete.

- `EmptyState` is implemented with compound composition, centered and compact
  layouts, semantic title element selection, optional descriptions and actions,
  consumer-provided icon or illustration content, stories, and accessibility
  coverage.
- The duplicate push-only unit-test workflow has been removed. `ci.yml` now owns
  the authoritative library coverage and JUnit uploads, preserves both reports
  as workflow artifacts, runs documentation checks, and avoids executing the
  `frey-ui` tests once without coverage and then again with coverage.
- `CommandPalette` is implemented with compound composition, filtering,
  keyboard navigation, grouped actions, disabled items, empty results, and
  focus return.
- `Accordion` has been remade so settled expanded content does not remain
  unnecessarily clipped.
- `SegmentedControl` is implemented with native radio semantics, controlled and
  uncontrolled selection, keyboard navigation, form participation, sizes, and
  validation states.
- The date roadmap is complete through `DateField`, `Calendar`, and
  `DatePicker`, using strict `YYYY-MM-DD` public values and shared date logic.
- `FileUpload` is implemented with dropzone and trigger composition, structured
  validation, file lists, removal, previews, controlled and uncontrolled state,
  drag states, and accessibility coverage.

These items should be maintained, but they are no longer candidates for the
next new feature.

## Priority 0: Complete the Core Product Surface

### Next major component: staged `DataTable`

Frey UI already has the primitives needed for a higher-level internal-app table:
`Table`, `Checkbox`, `Pagination`, `Skeleton`, `EmptyState`, `DropdownMenu`,
`Button`, and form controls. A `DataTable` would turn those primitives into a
reusable workflow without forcing every consumer to rebuild sorting, selection,
and empty/loading states.

Do not start with a kitchen-sink grid. Deliver it in stages.

#### Stage 1: state-agnostic table composition

- Typed column definitions.
- Cell and header renderers.
- Stable row identifiers.
- Controlled sorting state and sortable headers.
- Loading and empty states.
- Row selection with controlled state.
- Pagination composition using the existing `Pagination` component.

#### Stage 2: common internal-tool interactions

- Column visibility.
- Row actions.
- Sticky header behavior.
- Density options.
- Selection summary and bulk-action area.
- Examples for server-driven sorting and pagination.

#### Explicit non-goals for the first release

- Built-in data fetching or caching.
- Virtualization.
- Spreadsheet-style editing.
- Column resizing or pinning.
- Grouping, pivoting, or tree data.
- A mandatory dependency on a third-party table engine.

Use real consumer requirements to decide whether those features belong in Frey
UI later or should remain application concerns.

## Priority 1: Harden the Published Package Contract

### Maintain the packed consumer tests

Run `pnpm test:package` after building. CI and the release workflow exercise a
clean install on each supported React major. The checks compare runtime and
declaration exports, compile strict NodeNext and bundler consumers, build CSS
with Vite and trace component source maps. Keep coverage aligned with new
entries and update the peer matrix as supported React versions change.

### Make public subpaths intentional

The package documentation says component subpaths are public while hooks,
utilities, and other internals are not part of the contract. The package uses a
wildcard subpath export, so add an automated contract check that proves only
intended imports resolve.

Preferred direction:

- Maintain or generate an explicit manifest of public component subpaths.
- Verify every documented subpath resolves to JavaScript and declarations.
- Verify selected internal paths fail to resolve.
- Fail CI when a public root export and its documented subpath drift apart.

This work should happen before the component count grows much further.

## Priority 2: Enforce Browser and Accessibility Claims

### Extend Firefox and WebKit coverage

The full Chromium suite runs alongside focused Firefox and WebKit regressions
in CI and before publication. Current cases cover modal isolation, nested
menus, calendar selection, keyboard navigation, reset, disabled links and
focus return. Add cases for file selection, drag and drop, segmented date
editing, Tabs and Accordion when extending those components.

### Preserve manual accessibility checks

Automated axe and Playwright checks do not replace assistive-technology testing.
Maintain a short release checklist for components with complex focus or
announcement behavior, especially:

- VoiceOver with Safari for Calendar and DatePicker announcements.
- VoiceOver with Safari for Dialog and non-native overlay focus return.
- Keyboard-only FileUpload behavior and error discovery.
- High-contrast and forced-colors behavior for selected, invalid, disabled, and
  focus-visible states.

Record the tested browser, operating system, assistive technology, component,
and result so the check is repeatable rather than anecdotal.

## Priority 3: Improve Adoption and Maintenance Visibility

### Generate a component-status inventory

Create one generated or validated source of truth containing, for every public
component:

- Public root export.
- Public subpath import.
- Storybook story presence.
- API documentation coverage.
- Unit-test presence.
- Browser-test presence where required.
- Accessibility review status.
- Stability status such as experimental, stable, or deprecated.

Use the inventory to drive documentation checks rather than maintaining another
manual list that becomes stale.

### Add task-oriented recipes

Storybook remains the API source of truth, but consumers also need short recipes
that combine components into realistic workflows.

Start with:

- Validated settings form.
- Search and filters toolbar.
- Table loading, empty, error, and populated states.
- Confirm-destructive-action flow.
- File attachment field with validation and preview.
- Date range or date-filter workflow using the existing date components.

Recipes should explain state ownership and accessibility decisions, not only
show styled screenshots.

## Later Component Candidates

Build these only after the priorities above or when a real consumer is blocked.

### `MultiSelect` or `TagInput`

A useful follow-up to `Combobox` for filtering and entity assignment. Define the
keyboard model, token removal behavior, overflow behavior, and form value
contract before implementation.

### `TreeView`

Useful for permissions, navigation, and nested data in internal applications.
It has meaningful keyboard and selection complexity, so it should receive real
browser coverage from the first release.

### `AppShell` and navigation primitives

Potentially valuable for consistent internal-app layouts, but keep routing,
authorization, and application state outside the library. Start with layout and
accessible navigation composition rather than a framework-specific shell.

## Maintenance Rules

Update this document when:

- A listed priority is completed or deliberately cancelled.
- A production consumer reports a blocking gap.
- Browser, React, Node.js, TypeScript, or accessibility support policies change.
- A new runtime dependency is proposed.
- The public package contract changes.

When adding a new priority, include the user problem, the smallest useful scope,
explicit non-goals, testing expectations, and a definition of done. Remove
completed implementation plans from the active priority list and summarize them
under recently completed work instead.
