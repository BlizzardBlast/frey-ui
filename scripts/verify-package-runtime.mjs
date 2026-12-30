import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { resolve } from 'node:path';

const load = createRequire(resolve('package.json'));
// Node has no stylesheet loader. The independent Vite build checks the real CSS.
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.css'))
      return { format: 'module', source: '', shortCircuit: true };
    return next(url, context);
  },
});
// React.act requires the development build even after Vite sets NODE_ENV.
process.env.NODE_ENV = 'test';
const React = load('react');
const { renderToString } = load('react-dom/server');
const expected = JSON.parse(readFileSync('expected.json', 'utf8'));
for (const [name, symbols] of Object.entries(expected)) {
  const specifier = name === 'root' ? 'frey-ui' : `frey-ui/${name}`;
  const cjs = load(specifier);
  const esm = await import(specifier);
  for (const mod of [esm, cjs]) {
    const names = Object.keys(mod).sort((a, b) => a.localeCompare(b));
    assert.deepEqual(names, symbols, specifier);
    if (name === 'Button')
      assert.match(
        renderToString(React.createElement(mod.default, null, 'Save')),
        />Save<\/button>/
      );
    if (name === 'DropdownMenu') assert(mod.default.Trigger);
  }
}
assert(load.resolve('frey-ui/theme.css'));
assert.equal(load('frey-ui/package.json').name, 'frey-ui');

// Use the test runner's DOM implementation only. All React, React DOM and UI
// imports must resolve from this isolated install, including during hydration.
const { JSDOM } = load(process.argv[2]);
const Button = load('frey-ui/Button').default;
const objectRef = React.createRef();
let attached = 0;
let cleaned = 0;
function callback(node) {
  assert(node);
  attached++;
  return () => {
    cleaned++;
  };
}
function view(ref) {
  return React.createElement(
    React.StrictMode,
    null,
    React.createElement(
      Button,
      { asChild: true, ref: objectRef },
      React.createElement('button', { type: 'button', ref }, 'Update')
    )
  );
}
const dom = new JSDOM(`<main>${renderToString(view(callback))}</main>`);
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { hydrateRoot } = load('react-dom/client');
const container = document.querySelector('main');
const original = container.firstElementChild;
const errors = [];
let root;
await React.act(async () => {
  root = hydrateRoot(container, view(callback), {
    onRecoverableError: (error) => errors.push(error),
  });
});
assert.deepEqual(errors, []);
assert.equal(objectRef.current, original);
assert.equal(attached - cleaned, 1);
const initial = attached;
await React.act(async () => {
  root.render(view(callback));
});
assert.equal(attached, initial);
let last;
await React.act(async () => {
  root.render(
    view((node) => {
      last = node;
    })
  );
});
assert.equal(last, original);
assert.equal(cleaned, attached);
await React.act(async () => {
  root.unmount();
});
assert.equal(objectRef.current, null);
assert.equal(last, null);
dom.window.close();
console.log('Hydration, stable refs, replacement and cleanup OK');
