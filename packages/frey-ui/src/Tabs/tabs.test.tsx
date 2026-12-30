import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import Dialog from '../Dialog';
import Tabs from './index';

describe('Tabs', () => {
  it('throws when a compound child is rendered outside Tabs root', () => {
    expect(() => {
      render(<Tabs.Trigger value='one'>One</Tabs.Trigger>);
    }).toThrow(
      'Tabs compound components must be rendered within a Tabs component'
    );
  });

  it('supports controlled mode via value and onValueChange', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <Tabs value='one' onValueChange={onValueChange}>
        <Tabs.List>
          <Tabs.Trigger value='one'>One</Tabs.Trigger>
          <Tabs.Trigger value='two'>Two</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='one'>Panel One</Tabs.Content>
        <Tabs.Content value='two'>Panel Two</Tabs.Content>
      </Tabs>
    );

    await user.click(screen.getByRole('tab', { name: 'Two' }));

    expect(onValueChange).toHaveBeenCalledWith('two');
    expect(screen.getByText('Panel One')).toBeInTheDocument();
    expect(screen.queryByText('Panel Two')).not.toBeInTheDocument();
  });

  it('selects the first available panel when defaultValue is omitted', () => {
    render(
      <Tabs>
        <Tabs.List>
          <Tabs.Trigger value='one'>One</Tabs.Trigger>
          <Tabs.Trigger value='two'>Two</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='one'>Panel One</Tabs.Content>
        <Tabs.Content value='two'>Panel Two</Tabs.Content>
      </Tabs>
    );

    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel One');
  });

  it('creates a tab stop when an ancestor reveals the list', async () => {
    const change = vi.fn();
    const tabs = (
      <Tabs onValueChange={change}>
        <Tabs.List>
          <Tabs.Trigger value='one' disabled>
            One
          </Tabs.Trigger>
          <Tabs.Trigger value='two'>Two</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='two'>Panel Two</Tabs.Content>
      </Tabs>
    );
    const { rerender } = render(<section hidden>{tabs}</section>);
    expect(screen.queryByText('Panel Two')).toBeNull();
    rerender(<section>{tabs}</section>);
    expect(await screen.findByRole('tabpanel')).toHaveTextContent('Panel Two');
    await userEvent.setup().tab();
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveFocus();
    expect(change).not.toHaveBeenCalled();
  });

  it('keeps the controlled tab reachable when its dialog portal attaches', async () => {
    const change = vi.fn();
    render(
      <StrictMode>
        <Dialog defaultOpen>
          <Dialog.Content>
            <Dialog.Title>Settings</Dialog.Title>
            <Tabs value='two' onValueChange={change}>
              <Tabs.List>
                <Tabs.Trigger value='one'>One</Tabs.Trigger>
                <Tabs.Trigger value='two'>Two</Tabs.Trigger>
              </Tabs.List>
              <Tabs.Content value='two'>Panel Two</Tabs.Content>
            </Tabs>
          </Dialog.Content>
        </Dialog>
      </StrictMode>
    );
    const selected = screen.getByRole('tab', { name: 'Two' });
    await waitFor(() => expect(selected.tabIndex).toBe(0));
    expect(screen.getByRole('tab', { name: 'One' }).tabIndex).toBe(-1);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel Two');
    expect(change).not.toHaveBeenCalled();
  });

  it('supports arrow navigation when each trigger is wrapped in extra markup', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue='one'>
        <Tabs.List>
          <div>
            <Tabs.Trigger value='one'>One</Tabs.Trigger>
          </div>
          <div>
            <Tabs.Trigger value='two'>Two</Tabs.Trigger>
          </div>
        </Tabs.List>
        <Tabs.Content value='one'>Panel One</Tabs.Content>
        <Tabs.Content value='two'>Panel Two</Tabs.Content>
      </Tabs>
    );

    const one = screen.getByRole('tab', { name: 'One' });
    const two = screen.getByRole('tab', { name: 'Two' });

    await user.click(one);
    await user.keyboard('{ArrowRight}');

    expect(two).toHaveFocus();
    expect(two).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Panel Two')).toBeInTheDocument();
  });

  it('supports ArrowLeft keyboard navigation', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue='one'>
        <Tabs.List>
          <Tabs.Trigger value='one'>One</Tabs.Trigger>
          <Tabs.Trigger value='two'>Two</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='one'>Panel One</Tabs.Content>
        <Tabs.Content value='two'>Panel Two</Tabs.Content>
      </Tabs>
    );

    const one = screen.getByRole('tab', { name: 'One' });
    const two = screen.getByRole('tab', { name: 'Two' });

    await user.click(two);
    await user.keyboard('{ArrowLeft}');

    expect(one).toHaveFocus();
    expect(one).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Panel One')).toBeInTheDocument();
  });

  it('supports Home and End keyboard navigation', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue='one'>
        <Tabs.List>
          <Tabs.Trigger value='one'>One</Tabs.Trigger>
          <Tabs.Trigger value='two'>Two</Tabs.Trigger>
          <Tabs.Trigger value='three'>Three</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='one'>Panel One</Tabs.Content>
        <Tabs.Content value='two'>Panel Two</Tabs.Content>
        <Tabs.Content value='three'>Panel Three</Tabs.Content>
      </Tabs>
    );

    const one = screen.getByRole('tab', { name: 'One' });
    const three = screen.getByRole('tab', { name: 'Three' });

    await user.click(one);
    await user.keyboard('{End}');

    expect(three).toHaveFocus();
    expect(three).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Panel Three')).toBeInTheDocument();

    await user.keyboard('{Home}');

    expect(one).toHaveFocus();
    expect(one).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Panel One')).toBeInTheDocument();
  });

  it('skips disabled tabs during keyboard navigation', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue='one'>
        <Tabs.List>
          <Tabs.Trigger value='one'>One</Tabs.Trigger>
          <Tabs.Trigger value='two' disabled>
            Two
          </Tabs.Trigger>
          <Tabs.Trigger value='three'>Three</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='one'>Panel One</Tabs.Content>
        <Tabs.Content value='two'>Panel Two</Tabs.Content>
        <Tabs.Content value='three'>Panel Three</Tabs.Content>
      </Tabs>
    );

    const one = screen.getByRole('tab', { name: 'One' });
    const three = screen.getByRole('tab', { name: 'Three' });

    await user.click(one);
    await user.keyboard('{ArrowRight}');

    expect(three).toHaveFocus();
    expect(three).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Panel Three')).toBeInTheDocument();
  });

  it('does not change selection for Home and End when all tabs are disabled', () => {
    render(
      <Tabs defaultValue='one'>
        <Tabs.List>
          <Tabs.Trigger value='one' disabled>
            One
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='one'>Panel One</Tabs.Content>
      </Tabs>
    );

    const one = screen.getByRole('tab', { name: 'One' });

    fireEvent.keyDown(one, { key: 'Home' });
    fireEvent.keyDown(one, { key: 'End' });

    expect(one).toHaveAttribute('aria-selected', 'true');
  });
});

