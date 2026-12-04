const DEFAULT_COLORS = {
  neutral: '#6b7280',
  success: '#16a34a',
  warning: '#d97706',
  error: '#dc2626',
  info: '#2563eb',
};

const SUPPORTED_FLAGS = new Set([
  '--primary',
  '--neutral',
  '--success',
  '--warning',
  '--error',
  '--info',
  '--help',
]);

function writeError(message) {
  process.stderr.write(`${message}\n`);
}

function normalizeHex(value, flagName) {
  if (typeof value !== 'string') {
    throw new TypeError(`Missing color value for ${flagName}.`);
  }

  const trimmed = value.trim();
  const match = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(trimmed);

  if (!match) {
    throw new Error(`Invalid hex color for ${flagName}: "${value}".`);
  }

  const raw = match[1].toLowerCase();

  if (raw.length === 3) {
    return `#${raw
      .split('')
      .map((character) => `${character}${character}`)
      .join('')}`;
  }

  return `#${raw}`;
}

function hexToRgb(hex) {
  const value = hex.slice(1);
  return {
    red: Number.parseInt(value.slice(0, 2), 16),
    green: Number.parseInt(value.slice(2, 4), 16),
    blue: Number.parseInt(value.slice(4, 6), 16),
  };
}

function rgbToHex({ red, green, blue }) {
  const toHex = (channel) => {
    return Math.round(Math.max(0, Math.min(255, channel)))
      .toString(16)
      .padStart(2, '0');
  };

  return `#${toHex(red)}${toHex(green)}${toHex(blue)}`;
}

function mix(baseHex, targetHex, targetWeight) {
  const clampedWeight = Math.max(0, Math.min(1, targetWeight));
  const base = hexToRgb(baseHex);
  const target = hexToRgb(targetHex);

  return rgbToHex({
    red: base.red * (1 - clampedWeight) + target.red * clampedWeight,
    green: base.green * (1 - clampedWeight) + target.green * clampedWeight,
    blue: base.blue * (1 - clampedWeight) + target.blue * clampedWeight,
  });
}

function lighten(hex, amount) {
  return mix(hex, '#ffffff', amount);
}

function darken(hex, amount) {
  return mix(hex, '#000000', amount);
}

