import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import Button from './index';

describe('Button', () => {
  it('renders with text content', () => {
    render(<Button>Click me</Button>);
    expect(
      screen.getByRole('button', { name: 'Click me' })
    ).toBeInTheDocument();
  });

  it('sets type="button" by default to prevent form submission', () => {
    render(<Button>Submit</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('forwards ref to the button element', () => {
    const ref = React.createRef<HTMLButtonElement>();
    render(<Button ref={ref}>Ref button</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  it('handles click events', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Click</Button>);
    await user.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('prevents interaction when disabled', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button disabled onClick={onClick}>
        Disabled
      </Button>
    );
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shows spinner and disables when loading', () => {
    render(<Button loading>Loading</Button>);
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('renders as a child anchor when asChild is true', () => {
    render(
      <Button asChild>
        <a href='https://example.com'>Example website</a>
      </Button>
    );
    const link = screen.getByRole('link', { name: 'Example website' });
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', 'https://example.com');
  });

  it('throws when asChild receives a non-element child', () => {
    expect(() => {
      render(<Button asChild>{'Invalid child'}</Button>);
    }).toThrow(
      'Button with asChild expects a single valid React element child.'
    );
  });

  it('renders spinner content when loading in asChild mode', () => {
    render(
      <Button asChild loading>
        <a href='https://example.com'>Loading link</a>
      </Button>
    );

    const link = screen.getByRole('link', { name: 'Loading link' });

    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link.querySelector('span')).toBeInTheDocument();
  });

  it('sets aria-disabled on asChild anchors when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button asChild disabled onClick={onClick}>
        <a href='https://example.com/disabled'>Disabled link</a>
      </Button>
    );

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('aria-disabled', 'true');

    await user.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Button>A11y button</Button>);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('has no accessibility violations for destructive variant', async () => {
    const { container } = render(<Button variant='destructive'>Delete</Button>);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

it.each([{ disabled: true }, { loading: true }])(
  'blocks slotted activation with %o',
  async (flags) => {
    const user = userEvent.setup();
    const action = vi.fn();
    render(
      <form onSubmit={action}>
        <Button
          asChild
          {...flags}
          onClick={action}
          onClickCapture={action}
          onAuxClick={action}
          onAuxClickCapture={action}
        >
          {/* biome-ignore lint/a11y/useValidAnchor: verify navigation and the consumer click handler are both suppressed. */}
          <a
            href='/settings#blocked'
            onClick={action}
            onClickCapture={action}
            onAuxClick={action}
            onAuxClickCapture={action}
          >
            Account settings
          </a>
        </Button>
        <Button asChild {...flags} onClick={action}>
          <button type='submit' onClick={action}>
            Save
          </button>
        </Button>
      </form>
    );
    const link = screen.getByRole('link');
    await user.click(link);
    link.focus();
    await user.keyboard('{Enter}');
    expect(
      fireEvent(
        link,
        new MouseEvent('auxclick', {
          bubbles: true,
          cancelable: true,
          button: 1,
        })
      )
    ).toBe(false);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(action).not.toHaveBeenCalled();
    expect(location.hash).not.toBe('#blocked');
  }
);
it('preserves enabled child-first capture and click handlers', async () => {
  const events: string[] = [];
  render(
    <Button
      asChild
      onClickCapture={() => events.push('capture')}
      onClick={() => events.push('click')}
    >
      <button
        type='button'
        onClickCapture={() => events.push('child capture')}
        onClick={() => events.push('child click')}
      >
        Save
      </button>
    </Button>
  );
  await userEvent.setup().click(screen.getByRole('button'));
  expect(events).toEqual(['child capture', 'capture', 'child click', 'click']);
});
it('balances composed callback cleanup across replacement and strict mode', () => {
  const cleanup = vi.fn();
  const attach = vi.fn(() => cleanup);
  const next = vi.fn();
  const object = React.createRef<HTMLButtonElement>();
  const view = (ref: React.Ref<HTMLButtonElement>) => (
    <React.StrictMode>
      <Button asChild ref={object}>
        <button type='button' ref={ref}>
          Action
        </button>
      </Button>
    </React.StrictMode>
  );
  const { rerender, unmount } = render(view(attach));
  const count = attach.mock.calls.length;
  rerender(view(attach));
  expect(attach).toHaveBeenCalledTimes(count);
  expect(object.current).toBe(screen.getByRole('button'));
  rerender(view(next));
  expect(cleanup).toHaveBeenCalledTimes(count);
  unmount();
  expect(next).toHaveBeenLastCalledWith(null);
  expect(object.current).toBeNull();
});

it('keeps a native input mounted through loading without injecting children', () => {
  const view = (loading: boolean) => (
    <Button asChild loading={loading}>
      <input type='submit' value='Save' />
    </Button>
  );
  const { rerender } = render(view(false));
  const button = screen.getByRole('button', { name: 'Save' });
  rerender(view(true));
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute('aria-busy', 'true');
  expect(button).toBeEmptyDOMElement();
  rerender(view(false));
  expect(button).toBeEnabled();
  expect(button).not.toHaveAttribute('aria-busy');
});
