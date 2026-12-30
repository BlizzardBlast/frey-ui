import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Button from '../Button';
import CommandPalette from '../CommandPalette';
import Dialog from '../Dialog';
import Drawer from '../Drawer';
import DropdownMenu from '../DropdownMenu';
import Popover from '../Popover';

for (const Root of [Dialog, Drawer, CommandPalette, DropdownMenu, Popover]) {
  describe(`${Root.displayName}.Trigger asChild`, () => {
    it('opens without submitting the surrounding form', () => {
      const submit = vi.fn((event: React.FormEvent) => event.preventDefault());
      const open = vi.fn();
      render(
        <form onSubmit={submit}>
          <Root onOpenChange={open}>
            <Root.Trigger asChild>
              {/* biome-ignore lint/a11y/useButtonType: the trigger supplies the default. */}
              <button>Open</button>
            </Root.Trigger>
          </Root>
        </form>
      );
      fireEvent.click(screen.getByRole('button'));
      expect(open).toHaveBeenCalledWith(true);
      expect(submit).not.toHaveBeenCalled();
    });

    it('blocks disabled link activation before child and trigger handlers', async () => {
      const action = vi.fn();
      render(
        <Root onOpenChange={action}>
          <Root.Trigger
            asChild
            disabled
            onClick={action}
            onClickCapture={action}
          >
            <a
              href='#blocked'
              onClickCapture={action}
              onAuxClick={action}
              aria-disabled={false}
            >
              Open
            </a>
          </Root.Trigger>
        </Root>
      );
      const link = screen.getByRole('link');
      expect(link).toHaveAttribute('aria-disabled', 'true');
      expect(fireEvent.click(link)).toBe(false);
      expect(
        fireEvent(
          link,
          new MouseEvent('auxclick', {
            button: 1,
            bubbles: true,
            cancelable: true,
          })
        )
      ).toBe(false);
      link.focus();
      await userEvent.setup().keyboard('{Enter}');
      expect(action).not.toHaveBeenCalled();
    });

    it('keeps native and composed buttons disabled even when the child opts in', () => {
      const { rerender } = render(
        <Root>
          <Root.Trigger asChild disabled>
            <button type='submit' disabled={false}>
              Open
            </button>
          </Root.Trigger>
        </Root>
      );
      expect(screen.getByRole('button')).toBeDisabled();
      rerender(
        <Root>
          <Root.Trigger asChild disabled>
            <Button disabled={false}>Open</Button>
          </Root.Trigger>
        </Root>
      );
      expect(screen.getByRole('button')).toBeDisabled();
    });
  });
}

it('uses the child button type, then the parent type, then a safe default', () => {
  render(
    <>
      <Button asChild>
        {/* biome-ignore lint/a11y/useButtonType: exercise the missing type. */}
        <button>Default</button>
      </Button>
      <Dialog>
        <Dialog.Trigger asChild type='reset'>
          {/* biome-ignore lint/a11y/useButtonType: exercise the inherited type. */}
          <button>Reset</button>
        </Dialog.Trigger>
      </Dialog>
      <Button asChild type='reset'>
        <button type='submit'>Submit</button>
      </Button>
    </>
  );
  expect(screen.getByText('Default')).toHaveAttribute('type', 'button');
  expect(screen.getByText('Reset')).toHaveAttribute('type', 'reset');
  expect(screen.getByText('Submit')).toHaveAttribute('type', 'submit');
});

it('rejects a fragment that cannot receive disabled handlers', () => {
  const fragment = (
    <>
      <button type='button'>First</button>
      <button type='button'>Second</button>
    </>
  );
  expect(() =>
    render(
      <Button asChild disabled>
        {fragment}
      </Button>
    )
  ).toThrow(/fragments are not supported/);
});
