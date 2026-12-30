# Frey UI

A strict, accessible design system library for internal applications.

## Browser Support

Use matching React and React DOM versions from the 18 or 19 release line. Frey UI targets the following browser versions.

- Chrome / Edge 80+
- Firefox 78+
- Safari 14+

CI exercises current Chromium, Firefox and WebKit builds. The oldest browser versions, physical devices and Safari with VoiceOver require separate manual verification. Playwright WebKit does not establish Safari speech behavior.

## Accessibility

Frey UI is built with **WCAG 2.2 AA** compliance as a goal:

- Interactive components use semantic HTML (`button`, `input`, `label`)
- Non-native interactive elements receive keyboard/focus affordances automatically
- Form controls support accessible labels, helper text, and error messaging
- Focus-visible styles are provided across interactive components

Automated checks run through [`jest-axe`](https://github.com/nickcolley/jest-axe) in unit tests and [`@storybook/addon-a11y`](https://storybook.js.org/addons/@storybook/addon-a11y) in Storybook.

### Test Environment Notes

Unit tests run in JSDOM, which does not provide a full layout engine. Positioning assertions for portal overlays may require mocked geometry APIs (`getBoundingClientRect`, viewport size), and focus-trap behavior is validated at a best-effort level in unit tests.

Browser E2E coverage is available via Playwright in `apps/playwright` for real-world overlay focus and positioning checks, and can be expanded as overlay scenarios grow.

### Overlay Focus Management

- `Dialog` uses the native `<dialog>` element and modal behavior.
- `Popover` and `DropdownMenu` use Frey UI's private modal focus scope.
- Menus and popovers opened in a Dialog or Drawer stay inside the native dialog, outside the scrolling panel. Escape closes the inner popup first. An owner that keeps `open` true after a close request keeps the dialog open.
- Popover and DropdownMenu label their content from the trigger by default. Provide an explicit accessible name when the trigger is absent or its label does not describe the popup. Dismissal applies to the innermost dialog, popup or open select picker first.
- Use `initialFocus="selected"` on DropdownMenu with a labeled RadioGroup to focus the checked, enabled item. Arrow keys explore without changing the saved choice. Escape returns focus to the trigger. Clicking another field while dismissing a calendar respects that field.

### Keyboard and form behavior

- With `asChild`, pass one element that forwards props and its ref. Fragments cannot act as triggers. A native button inside Button or an overlay trigger defaults to `type="button"`. An explicit child type takes precedence over the wrapper's type. Disabling the wrapper blocks activation even when the child is a link.
- Set `type="submit"` or `type="reset"` on a button Chip to request a form action. A RadioGroup with no default starts unselected, even when an option has an empty string value.
- An uncontrolled, single-choice Select with a placeholder starts empty unless you set a default value. A required Select needs an explicit choice.
- Reuse a toast ID to replace a notification and restart its timer. Set the duration to zero to keep the replacement visible until dismissed or evicted.
- Uncontrolled Tabs select the first available trigger if no usable selection exists. Controlled Tabs keep the supplied selection and provide a reachable tab stop when possible.
- Give each Combobox option a unique, stable value. Duplicate values are excluded. The input submits the label. ArrowUp starts at the last enabled option. Composition confirmation does not select a suggestion or invoke a palette command.
- Name CommandPalette.Content with `aria-label` or `aria-labelledby` for a custom name. Otherwise its dialog uses the search label.
- A native form reset restores uncontrolled defaults and clears temporary edits. Controlled fields keep the current React value. Cancel the reset with `preventDefault()` to keep edits. Reset does not invoke selection callbacks. Read the restored FormData after the browser and React have processed the reset.

## Installation

```bash
pnpm add frey-ui
# OR
npm install frey-ui
```

## Setup

Import the stylesheet once in your app root (for example `App.tsx` or `layout.tsx`):

```tsx
import 'frey-ui/theme.css';
```

## Public Subpath Imports

Component imports support TypeScript NodeNext and bundler resolution. Use a CSS-aware build for both ESM and CommonJS consumers. FileUpload, Toast and Icons provide named exports.

```tsx
import Button from 'frey-ui/Button';
import Tooltip from 'frey-ui/Tooltip';
import { FileUpload } from 'frey-ui/FileUpload';
import { ToastProvider } from 'frey-ui/Toast';
import { CalendarIcon } from 'frey-ui/Icons';
```

Non-component subpaths such as `frey-ui/hooks/*` and `frey-ui/utils/*` are internal and not part of the public API contract.

## Basic Usage

```tsx
import { Button, ThemeProvider } from 'frey-ui';

function App() {
  return (
    <ThemeProvider theme='light'>
      <Button>Save changes</Button>
    </ThemeProvider>
  );
}
```

## Drawer Quick Example

```tsx
import { Button, Drawer } from 'frey-ui';

function SettingsDrawer() {
  return (
    <Drawer placement='right'>
      <Drawer.Trigger asChild>
        <Button>Open settings</Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>Workspace settings</Drawer.Title>
          <Drawer.Description>
            Update project-level preferences.
          </Drawer.Description>
        </Drawer.Header>
        <Drawer.Body>Drawer content goes here.</Drawer.Body>
      </Drawer.Content>
    </Drawer>
  );
}
```

## Component API Docs

Storybook is the source of truth for component API docs and usage examples.

- Hosted docs: [BlizzardBlast.github.io/frey-ui](https://BlizzardBlast.github.io/frey-ui)
- Local docs:

```bash
pnpm install
pnpm storybook
```

## Brand Token Generator

Frey UI includes a contributor CLI utility to generate CSS variable overrides from a small set of brand colors.

```bash
pnpm theme:tokens -- --primary "#0f62fe"
```

You can optionally override additional semantic colors:

```bash
pnpm theme:tokens -- --primary "#0f62fe" --success "#198038" --warning "#f1c21b" --error "#da1e28" --info "#0043ce" > brand-theme.css
```

Then load the generated CSS after `frey-ui/theme.css` in your application so your brand tokens override defaults.

When writing status overrides by hand, pair `--frey-color-<status>-text` with the
normal surface and the status tint. Use `--frey-color-on-<status>` for text on
the solid status fill. Keep normal-size text at 4.5:1 or higher against its
rendered background in every supported theme.

## Development Priorities

- See [development priorities](https://github.com/BlizzardBlast/frey-ui/blob/main/docs/development-priorities.md) for component, accessibility, packaging and release plans.
- Accordion content animation: height changes remain animated. The transition wrapper clips content only while opening or closing; once expanded, nested focus rings and non-portaled overlays may extend beyond the panel.

## License

[MIT](https://github.com/BlizzardBlast/frey-ui/blob/main/LICENSE)
