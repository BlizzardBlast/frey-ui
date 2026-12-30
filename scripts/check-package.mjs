import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire, SourceMap } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const library = resolve('packages/frey-ui');
const fromLibrary = createRequire(join(library, 'package.json'));
const ts = fromLibrary('typescript');
const vite = await import(
  pathToFileURL(
    createRequire(resolve('apps/storybook/package.json')).resolve('vite')
  ).href
);
const pnpm = process.env.npm_execpath;
assert(pnpm, 'Run pnpm test:package');
const work = mkdtempSync(join(tmpdir(), 'frey-ui-consumer-'));
const read = (path) => readFileSync(path, 'utf8');
function run(cwd, executable, ...args) {
  execFileSync(executable, args, { cwd, stdio: 'inherit' });
}

function checkMaps(dist) {
  let count = 0;
  for (const file of readdirSync(dist, { recursive: true })) {
    assert(!/(?:\.test\.|\.stories\.|testUtils|\.env$)/.test(file), file);
    if (!file.endsWith('.map')) continue;
    const map = JSON.parse(read(join(dist, file)));
    assert(map.sources.length, file);
    for (const [i, source] of map.sources.entries()) {
      assert(!/^[A-Z]:|^\/|\\/i.test(source), source);
      assert(map.sourcesContent[i]?.length, source);
    }
    count++;
  }
  for (const component of ['Button', 'DropdownMenu']) {
    for (const [dir, ext] of [
      ['esm', 'mjs'],
      ['cjs', 'cjs'],
    ]) {
      const file = join(dist, dir, component, `index.${ext}`);
      const js = read(file);
      assert(js.startsWith("'use client'"));
      const token =
        component === 'Button' ? 'const Button =' : 'const DropdownMenuRoot =';
      const pos = js.indexOf(token);
      assert(pos >= 0);
      const map = JSON.parse(read(`${file}.map`));
      const hit = new SourceMap(map).findEntry(
        js.slice(0, pos).split('\n').length - 1,
        0
      );
      assert(hit.originalSource.endsWith(`/src/${component}/index.tsx`));
      assert.match(
        map.sourcesContent[0].split('\n')[hit.originalLine],
        new RegExp(component)
      );
    }
  }
  console.log(count, 'maps verified');
}