it.each([true, false])(
  'retains keyboard entry after disabling a tab, controlled=%s',
  async (controlled) => {
    const change = vi.fn();
    const view = (disabled: boolean) => (
      <Tabs value={controlled ? 'a' : undefined} onValueChange={change}>
        <Tabs.List>
          <Tabs.Trigger value='a' disabled={disabled}>
            A
          </Tabs.Trigger>
          <Tabs.Trigger value='b'>B</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='a'>First</Tabs.Content>
        <Tabs.Content value='b'>Second</Tabs.Content>
      </Tabs>
    );
    const { rerender } = render(view(false));
    rerender(view(true));
    await userEvent.setup().tab();
    expect(screen.getByText('B')).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent(
      controlled ? 'First' : 'Second'
    );
    expect(change).not.toHaveBeenCalled();
  }
);

it('composes activation and keyboard handlers, including empty and spaced values', () => {
  const click = vi.fn();
  const key = vi.fn();
  render(
    <Tabs defaultValue=''>
      <Tabs.List>
        <Tabs.Trigger value='' onKeyDown={key}>
          Empty
        </Tabs.Trigger>
        <Tabs.Trigger value='city info' onClick={click}>
          City
        </Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value=''>Default view</Tabs.Content>
      <Tabs.Content value='city info'>Map</Tabs.Content>
    </Tabs>
  );
  const [empty, city] = screen.getAllByRole('tab');
  key.mockImplementationOnce((event) => event.preventDefault());
  fireEvent.keyDown(empty, { key: 'ArrowRight' });
  expect(empty).toHaveAttribute('aria-selected', 'true');
  fireEvent.keyDown(empty, { key: 'ArrowRight' });
  expect(key).toHaveBeenCalledTimes(2);
  expect(city).toHaveFocus();
  expect(city).toHaveAttribute('aria-selected', 'true');
  expect(city.id).not.toMatch(/\s/);
  const panel = screen.getByRole('tabpanel');
  expect(city).toHaveAttribute('aria-controls', panel.id);
  expect(panel).toHaveAttribute('aria-labelledby', city.id);
  fireEvent.keyDown(city, { key: 'ArrowLeft' });
  expect(empty).toHaveFocus();
  expect(empty).toHaveAttribute('aria-selected', 'true');
  click.mockImplementationOnce((event) => event.preventDefault());
  fireEvent.click(city);
  expect(empty).toHaveAttribute('aria-selected', 'true');
  fireEvent.click(city);
  expect(click).toHaveBeenCalledTimes(2);
  expect(city).toHaveAttribute('aria-selected', 'true');
});
