import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { getOutlineGeometry } from './focus-geometry.js';

async function gotoStory(storyId: string, page: Page) {
  await page.goto(`/iframe.html?id=${storyId}&viewMode=story`);
  await expect(page.locator('#storybook-root')).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.locator('html')).toHaveAttribute(
    'data-theme',
    /^(light|dark)$/,
    { timeout: 15000 }
  );
}

async function checkOpenOverlay(page: Page, overlay: Locator) {
  await getSettledBox(overlay);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    results.violations.map(({ id, nodes }) => [id, nodes.map((n) => n.target)])
  ).toEqual([]);
}

type ElementBox = NonNullable<Awaited<ReturnType<Locator['boundingBox']>>>;
type OverlaySide = 'top' | 'right' | 'bottom' | 'left';

async function getSettledBox(locator: Locator): Promise<ElementBox> {
  await expect(locator).toBeVisible();
  await locator.evaluate(async (element) => {
    await Promise.all(
      element.getAnimations().map(async (animation) => {
        try {
          await animation.finished;
        } catch {
          // A canceled entry animation is already settled for geometry checks.
        }
      })
    );
  });
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box as ElementBox;
}

function expectViewportContainment(
  box: ElementBox,
  viewport: Readonly<{ width: number; height: number }>
): void {
  expect(box.x).toBeGreaterThanOrEqual(7);
  expect(box.y).toBeGreaterThanOrEqual(7);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width - 7);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height - 7);
}

function expectRequestedSide(
  trigger: ElementBox,
  overlay: ElementBox,
  side: OverlaySide
): void {
  const gapBySide: Record<OverlaySide, number> = {
    top: trigger.y - (overlay.y + overlay.height),
    right: overlay.x - (trigger.x + trigger.width),
    bottom: overlay.y - (trigger.y + trigger.height),
    left: trigger.x - (overlay.x + overlay.width),
  };
  expect(gapBySide[side]).toBeGreaterThanOrEqual(7);
  expect(gapBySide[side]).toBeLessThanOrEqual(9);
}

async function getControlledOverlay(
  trigger: Locator,
  page: Page
): Promise<Locator> {
  const contentId = await trigger.getAttribute('aria-controls');
  expect(contentId).not.toBeNull();
  return page.locator(`[id="${contentId}"]`);
}