function checkTypes(cwd, entries, mode) {
  const common = mode === 'cts';
  const bundler = mode === 'ts';
  const lines = [
    'import {createElement, createRef} from "react";',
    'import * as UI from "frey-ui";',
    'import {FileUpload} from "frey-ui/FileUpload";',
    'import {ToastProvider} from "frey-ui/Toast";',
    'import {CalendarIcon, IconSvg} from "frey-ui/Icons";',
    'FileUpload.Trigger; ToastProvider; CalendarIcon; IconSvg;',
  ];
  for (const name of entries) {
    if (['Icons', 'Toast', 'FileUpload'].includes(name)) continue;
    lines.push(
      common
        ? `import sub${name} = require("frey-ui/${name}");const ${name}=sub${name}.default;`
        : `import ${name} from "frey-ui/${name}";`,
      `const check${name}:typeof UI.${name}=${name};`
    );
  }
  lines.push(
    'DropdownMenu.Trigger;createElement(Button,{children:"Save",ref:createRef<HTMLButtonElement>()});',
    '// @ts-expect-error invalid button variant',
    'createElement(Button,{children:"Save",variant:"bogus"});',
    '// @ts-expect-error invalid ref',
    'createElement(Button,{children:"Save",ref:createRef<HTMLDivElement>()});'
  );
  const file = join(cwd, `example.${mode}`);
  writeFileSync(file, lines.join('\n'));
  const program = ts.createProgram([file], {
    strict: true,
    noEmit: true,
    skipLibCheck: false,
    target: ts.ScriptTarget.ES2022,
    module: bundler ? ts.ModuleKind.ESNext : ts.ModuleKind.NodeNext,
    moduleResolution: bundler
      ? ts.ModuleResolutionKind.Bundler
      : ts.ModuleResolutionKind.NodeNext,
    types: [],
    esModuleInterop: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length)
    throw new Error(
      ts.formatDiagnostics(diagnostics, {
        getCanonicalFileName: (f) => f,
        getCurrentDirectory: () => cwd,
        getNewLine: () => '\n',
      })
    );
  console.log(mode, 'strict types OK');
  const checker = program.getTypeChecker();
  const exports = {};
  for (const source of program.getSourceFiles()) {
    const match = source.fileName.match(
      /\/frey-ui\/dist\/(?:([^/]+)\/)?index\.d\.[mc]ts$/
    );
    if (!match) continue;
    const symbols = checker.getExportsOfModule(
      checker.getSymbolAtLocation(source)
    );
    exports[match[1] ?? 'root'] = symbols
      .filter((symbol) => {
        const target =
          symbol.flags & ts.SymbolFlags.Alias
            ? checker.getAliasedSymbol(symbol)
            : symbol;
        return target.flags & ts.SymbolFlags.Value;
      })
      .map((symbol) => symbol.name)
      .sort((a, b) => a.localeCompare(b));
  }
  assert.equal(Object.keys(exports).length, entries.length + 1);
  return exports;
}

async function checkConsumer(archive, react, types, domTypes) {
  const cwd = mkdtempSync(join(work, 'react-'));
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify({
      name: 'packed-example',
      private: true,
      dependencies: {
        'frey-ui': `file:../${archive}`,
        react,
        'react-dom': react,
        '@types/react': types,
        '@types/react-dom': domTypes,
      },
    })
  );
  writeFileSync(
    join(cwd, 'pnpm-workspace.yaml'),
    'minimumReleaseAge: 1440\nminimumReleaseAgeStrict: true\nignoreScripts: true\n'
  );
  run(cwd, pnpm, 'install', '--ignore-scripts', '--prefer-offline');
  const dist = realpathSync(join(cwd, 'node_modules/frey-ui/dist'));
  const entries = readdirSync(join(dist, 'types/src')).filter((name) =>
    existsSync(join(dist, 'types/src', name, 'index.d.ts'))
  );
  assert(entries.length >= 42);
  checkMaps(dist);
  const expected = checkTypes(cwd, entries, 'mts');
  for (const mode of ['cts', 'ts'])
    assert.deepEqual(checkTypes(cwd, entries, mode), expected);
  writeFileSync(join(cwd, 'expected.json'), JSON.stringify(expected));
  copyFileSync('scripts/verify-package-runtime.mjs', join(cwd, 'runtime.mjs'));
  run(cwd, process.execPath, 'runtime.mjs', fromLibrary.resolve('jsdom'));
  const entry = join(cwd, 'example.js');
  writeFileSync(
    entry,
    'import "frey-ui/theme.css";export {default as Button} from "frey-ui/Button";'
  );
  const output = await vite.build({
    root: cwd,
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry, formats: ['es'] } },
  });
  const css = [output]
    .flat()
    .flatMap((result) => result.output)
    .filter((asset) => asset.fileName.endsWith('.css'))
    .map((asset) => asset.source)
    .join('');
  assert.match(css, /--frey-/);
  assert.match(css, /\.button_/);
  console.log(react, entries.length + 1, 'entries and CSS bundle OK');
}

try {
  run(library, pnpm, 'pack', '--pack-destination', work);
  const archive = readdirSync(work).find((name) => name.endsWith('.tgz'));
  const bytes = readFileSync(join(work, archive));
  console.log(
    archive,
    bytes.length,
    `sha512-${createHash('sha512').update(bytes).digest('base64')}`
  );
  await checkConsumer(archive, '19.3.1', '19.3.4', '19.3.0');
  await checkConsumer(archive, '18.3.1', '18.3.27', '18.3.7');
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 3 });
}