function relativeLuminance(hex) {
  const { red, green, blue } = hexToRgb(hex);
  const channels = [red, green, blue].map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.04045
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground, background) {
  const foregroundLuminance = relativeLuminance(foreground);
  const backgroundLuminance = relativeLuminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

function contrastingText(background) {
  const black = '#000000';
  const white = '#ffffff';

  return contrastRatio(black, background) >= contrastRatio(white, background)
    ? black
    : white;
}

function contrastSafeColor(color, target, surfaces) {
  for (let step = 0; step <= 100; step += 1) {
    const candidate = mix(color, target, step / 100);
    if (surfaces.every((surface) => contrastRatio(candidate, surface) >= 4.5)) {
      return candidate;
    }
  }
  return target;
}

function accessibleText(color, surface, tint) {
  return contrastSafeColor(color, contrastingText(surface), [surface, tint]);
}

function buttonColors(background, hover, secondary, secondaryHover, surface) {
  const text = contrastingText(background);
  return {
    text,
    hover: contrastSafeColor(hover, background, [text]),
    secondaryText: accessibleText(secondary, surface, secondaryHover),
  };
}

function contrastSafeSelection(background, surface) {
  const target = relativeLuminance(surface) < 0.5 ? '#ffffff' : '#000000';

  for (let step = 0; step <= 100; step += 1) {
    const candidate = mix(background, target, step / 100);
    const text = contrastingText(candidate);

    if (
      contrastRatio(candidate, surface) >= 3 &&
      contrastRatio(text, candidate) >= 4.5
    ) {
      return candidate;
    }
  }

  return target;
}

function parseArguments(argv) {
  const parsed = {};

  let index = 0;
  while (index < argv.length) {
    const flag = argv[index];

    if (!SUPPORTED_FLAGS.has(flag)) {
      throw new Error(`Unknown flag "${flag}". Run with --help for usage.`);
    }

    if (flag === '--help') {
      parsed.help = true;
      index += 1;
      continue;
    }

    const value = argv[index + 1];

    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for ${flag}.`);
    }

    parsed[flag.replace(/^--/, '')] = value;
    index += 2;
  }

  return parsed;
}

function statusTokens(color) {
  return {
    base: color,
    lightBackground: lighten(color, 0.9),
    lightBorder: lighten(color, 0.65),
    darkBackground: darken(color, 0.78),
    darkBorder: darken(color, 0.5),
    highContrastLight: darken(color, 0.22),
    highContrastDark: lighten(color, 0.25),
  };
}

function statusDeclarations(statuses, surface, mode) {
  const dark = mode === 'dark' || mode === 'highContrastDark';
  return Object.entries(statuses)
    .map(([name, status]) => {
      const tint = dark ? status.darkBackground : status.lightBackground;
      const border = dark ? status.darkBorder : status.lightBorder;
      const fill = status[mode] ?? status.base;
      return `  --frey-color-${name}: ${fill};
  --frey-color-${name}-bg: ${tint};
  --frey-color-${name}-border: ${border};
  --frey-color-${name}-text: ${accessibleText(fill, surface, tint)};
  --frey-color-on-${name}: ${contrastingText(fill)};`;
    })
    .join('\n');
}

function buildCss(colors) {
  const primary = colors.primary;
  const neutral = colors.neutral;

  const statuses = {
    success: statusTokens(colors.success),
    warning: statusTokens(colors.warning),
    error: statusTokens(colors.error),
    info: statusTokens(colors.info),
  };

  const lightPrimaryHover = darken(primary, 0.14);
  const lightPrimarySoft = lighten(primary, 0.88);
  const darkPrimary = lighten(primary, 0.08);
  const darkPrimaryHover = lighten(primary, 0.18);
  const darkPrimarySoft = darken(primary, 0.55);
  const highContrastLightPrimary = darken(primary, 0.2);
  const highContrastDarkPrimary = lighten(primary, 0.24);
  const lightButton = buttonColors(
    primary,
    lightPrimaryHover,
    primary,
    lightPrimarySoft,
    '#ffffff'
  );
  const darkButton = buttonColors(
    darkPrimary,
    darkPrimaryHover,
    darkPrimary,
    darkPrimarySoft,
    '#1f2937'
  );
  const highContrastLightButton = buttonColors(
    highContrastLightPrimary,
    darken(primary, 0.34),
    highContrastLightPrimary,
    lightPrimarySoft,
    '#ffffff'
  );
  const highContrastDarkButton = buttonColors(
    highContrastDarkPrimary,
    lighten(primary, 0.34),
    highContrastDarkPrimary,
    darkPrimarySoft,
    '#000000'
  );
  const lightSegmentedSelected = lightPrimaryHover;
  const darkSegmentedSelected = darkPrimaryHover;
  const highContrastLightSegmentedSelected = darken(primary, 0.34);
  const highContrastDarkSegmentedSelected = lighten(primary, 0.34);
  const lightCalendarSelected = contrastSafeSelection(
    lightSegmentedSelected,
    '#ffffff'
  );
  const darkCalendarSelected = contrastSafeSelection(
    darkSegmentedSelected,
    '#1f2937'
  );
  const highContrastLightCalendarSelected = contrastSafeSelection(
    highContrastLightSegmentedSelected,
    '#ffffff'
  );
  const highContrastDarkCalendarSelected = contrastSafeSelection(
    highContrastDarkSegmentedSelected,
    '#000000'
  );

  return `/* Generated by scripts/generate-theme-tokens.mjs */
.frey-theme-provider[data-frey-theme='light'] {
  --frey-color-primary: ${primary};
  --frey-color-focus-ring: ${primary};
  --frey-color-text-secondary: ${neutral};
  --frey-color-border: ${lighten(neutral, 0.46)};
  --frey-color-border-muted: ${lighten(neutral, 0.28)};

  --frey-switch-track-active: ${primary};
  --frey-switch-track-inactive: ${lighten(primary, 0.72)};
  --frey-focus-ring: ${primary};

  --frey-button-primary-bg: ${primary};
  --frey-button-primary-hover: ${lightButton.hover};
  --frey-button-primary-text: ${lightButton.text};
  --frey-button-secondary-border: ${primary};
  --frey-button-secondary-text: ${lightButton.secondaryText};
  --frey-button-secondary-hover-bg: ${lightPrimarySoft};
  --frey-button-ghost-text: ${primary};
  --frey-button-ghost-hover-bg: ${lightPrimarySoft};

  --frey-segmented-control-selected-bg: ${lightSegmentedSelected};
  --frey-segmented-control-selected-text: ${contrastingText(lightSegmentedSelected)};
  --frey-segmented-control-focus-ring: var(--frey-color-text-primary);

  --frey-calendar-selected-bg: ${lightCalendarSelected};
  --frey-calendar-selected-text: ${contrastingText(lightCalendarSelected)};

  --frey-checkbox-checked-bg: ${primary};
  --frey-checkbox-checked-border: ${primary};

${statusDeclarations(statuses, '#ffffff', 'light')}
}

.frey-theme-provider[data-frey-theme='dark'] {
  --frey-color-primary: ${darkPrimary};
  --frey-color-focus-ring: ${darkPrimary};
  --frey-color-text-secondary: ${lighten(neutral, 0.14)};
  --frey-color-border: ${darken(neutral, 0.3)};
  --frey-color-border-muted: ${darken(neutral, 0.18)};

  --frey-switch-track-active: ${darkPrimary};
  --frey-switch-track-inactive: ${darkPrimarySoft};
  --frey-focus-ring: ${darkPrimary};

  --frey-button-primary-bg: ${darkPrimary};
  --frey-button-primary-hover: ${darkButton.hover};
  --frey-button-primary-text: ${darkButton.text};
  --frey-button-secondary-border: ${darkPrimary};
  --frey-button-secondary-text: ${darkButton.secondaryText};
  --frey-button-secondary-hover-bg: ${darkPrimarySoft};
  --frey-button-ghost-text: ${darkPrimary};
  --frey-button-ghost-hover-bg: ${darkPrimarySoft};

  --frey-segmented-control-selected-bg: ${darkSegmentedSelected};
  --frey-segmented-control-selected-text: ${contrastingText(darkSegmentedSelected)};
  --frey-segmented-control-focus-ring: var(--frey-color-text-primary);

  --frey-calendar-selected-bg: ${darkCalendarSelected};
  --frey-calendar-selected-text: ${contrastingText(darkCalendarSelected)};

  --frey-checkbox-checked-bg: ${darkPrimary};
  --frey-checkbox-checked-border: ${darkPrimary};

${statusDeclarations(statuses, '#1f2937', 'dark')}
}

.frey-theme-provider[data-frey-theme='light'][data-frey-high-contrast='true'] {
  --frey-button-primary-bg: ${highContrastLightPrimary};
  --frey-button-primary-hover: ${highContrastLightButton.hover};
  --frey-button-primary-text: ${highContrastLightButton.text};
  --frey-button-secondary-border: ${highContrastLightPrimary};
  --frey-button-secondary-text: ${highContrastLightButton.secondaryText};
  --frey-button-ghost-text: ${darken(primary, 0.2)};

  --frey-segmented-control-selected-bg: ${highContrastLightSegmentedSelected};
  --frey-segmented-control-selected-text: ${contrastingText(highContrastLightSegmentedSelected)};
  --frey-segmented-control-focus-ring: var(--frey-color-text-primary);

  --frey-calendar-selected-bg: ${highContrastLightCalendarSelected};
  --frey-calendar-selected-text: ${contrastingText(highContrastLightCalendarSelected)};

${statusDeclarations(statuses, '#ffffff', 'highContrastLight')}
}

.frey-theme-provider[data-frey-theme='dark'][data-frey-high-contrast='true'] {
  --frey-button-primary-bg: ${highContrastDarkPrimary};
  --frey-button-primary-hover: ${highContrastDarkButton.hover};
  --frey-button-primary-text: ${highContrastDarkButton.text};
  --frey-button-secondary-border: ${highContrastDarkPrimary};
  --frey-button-secondary-text: ${highContrastDarkButton.secondaryText};
  --frey-button-ghost-text: ${lighten(primary, 0.24)};

  --frey-segmented-control-selected-bg: ${highContrastDarkSegmentedSelected};
  --frey-segmented-control-selected-text: ${contrastingText(highContrastDarkSegmentedSelected)};
  --frey-segmented-control-focus-ring: var(--frey-color-text-primary);

  --frey-calendar-selected-bg: ${highContrastDarkCalendarSelected};
  --frey-calendar-selected-text: ${contrastingText(highContrastDarkCalendarSelected)};

${statusDeclarations(statuses, '#000000', 'highContrastDark')}
}
`;
}

function printHelp() {
  process.stdout.write(`Usage:
  pnpm theme:tokens -- --primary <hex> [--neutral <hex>] [--success <hex>] [--warning <hex>] [--error <hex>] [--info <hex>]
`);
}

function main() {
  try {
    const parsed = parseArguments(process.argv.slice(2));

    if (parsed.help) {
      printHelp();
      return;
    }

    if (!parsed.primary) {
      throw new Error('Missing required --primary <hex> argument.');
    }

    const colors = {
      primary: normalizeHex(parsed.primary, '--primary'),
      neutral: normalizeHex(
        parsed.neutral ?? DEFAULT_COLORS.neutral,
        '--neutral'
      ),
      success: normalizeHex(
        parsed.success ?? DEFAULT_COLORS.success,
        '--success'
      ),
      warning: normalizeHex(
        parsed.warning ?? DEFAULT_COLORS.warning,
        '--warning'
      ),
      error: normalizeHex(parsed.error ?? DEFAULT_COLORS.error, '--error'),
      info: normalizeHex(parsed.info ?? DEFAULT_COLORS.info, '--info'),
    };

    process.stdout.write(buildCss(colors));
  } catch (error) {
    writeError(error instanceof Error ? error.message : 'Unknown error.');
    process.exitCode = 1;
  }
}

main();
