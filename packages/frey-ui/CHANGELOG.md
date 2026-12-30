# frey-ui

## 1.5.1

### Patch Changes

- af07cab: Keep nested overlays interactive and restore focus on dismissal. Respect controlled dialogs, disabled buttons, composition input and native form reset. Repair keyboard entry, list scrolling and callback ref cleanup. Match the existing Icons declarations at runtime and ship NodeNext declarations and usable source maps.
  
  Keep placeholder selections empty until the user chooses an option, replace notifications by ID, and respect keyboard handlers, accessible descriptions and reduced motion. Generate consistent CSS module names across checkout locations.
  
  Prevent accidental form submission and disabled activation in slotted buttons and overlay triggers. Reject fragments as triggers. Preserve controlled checkbox and select values during form reset, distinguish unselected radio groups from empty values, and honor explicit Chip actions and menu keyboard cancellation.
  
  Keep file removal and announcements in sync with the selected attachments. Honor notification limit changes, wrap long messages on narrow screens, and preserve Alert lists during hydration. Apply link privacy defaults to mixed-case blank targets, pass accessible labels to progress bars, and respect zero dimensions on circular skeletons.
  
  Keep native date validation in sync when a form resets or the locale changes the order of date fields.
  
  Position avatar status badges across the circular edge, align checkboxes with their labels, and slide drawers in from their configured side. Style native single-select menus on supported desktop browsers.
  
  Keep nested dialogs and native select pickers from dismissing their parent overlay. Name popovers, menus and suggestion lists, preserve file validation messages, and prevent accidental form submission from tooltip triggers. Support loading buttons rendered as inputs and preserve avatar and checkbox sizing on older browsers.

## 1.5.0

### Minor Changes

- 903073c: Add controlled DropdownMenu.RadioGroup and DropdownMenu.RadioItem choices.
  Use `initialFocus="selected"` to open on the first enabled checked choice.
  The default still focuses the first enabled item.

### Patch Changes

- 903073c: Keep background controls inert while a DropdownMenu or Popover is open. Restore
  each layer before returning focus, preserve live announcements, and give Safari
  focus guards directional names. Customize the names with `firstControlLabel`
  and `lastControlLabel` on Content.

## 1.4.1

### Patch Changes

- 57bf977: Improve contrast for status text, disabled field labels, table headers, invalid
  file upload descriptions, and dark-theme buttons. Correct CommandPalette
  listbox and empty-result semantics while preserving its keyboard interactions.

## 1.4.0

### Minor Changes

- cdc881c: Add a compound `EmptyState` component with centered and compact layouts, semantic title element selection, optional descriptions and actions, and consumer-provided icon or illustration content.

## 1.3.0

### Minor Changes

- 1acee8c: Add a redesigned `FileUpload` with a polished token-based dropzone, compact single-file replacement state, append state for multiple files, accessible file rows and removal targets, `FileUpload.Trigger` composition, safe image previews, structured rejection details, improved drag-and-drop behavior, and stronger accessibility.

## 1.2.1

### Patch Changes

- 2fb4c75: Replace Floating UI with Frey UI's private overlay engine while preserving Popover, DropdownMenu, Tooltip, and DatePicker behavior.

## 1.2.0

### Minor Changes

- 9bf2a97: Add the dependency-free Calendar with seven display calendars, localized
  six-week grids, complete keyboard navigation, constraint states, accessible
  theme tokens, stories, and browser interaction coverage.
- 9bf2a97: Add the dependency-free DateField, timezone-free calendar engine, localized
  seven-calendar presentation, complete stories, and browser keyboard/form
  coverage.
- 9bf2a97: Add the dependency-free DatePicker composition with shared segmented entry and
  calendar selection, controlled overlay state, complete focus-return behavior,
  localized trigger labels, stories, and real-browser overlay coverage.

## 1.1.0

### Minor Changes

- b75a30a: Add an accessible, native radio-backed SegmentedControl with compound items, three sizes, field messaging, Storybook documentation, and browser interaction coverage.

## 1.0.16

### Patch Changes

- 09ff360: Allow settled Accordion panels to display nested overlays and focus rings beyond their content boundary. Correct Accordion.Content's forwarded ref and transition-event typing to match its section wrapper.

## 1.0.15

### Patch Changes

- c0031fd: added pagination, drawer, command palette

## 1.0.14

### Patch Changes

- 8375394: feat: added combobox

## 1.0.13

### Patch Changes

- a0b6453: refactored code and reduced bundle

## 1.0.12

### Patch Changes

- a7ca270: added badge, box, breadcrumbs, flex, grid, link, stack, and table

## 1.0.11

### Patch Changes

- 51bdcc5: Normalize package module outputs to explicit `.mjs`/`.cjs`, replace wildcard subpath exports with explicit component-only exports, and remove the unused root Turborepo `tsconfig.json` global dependency.

## 1.0.10

### Patch Changes

- 7e63ef5: added field, textarea, select, radiogroup, overlays, icons, progress, toast and stories, also expanded theming

## 1.0.9

### Patch Changes

- 10dc14b: Fill in the gaps for technical debts