test.describe('overlay stories', () => {
  test('dialog opens and closes', async ({ page }) => {
    await gotoStory('stories-dialog--basic-dialog', page);

    await page.getByRole('button', { name: 'Open dialog' }).click();

    await expect(page.locator('dialog[open]')).toHaveCount(1);
    await expect(
      page.getByRole('heading', { name: 'Delete this project?' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Close dialog' }).click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  for (const [story, trigger, action] of [
    ['stories-dialog--basic-dialog', 'Open dialog', 'Delete'],
    ['stories-drawer--basic-drawer', 'Open drawer', 'Save changes'],
  ] as const) {
    test(`${story} footer actions close the example without navigating`, async ({
      page,
    }) => {
      await gotoStory(story, page);
      const url = page.url();
      for (const name of ['Cancel', action]) {
        await page.getByRole('button', { name: trigger }).click();
        await page.getByRole('button', { name, exact: true }).click();
        await expect(page.locator('dialog[open]')).toHaveCount(0);
        await expect(page).toHaveURL(url);
      }
    });
  }
  test('@regression team settings stays open while native children handle clicks and Escape', async ({
    page,
  }) => {
    await gotoStory('stories-popover--team-settings', page);
    const trigger = page.getByRole('button', { name: 'Team settings' });
    await trigger.click();
    const panel = page.getByRole('dialog', { name: 'Team settings' });
    await expect(panel).toBeVisible();
    const select = page.getByRole('combobox', { name: 'Team' });
    if (
      await select.evaluate(
        (el) => getComputedStyle(el).appearance === 'base-select'
      )
    ) {
      await select.click();
      await expect(page.locator('select:open')).toHaveCount(1);
      await page.keyboard.press('Escape');
      await expect(page.locator('select:open')).toHaveCount(0);
      await expect(select).toBeFocused();
    }
    const review = page.getByRole('button', { name: 'Review access' });
    const child = page.getByRole('dialog', { name: 'Team access' });
    await review.press('Enter');
    await child.getByRole('button', { name: 'Close dialog' }).click();
    await expect(review).toBeFocused();
    await review.press('Enter');
    await expect(child).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(review).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
  test('popover opens, portals, and closes on escape', async ({ page }) => {
    await gotoStory('stories-popover--basic-popover', page);

    await page.getByRole('button', { name: 'Open popover' }).click();

    await expect(page.getByText('Team Access')).toBeVisible();
    const portalContainer = page.locator('[data-frey-portal="true"]').last();
    await expect(portalContainer).toHaveClass(/frey-theme-provider/);

    await page.keyboard.press('Escape');
    await expect(page.getByText('Team Access')).toHaveCount(0);
  });

  test('popover placement variants honor every requested side and viewport padding', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await gotoStory('stories-popover--placement-variants', page);

    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      const trigger = page
        .locator('button')
        .filter({ hasText: new RegExp(`^${side}$`) });
      await trigger.click();
      const overlay = await getControlledOverlay(trigger, page);
      const [triggerBox, overlayBox] = await Promise.all([
        getSettledBox(trigger),
        getSettledBox(overlay),
      ]);

      expectRequestedSide(triggerBox, overlayBox, side);
      expectViewportContainment(overlayBox, { width: 900, height: 600 });

      await page.keyboard.press('Escape');
      await expect(overlay).toHaveCount(0);
    }
  });

  test('popover flips away from bottom and right viewport edges', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 480, height: 320 });
    await gotoStory('stories-popover--placement-variants', page);

    const bottomTrigger = page
      .locator('button')
      .filter({ hasText: /^bottom$/ });
    await bottomTrigger.evaluate((element) => {
      Object.assign(element.style, {
        bottom: '4px',
        left: '210px',
        position: 'fixed',
      });
    });
    await bottomTrigger.click();
    const bottomOverlay = await getControlledOverlay(bottomTrigger, page);
    const [bottomTriggerBox, bottomOverlayBox] = await Promise.all([
      getSettledBox(bottomTrigger),
      getSettledBox(bottomOverlay),
    ]);
    expectRequestedSide(bottomTriggerBox, bottomOverlayBox, 'top');
    expectViewportContainment(bottomOverlayBox, { width: 480, height: 320 });
    await page.keyboard.press('Escape');

    const rightTrigger = page.locator('button').filter({ hasText: /^right$/ });
    await rightTrigger.evaluate((element) => {
      Object.assign(element.style, {
        position: 'fixed',
        right: '4px',
        top: '140px',
      });
    });
    await rightTrigger.click();
    const rightOverlay = await getControlledOverlay(rightTrigger, page);
    const [rightTriggerBox, rightOverlayBox] = await Promise.all([
      getSettledBox(rightTrigger),
      getSettledBox(rightOverlay),
    ]);
    expectRequestedSide(rightTriggerBox, rightOverlayBox, 'left');
    expectViewportContainment(rightOverlayBox, { width: 480, height: 320 });
  });

  for (const overlay of [
    { story: 'stories-popover--basic-popover', type: 'dialog' },
    { story: 'stories-dropdownmenu--basic-menu', type: 'menu' },
  ]) {
    test(`@regression ${overlay.type} isolates background controls, wraps Tab and restores focus on dismissal`, async ({
      page,
      browserName,
    }) => {
      await gotoStory(overlay.story, page);
      const trigger = page.locator(`button[aria-haspopup="${overlay.type}"]`);
      const before = await page.locator('[inert]').count();
      await page.evaluate(() => {
        const background = document.createElement('div');
        background.style.cssText = 'position:fixed;top:4px;left:4px';
        background.innerHTML =
          '<button type="button">Outside target</button><a href="#target">Outside link</a><output>Updates</output>';
        background.id = 'background';
        document.body.append(background);
      });
      const outsideTarget = page.locator('#background button');
      const point = await getSettledBox(outsideTarget);
      await trigger.click();
      const content = await getControlledOverlay(trigger, page);
      const first =
        overlay.type === 'menu'
          ? page.getByRole('menuitem', { name: 'Rename' })
          : content;
      const last =
        overlay.type === 'menu'
          ? page.getByRole('menuitem', { name: 'Delete project' })
          : content;
      await expect(first).toBeFocused();
      const guards = page.locator('[data-frey-focus-guard]');
      await expect(guards).toHaveCount(2);
      if (browserName === 'webkit') {
        await expect(guards.first()).toHaveAccessibleName(
          'Move to last control'
        );
        await expect(guards.last()).toHaveAccessibleName(
          'Move to first control'
        );
      } else {
        await expect(
          page.locator(
            '[data-frey-focus-guard][aria-hidden="true"][tabindex="-1"]'
          )
        ).toHaveCount(2);
      }
      expect(await trigger.evaluate((el) => !!el.closest('[inert]'))).toBe(
        true
      );
      for (const control of [outsideTarget, page.locator('#background a')]) {
        await control.evaluate((el) => el.focus());
        await expect(first).toBeFocused();
      }
      await expect(
        page.getByRole('status').filter({ hasText: 'Updates' })
      ).toBeVisible();
      await page.keyboard.press('Shift+Tab');
      await expect(last).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(first).toBeFocused();
      await checkOpenOverlay(page, content);
      await page.keyboard.press('Escape');
      await expect(content).toHaveCount(0);
      await expect(trigger).toBeFocused();

      await trigger.click();
      await expect(first).toBeFocused();
      // A locator click cannot hit inert controls. Use real page coordinates.
      await page.mouse.click(
        point.x + point.width / 2,
        point.y + point.height / 2
      );
      await expect(content).toHaveCount(0);
      await expect(outsideTarget).toBeFocused();
      await expect(page.locator('[inert]')).toHaveCount(before);
      await expect(
        page.locator('[data-frey-portal], [data-frey-focus-guard]')
      ).toHaveCount(0);
    });
  }

  test('nested popovers dismiss and restore focus one top layer at a time', async ({
    page,
  }) => {
    await gotoStory('stories-popover--nested-overlays', page);
    const parentTrigger = page.getByRole('button', {
      name: 'Open parent overlay',
    });

    await parentTrigger.click();
    const childTrigger = page.getByRole('button', {
      name: 'Open child overlay',
    });
    await childTrigger.click();
    const parent = page.locator('button[aria-haspopup="dialog"]').first();
    expect(await parent.evaluate((el) => !!el.closest('[inert]'))).toBe(true);
    await expect(page.locator('[data-frey-portal][inert]')).toHaveCount(1);
    const childAction = page.getByRole('button', {
      name: 'Child overlay action',
    });
    await expect(childAction).toBeFocused();
    await expect
      .poll(() =>
        childAction.evaluate((element) => element.closest('[inert]') === null)
      )
      .toBe(true);

    await page.keyboard.press('Escape');
    await expect(childAction).toHaveCount(0);
    await expect(
      page.getByText('Parent overlay', { exact: true })
    ).toBeVisible();
    await expect(childTrigger).toBeFocused();
    expect(await parent.evaluate((el) => !!el.closest('[inert]'))).toBe(true);
    await page.keyboard.press('Tab');
    await expect(childTrigger).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.getByText('Parent overlay', { exact: true })).toHaveCount(
      0
    );
    await expect(parentTrigger).toBeFocused();
    await expect(
      page.locator('[data-frey-portal], [data-frey-focus-guard], [inert]')
    ).toHaveCount(0);
  });

  test('dropdown menu supports keyboard navigation', async ({ page }) => {
    await gotoStory('stories-dropdownmenu--basic-menu', page);

    await page.getByRole('button', { name: 'Actions' }).click();

    const renameItem = page.getByRole('menuitem', { name: 'Rename' });
    const duplicateItem = page.getByRole('menuitem', { name: 'Duplicate' });

    await expect(renameItem).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(duplicateItem).toBeFocused();

    await duplicateItem.click();
    await expect(duplicateItem).toHaveCount(0);
  });

  test.describe('controlled ink menu', () => {
    test.use({ hasTouch: true, viewport: { width: 320, height: 620 } });

    test('reopens directly on the checked choice with keyboard, mouse and touch at 200% text', async ({
      page,
    }) => {
      await gotoStory('stories-dropdownmenu--controlled-radio-menu', page);
      const ink = page.getByRole('status', { name: 'Current ink' });
      await expect(ink).toHaveText('Cobalt');
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
      });
      const trigger = page.getByRole('button', { name: 'Choose ink' });
      const red = page.getByRole('menuitemradio', { name: 'Vermilion' });
      const blue = page.getByRole('menuitemradio', { name: 'Cobalt' });
      const black = page.getByRole('menuitemradio', { name: 'Black' });
      await trigger.tap();
      await red.tap();
      await expect(trigger).toBeFocused();
      await expect(ink).toHaveText('Vermilion');
      await page.evaluate(() => {
        document.addEventListener('focusin', (event) => {
          const item = event.target;
          if (
            item instanceof HTMLElement &&
            item.getAttribute('role') === 'menuitemradio'
          ) {
            document.body.dataset.visits += item.textContent;
          }
        });
      });
      for (const open of [
        () => trigger.press('Enter'),
        () => trigger.click(),
        () => trigger.tap(),
      ]) {
        await page.evaluate(() => {
          document.body.dataset.visits = '';
        });
        await open();
        await expect(red).toBeFocused();
        await expect(red).toBeChecked();
        await expect(black).not.toBeChecked();
        await expect(page.locator('body')).toHaveAttribute(
          'data-visits',
          'Vermilion'
        );
        await expect(red).toBeInViewport({ ratio: 0.99 });
        await page.keyboard.press('ArrowUp');
        await expect(blue).toBeFocused();
        await expect(blue).toBeInViewport({ ratio: 0.99 });
        await expect(blue).not.toBeChecked();
        await expect(red).toBeChecked();
        await page.keyboard.press('Escape');
        await expect(trigger).toBeFocused();
        await expect(ink).toHaveText('Vermilion');
      }
      await trigger.press('Enter');
      await checkOpenOverlay(page, page.getByRole('menu'));
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Space');
      await expect(ink).toHaveText('Cobalt');
      await expect(trigger).toBeFocused();
      await trigger.press('Enter');
      await expect(blue).toBeFocused();
      await expect(blue).toBeChecked();
      await page.keyboard.press('Escape');
    });
  });

  test('tooltip appears on hover and closes on escape', async ({ page }) => {
    await gotoStory('stories-tooltip--basic-tooltip', page);

    const trigger = page.getByRole('button', { name: 'Hover or focus me' });
    await trigger.hover();

    const tooltip = page.getByRole('tooltip');
    await expect(tooltip).toContainText('Copy to clipboard');

    await page.keyboard.press('Escape');
    await expect(tooltip).toHaveCount(0);
  });

  test('tooltip preserves delay, hover, keyboard, ARIA, blur, and Escape behavior', async ({
    page,
  }) => {
    await gotoStory('stories-tooltip--basic-tooltip', page);
    await page.clock.install();
    const pauseTime = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(pauseTime + 1_000);
    const trigger = page.getByRole('button', { name: 'Hover or focus me' });
    const tooltip = page.getByRole('tooltip');

    await trigger.hover();
    await page.clock.runFor(119);
    await expect(tooltip).toHaveCount(0);
    await page.clock.runFor(1);
    await expect(tooltip).toBeVisible();
    const tooltipId = await tooltip.getAttribute('id');
    expect(tooltipId).not.toBeNull();
    await expect(trigger).toHaveAttribute(
      'aria-describedby',
      tooltipId as string
    );

    await page.keyboard.press('Escape');
    await expect(tooltip).toHaveCount(0);
    await expect(trigger).not.toHaveAttribute('aria-describedby');

    await page.mouse.move(1, 1);
    await page.keyboard.press('Tab');
    await expect(trigger).toBeFocused();
    await expect(tooltip).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(tooltip).toHaveCount(0);
    await expect(trigger).not.toHaveAttribute('aria-describedby');
  });

  test('tooltip repositions after ancestor scroll and reference movement', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 500 });
    await gotoStory('stories-tooltip--placement-variants', page);
    const trigger = page.locator('button').filter({ hasText: /^top$/ });
    const storyRoot = page.locator('#storybook-root');
    await storyRoot.evaluate((element) => {
      Object.assign(element.style, {
        display: 'block',
        height: '220px',
        left: '40px',
        overflow: 'auto',
        position: 'fixed',
        top: '40px',
        width: '360px',
      });
    });
    await trigger.evaluate((element) => {
      element.style.marginTop = '300px';
    });
    await storyRoot.evaluate((element) => {
      element.scrollTop = 200;
    });
    await page.keyboard.press('Tab');
    const tooltip = page.getByRole('tooltip');
    await expect(tooltip).toBeVisible();

    await storyRoot.evaluate((element) => {
      element.scrollTop += 30;
    });
    await expect
      .poll(async () => {
        const [triggerBox, tooltipBox] = await Promise.all([
          trigger.boundingBox(),
          tooltip.boundingBox(),
        ]);
        if (!triggerBox || !tooltipBox) return false;
        const gap = triggerBox.y - (tooltipBox.y + tooltipBox.height);
        return gap >= 7 && gap <= 9;
      })
      .toBe(true);

    const beforeMove = await getSettledBox(tooltip);
    await trigger.evaluate((element) => {
      element.style.transform = 'translateX(50px)';
    });
    await expect
      .poll(async () => (await getSettledBox(tooltip)).x - beforeMove.x)
      .toBeGreaterThan(20);
    const [movedTrigger, movedTooltip] = await Promise.all([
      getSettledBox(trigger),
      getSettledBox(tooltip),
    ]);
    expectRequestedSide(movedTrigger, movedTooltip, 'top');
    expectViewportContainment(movedTooltip, { width: 800, height: 500 });
  });

  test('popover repositions after page scroll and viewport resize', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 500 });
    await gotoStory('stories-popover--basic-popover', page);
    const storyRoot = page.locator('#storybook-root');
    await storyRoot.evaluate((element) => {
      Object.assign(element.style, {
        left: '50%',
        position: 'absolute',
        top: '700px',
        transform: 'translateX(-50%)',
      });
      document.body.style.minHeight = '1400px';
      window.scrollTo(0, 500);
    });
    const trigger = page.locator('button[aria-haspopup="dialog"]');
    await trigger.click();
    const overlay = await getControlledOverlay(trigger, page);
    await getSettledBox(overlay);

    await page.evaluate(() => window.scrollTo(0, 550));
    await expect
      .poll(async () => {
        const [triggerBox, overlayBox] = await Promise.all([
          trigger.boundingBox(),
          overlay.boundingBox(),
        ]);
        if (!triggerBox || !overlayBox) return false;
        const gap = overlayBox.y - (triggerBox.y + triggerBox.height);
        return gap >= 7 && gap <= 9;
      })
      .toBe(true);

    const beforeResize = await getSettledBox(trigger);
    await page.setViewportSize({ width: 600, height: 500 });
    await expect
      .poll(async () => {
        const triggerBox = await trigger.boundingBox();
        return triggerBox ? beforeResize.x - triggerBox.x : 0;
      })
      .toBeGreaterThan(90);
    const resizedOverlay = await getSettledBox(overlay);
    expectViewportContainment(resizedOverlay, { width: 600, height: 500 });
  });

  test('drawer opens and closes', async ({ page }) => {
    await gotoStory('stories-drawer--basic-drawer', page);

    await page.getByRole('button', { name: 'Open drawer' }).click();

    await expect(page.locator('dialog[open]')).toHaveCount(1);
    await expect(
      page.getByRole('heading', { name: 'Workspace settings' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Close drawer' }).click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('basic drawer slides in from the right edge @regression', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await gotoStory('stories-drawer--basic-drawer', page);
    // Stretch the transition so we can seek both endpoints without timing a frame.
    await page.addStyleTag({
      content: 'dialog [data-placement] { transition-duration: 30s; }',
    });
    await page.getByRole('button', { name: 'Open drawer' }).click();
    const panel = page.locator('dialog[open] [data-placement="right"]');
    const edges = await panel.evaluate((element) => {
      const slide = element
        .getAnimations()
        .find(
          (animation) =>
            animation instanceof CSSTransition &&
            animation.transitionProperty === 'transform'
        );
      if (!slide) throw new Error('Missing drawer entry transition');
      slide.currentTime = 0;
      const start = element.getBoundingClientRect().left;
      slide.finish();
      const end = element.getBoundingClientRect().right;
      return { start, end, width: window.innerWidth };
    });
    expect(edges.start).toBeCloseTo(edges.width, 0);
    expect(edges.end).toBeCloseTo(edges.width, 0);
  });

  test('drawer closes on Escape and restores focus to trigger', async ({
    page,
  }) => {
    await gotoStory('stories-drawer--basic-drawer', page);

    const trigger = page.getByRole('button', { name: 'Open drawer' });

    await trigger.click();
    await expect(page.locator('dialog[open]')).toHaveCount(1);

    await page.keyboard.press('Escape');

    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('drawer placement variants render with expected placement attribute', async ({
    page,
  }) => {
    await gotoStory('stories-drawer--placement-variants', page);

    for (const placement of ['left', 'right', 'top', 'bottom'] as const) {
      const trigger = page.getByRole('button', { name: `${placement} drawer` });

      await trigger.click();
      await expect(
        page.locator(`[data-placement='${placement}']`)
      ).toBeVisible();
      await expect(page.getByText(`Placement: ${placement}`)).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(page.locator('dialog[open]')).toHaveCount(0);
    }
  });

  test('command palette closes after arrow traversal and Enter selection', async ({
    page,
  }) => {
    await gotoStory('stories-commandpalette--basic-command-palette', page);

    const trigger = page.getByRole('button', {
      name: 'Open command palette',
    });

    await trigger.click();
    await expect(page.locator('dialog[open]')).toHaveCount(1);

    const input = page.getByRole('combobox', { name: 'Search commands' });
    await input.click();

    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');

    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('command palette closes on Escape and restores trigger focus', async ({
    page,
  }) => {
    await gotoStory('stories-commandpalette--basic-command-palette', page);

    const trigger = page.getByRole('button', {
      name: 'Open command palette',
    });

    await trigger.click();
    await expect(page.locator('dialog[open]')).toHaveCount(1);

    await page.keyboard.press('Escape');

    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('date picker opens by keyboard, selects one ISO value, submits, and clears', async ({
    page,
  }) => {
    await gotoStory('stories-datepicker--browser-proof', page);

    const group = page.getByRole('group', { name: 'Browser picker date' });
    const month = group.getByRole('spinbutton', { name: 'Month' });
    await page.keyboard.press('Tab');
    await expect(month).toBeFocused();
    const segmentGeometry = await getOutlineGeometry(month);
    expect(segmentGeometry.style).toBe('solid');
    expect(segmentGeometry.paintOutset).toBe(0);

    const trigger = group.locator('button[aria-haspopup="dialog"]');
    await trigger.focus();
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('dialog', {
      name: 'Browser picker date calendar',
    });
    const grid = dialog.getByRole('grid', {
      name: 'Browser picker date calendar',
    });
    await expect(dialog).toBeVisible();
    await expect(grid).toBeVisible();
    const selected = grid.locator('button[data-date-value="2024-03-20"]');
    await expect(selected).toBeFocused();
    const calendarGeometry = await getOutlineGeometry(selected);
    expect(calendarGeometry.style).toBe('solid');
    expect(calendarGeometry.paintOutset).toBe(0);

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByText('Current picker ISO: 2024-03-21')
    ).toBeVisible();
    await expect(trigger).toBeFocused();

    await page.getByRole('button', { name: 'Submit picker date' }).click();
    await expect(
      page.getByText('Submitted picker ISO: 2024-03-21')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Clear date' }).click();
    await expect(page.getByText('Current picker ISO: empty')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Choose date' })
    ).toBeVisible();
  });

  test('@regression date picker Escape and outside dismissal both restore trigger focus', async ({
    page,
  }) => {
    await gotoStory('stories-datepicker--browser-proof', page);
    const trigger = page
      .getByRole('group', { name: 'Browser picker date' })
      .locator('button[aria-haspopup="dialog"]');

    await trigger.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('date picker blocks unavailable dates and keeps read-only values immutable', async ({
    page,
  }) => {
    await gotoStory('stories-datepicker--browser-proof', page);
    const trigger = page
      .getByRole('group', { name: 'Browser picker date' })
      .locator('button[aria-haspopup="dialog"]');
    await trigger.click();
    const unavailable = page.locator('button[data-date-value="2024-03-25"]');
    await expect(unavailable).toHaveAttribute('aria-disabled', 'true');
    await unavailable.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(
      page.getByText('Current picker ISO: 2024-03-20')
    ).toBeVisible();

    await gotoStory(
      'stories-datepicker--required-disabled-and-read-only',
      page
    );
    const disabledGroup = page.getByRole('group', { name: 'Disabled date' });
    await expect(
      disabledGroup.locator('button[aria-haspopup="dialog"]')
    ).toBeDisabled();
    const readOnlyGroup = page.getByRole('group', { name: 'Read-only date' });
    const readOnlyTrigger = readOnlyGroup.locator(
      'button[aria-haspopup="dialog"]'
    );
    await readOnlyTrigger.click();
    const readOnlyDialog = page.getByRole('dialog', {
      name: 'Read-only date calendar',
    });
    const readOnlyDate = readOnlyDialog.locator(
      'button[data-date-value="2024-03-21"]'
    );
    await readOnlyDate.focus();
    await page.keyboard.press('Enter');
    await expect(readOnlyDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(readOnlyDialog).toHaveCount(0);
    await expect(
      readOnlyGroup.getByRole('spinbutton', { name: 'Day' })
    ).toHaveValue('20');
  });

  test('date picker smoke-tests Japanese eras, Persian RTL, and a Hebrew leap month', async ({
    page,
  }) => {
    await gotoStory(
      'stories-datepicker--localized-digits-first-day-and-rtl',
      page
    );
    const persianGroup = page.getByRole('group', {
      name: 'Persian appointment date',
    });
    const persianYear = persianGroup.getByRole('spinbutton', { name: 'Year' });
    await expect(persianYear).toHaveValue('۱۴۰۳');
    await persianYear.focus();
    await page.keyboard.press('Alt+ArrowDown');
    const persianGrid = page.getByRole('grid', {
      name: 'Persian appointment date calendar',
    });
    await expect(persianGrid.locator('..')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading')).toContainText('۱۴۰۳');
    await page.keyboard.press('ArrowRight');
    await expect(
      persianGrid.locator('button[data-date-value="2024-03-19"]')
    ).toBeFocused();
    await page.keyboard.press('Escape');

    await gotoStory('stories-datepicker--seven-calendars', page);
    const japaneseGroup = page.getByRole('group', { name: 'Japanese' });
    await expect(
      japaneseGroup.getByRole('spinbutton', { name: 'Era' })
    ).toHaveValue('令和');
    await japaneseGroup.locator('button[aria-haspopup="dialog"]').click();
    const japaneseGrid = page.getByRole('grid', {
      name: 'Japanese calendar',
    });
    await expect(
      japaneseGrid.locator('button[data-date-value="2019-05-01"]')
    ).toBeFocused();
    await page.keyboard.press('Escape');

    const hebrewGroup = page.getByRole('group', { name: 'Hebrew' });
    await hebrewGroup.locator('button[aria-haspopup="dialog"]').click();
    const hebrewGrid = page.getByRole('grid', { name: 'Hebrew calendar' });
    await expect(
      hebrewGrid.locator('button[data-date-value="2024-02-10"]')
    ).toBeFocused();
    await expect(page.getByRole('heading')).toContainText('אדר');
  });

  test('date picker portals inherit light, dark, and high-contrast themes', async ({
    page,
  }) => {
    await gotoStory('stories-datepicker--themes', page);

    for (const [label, theme, highContrast] of [
      ['Light date', 'light', 'false'],
      ['Dark date', 'dark', 'false'],
      ['High contrast date', 'dark', 'true'],
    ] as const) {
      const group = page.getByRole('group', { name: label });
      await group.locator('button[aria-haspopup="dialog"]').click();
      const dialog = page.getByRole('dialog', { name: `${label} calendar` });
      const portal = dialog.locator(
        'xpath=ancestor::*[@data-frey-portal="true"]'
      );
      await expect(portal).toHaveAttribute('data-frey-theme', theme);
      await expect(portal).toHaveAttribute(
        'data-frey-high-contrast',
        highContrast
      );
      await page.keyboard.press('Escape');
    }
  });
});

test.describe('@regression project preferences', () => {
  test.beforeEach(async ({ page }) => {
    await gotoStory('patterns-usage-patterns--project-preferences', page);
  });
  test('opens selected radio in the native dialog and dismisses one layer at a time', async ({
    page,
  }) => {
    const edit = page.getByRole('button', { name: 'Edit preferences' });
    await edit.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Project preferences' });
    await expect(dialog).toHaveCSS('opacity', '1');
    const trigger = dialog.getByRole('button', { name: /Color/ });
    await trigger.click();
    const saved = dialog.getByRole('menuitemradio', { name: 'Vermilion' });
    await expect(saved).toBeFocused();
    await page.keyboard.press('ArrowDown');
    const blue = dialog.getByRole('menuitemradio', { name: 'Cobalt' });
    await expect(blue).toBeFocused();
    await expect(saved).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.click();
    await blue.click();
    await expect(trigger).toHaveText('Color Cobalt');
    const destination = dialog.getByRole('combobox');
    await destination.fill('no match');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('No results found')).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(edit).toBeFocused();
  });
  test('selects a day inside a drawer', async ({ page }) => {
    await page.getByRole('button', { name: 'Schedule' }).click();
    const drawer = page.getByRole('dialog', { name: 'Schedule project' });
    await drawer.getByRole('button', { name: /Change date/ }).click();
    const day = drawer.locator('[data-date-value="2024-03-21"]');
    await expect(day).toBeInViewport();
    await day.click();
    await expect(
      drawer.getByRole('button', { name: /Change date, March 21/ })
    ).toBeFocused();
  });
  test('preserves outside typing, resets native data and blocks a disabled link', async ({
    page,
  }) => {
    const form = page.getByRole('form');
    const input = form.getByRole('combobox');
    await form.getByText('Share project').click();
    await input.fill('Paris');
    await form.getByRole('button', { name: /Change date/ }).click();
    const notes = form.getByRole('textbox', { name: 'Notes' });
    const box = await notes.boundingBox();
    if (!box) throw Error('Expected notes field');
    await page.mouse.click(box.x + 12, box.y + box.height / 2);
    await page.keyboard.type('Keep typing');
    await expect(notes).toBeFocused();
    await expect(notes).toHaveValue('Keep typing');
    await form.getByText('Reset settings').click();
    await expect(form.getByRole('switch')).not.toBeChecked();
    await expect(input).toHaveValue('');
    expect(
      await form.evaluate((node) =>
        Object.fromEntries(new FormData(node as HTMLFormElement))
      )
    ).toEqual({ project: '', start: '2024-03-20' });
    await form.getByRole('link').focus();
    await page.keyboard.press('Enter');
    await expect(form.getByText('Actions 0')).toBeVisible();
  });
  for (const palette of [false, true]) {
    test(`keeps the active ${palette ? 'command' : 'option'} in view`, async ({
      page,
      browserName,
    }) => {
      if (palette) {
        await page.getByRole('button', { name: 'Find command' }).click();
        const dialog = page.getByRole('dialog', { name: 'Search projects' });
        await expect(dialog).toBeVisible();
        if (browserName === 'chromium') await checkOpenOverlay(page, dialog);
      }
      const input = page.getByRole('combobox', {
        name: palette ? 'Search projects' : 'Project',
        exact: true,
      });
      await input.click();
      const y = await page.evaluate(() => window.scrollY);
      for (const key of ['ArrowUp', 'ArrowDown']) {
        await page.keyboard.press(key);
        const option = page.getByRole('option', {
          name:
            key === 'ArrowDown'
              ? 'Project 1'
              : palette
                ? 'Project 35'
                : 'Project 40',
          exact: true,
        });
        await expect(input).toHaveAttribute(
          'aria-activedescendant',
          (await option.getAttribute('id')) ?? ''
        );
        await expect(input).toBeFocused();
        await expect
          .poll(() =>
            option.evaluate((node) => {
              const rect = node.getBoundingClientRect();
              const list = node
                .closest('[role="listbox"]')
                ?.getBoundingClientRect();
              return (
                !!list &&
                rect.top >= list.top - 1 &&
                rect.bottom <= list.bottom + 1
              );
            })
          )
          .toBe(true);
        expect(await page.evaluate(() => window.scrollY)).toBe(y);
      }
    });
  }
});

test.describe('@regression CSS zoom', () => {
  const viewport = { width: 1280, height: 900 };
  test.use({ viewport, reducedMotion: 'reduce' });

  for (const scenario of [
    {
      story: 'stories-dropdownmenu--basic-menu',
      name: 'Actions',
      root: 2,
      body: 1,
      side: 'top',
      rtl: true,
    },
    {
      story: 'stories-popover--basic-popover',
      name: 'Open popover',
      root: 1.25,
      body: 1.2,
      side: 'bottom',
      rtl: false,
    },
    {
      story: 'stories-tooltip--basic-tooltip',
      name: 'Hover or focus me',
      root: 0.75,
      body: 1,
      side: 'top',
      rtl: false,
    },
  ] as const) {
    test(`anchors ${scenario.story} at the portal's scale`, async ({
      page,
    }) => {
      await gotoStory(scenario.story, page);
      const trigger = page.getByRole('button', { name: scenario.name });
      await trigger.evaluate((button, { root, body, rtl }) => {
        document.documentElement.style.zoom = String(root);
        document.body.style.zoom = String(body);
        // The trigger's own zoom does not apply to its portaled content.
        Object.assign(button.style, {
          zoom: '0.8',
          position: 'fixed',
          left: '55%',
          top: rtl ? '85%' : '50%',
          direction: rtl ? 'rtl' : 'ltr',
        });
      }, scenario);
      const tooltip = scenario.story === 'stories-tooltip--basic-tooltip';
      if (tooltip) await trigger.focus();
      else await trigger.click();
      const content = tooltip
        ? page.getByRole('tooltip')
        : await getControlledOverlay(trigger, page);
      const box = await getSettledBox(content);
      const anchor = await getSettledBox(trigger);
      expectViewportContainment(box, viewport);
      const gap =
        scenario.side === 'top'
          ? anchor.y - box.y - box.height
          : box.y - anchor.y - anchor.height;
      expect(Math.abs(gap - 8 * scenario.root * scenario.body)).toBeLessThan(2);
      const alignmentError = scenario.rtl
        ? box.x + box.width - anchor.x - anchor.width
        : box.x + box.width / 2 - anchor.x - anchor.width / 2;
      expect(Math.abs(alignmentError)).toBeLessThan(2);
    });
  }

  test('keeps the active option visible after wrapping at fractional zoom', async ({
    page,
  }) => {
    await gotoStory('patterns-usage-patterns--project-preferences', page);
    await page.evaluate(() => {
      document.documentElement.style.zoom = '0.75';
    });
    const input = page.getByRole('combobox', { name: 'Project', exact: true });
    await input.click();
    await input.press('ArrowUp');
    await expect(
      page.getByRole('option', { name: 'Project 40' })
    ).toBeInViewport({ ratio: 1 });
    await input.press('ArrowDown');
    await expect(
      page.getByRole('option', { name: 'Project 1', exact: true })
    ).toBeInViewport({ ratio: 1 });
    await expect(input).toBeFocused();
  });
});

test.describe('narrow touch layouts', () => {
  test.use({
    hasTouch: true,
    viewport: { width: 320, height: 720 },
    reducedMotion: 'reduce',
  });
  test('@regression focuses the saved choice on tap before moving to another choice', async ({
    page,
  }) => {
    await gotoStory('patterns-usage-patterns--project-preferences', page);
    await page.getByRole('button', { name: 'Edit preferences' }).tap();
    const dialog = page.getByRole('dialog', { name: 'Project preferences' });
    await dialog.getByRole('button', { name: 'Color Vermilion' }).tap();
    await expect(
      dialog.getByRole('menuitemradio', { name: 'Vermilion' })
    ).toBeFocused();
    const blue = dialog.getByRole('menuitemradio', { name: 'Cobalt' });
    await expect(blue).toBeInViewport();
    await blue.tap();
    await expect(
      dialog.getByRole('button', { name: 'Color Cobalt' })
    ).toBeVisible();
  });
});
