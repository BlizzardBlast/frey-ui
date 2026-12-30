import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { expect, it, vi } from 'vitest';
import Checkbox from '../../Checkbox';
import Combobox from '../../Combobox';
import DateField from '../../DateField';
import DatePicker from '../../DatePicker';
import RadioGroup from '../../RadioGroup';
import SegmentedControl from '../../SegmentedControl';
import Select from '../../Select';
import Switch from '../../Switch';
import { useFormReset } from '../useFormReset';

it('restores native data and silent defaults across controls and owner forms', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <StrictMode>
      <form id='settings' aria-label='Settings'>
        <RadioGroup
          label='Group'
          name='group'
          defaultValue='a'
          options={[
            { value: 'a', label: 'One' },
            { value: 'b', label: 'Two' },
          ]}
          onChange={change}
        />
        <SegmentedControl
          label='Period'
          name='period'
          defaultValue='a'
          onValueChange={change}
        >
          <input type='radio' aria-label='Unrelated' defaultChecked />
          <SegmentedControl.Item value='a'>Day</SegmentedControl.Item>
          <SegmentedControl.Item value='b'>Week</SegmentedControl.Item>
        </SegmentedControl>
        <Combobox label='City' name='city' options={[]} onChange={change} />
        <button type='reset'>Reset</button>
      </form>
      <Switch label='Share' name='share' form='settings' onChange={change} />
      <form>
        <Switch label='Other' defaultChecked />
      </form>
    </StrictMode>
  );
  const form = screen.getByRole('form') as HTMLFormElement;
  await user.click(screen.getByText('Two'));
  await user.click(screen.getByText('Week'));
  await user.click(screen.getByLabelText('Share'));
  await user.type(screen.getByRole('combobox'), 'Paris');
  expect(Object.fromEntries(new FormData(form))).toEqual({
    group: 'b',
    period: 'b',
    city: 'Paris',
    share: 'on',
  });
  change.mockClear();
  await user.click(screen.getByText('Reset'));
  await waitFor(() =>
    expect(screen.getByLabelText('Share')).toHaveAttribute(
      'aria-checked',
      'false'
    )
  );
  expect(screen.getByLabelText('Other')).toBeChecked();
  expect(screen.getByLabelText('Unrelated')).toBeChecked();
  expect(screen.getByRole('combobox')).toHaveValue('');
  expect(Object.fromEntries(new FormData(form))).toEqual({
    group: 'a',
    period: 'a',
    city: '',
  });
  expect(change).not.toHaveBeenCalled();
});

it.each([
  { name: 'DatePicker', Control: DatePicker },
  { name: 'DateField', Control: DateField },
])(
  '$name rolls back dates and partial drafts without a change event',
  async ({ Control }) => {
    const change = vi.fn();
    render(
      <form aria-label='Edit'>
        <Control
          label='Date'
          name='date'
          defaultValue='2024-03-20'
          onValueChange={change}
        />
      </form>
    );
    const form = screen.getByRole('form') as HTMLFormElement;
    const month = screen.getByRole('spinbutton', { name: 'Month' });
    fireEvent.keyDown(month, { key: 'ArrowUp' });
    expect(new FormData(form).get('date')).toBe('2024-04-20');
    change.mockClear();
    form.reset();
    await waitFor(() =>
      expect(new FormData(form).get('date')).toBe('2024-03-20')
    );
    fireEvent.change(month, { target: { value: '99' } });
    expect(form.checkValidity()).toBe(false);
    form.reset();
    await waitFor(() => expect(month).toHaveAttribute('aria-valuenow', '3'));
    expect(form.checkValidity()).toBe(true);
    expect(change).not.toHaveBeenCalled();
  }
);

it('observes cancellation and preserves the latest controlled values', async () => {
  const view = (checked: boolean) => (
    <form aria-label='Edit'>
      <Switch label='Locked' checked={checked} />
      <Switch label='Editable' />
    </form>
  );
  const { rerender } = render(view(false));
  rerender(view(true));
  const form = screen.getByRole('form') as HTMLFormElement;
  fireEvent.click(screen.getByLabelText('Editable'));
  form.addEventListener('reset', (event) => event.preventDefault(), {
    once: true,
  });
  form.reset();
  await new Promise((resolve) => setTimeout(resolve));
  expect(screen.getByLabelText('Editable')).toBeChecked();
  form.reset();
  await waitFor(() =>
    expect(screen.getByLabelText('Editable')).toHaveAttribute(
      'aria-checked',
      'false'
    )
  );
  expect(screen.getByLabelText('Locked')).toBeChecked();
});

it('preserves edits made after reset while resetting untouched fields', async () => {
  render(
    <form aria-label='Preferences'>
      <Switch label='Share' name='share' />
      <Switch label='Other' name='other' />
      <Combobox name='city' label='City' defaultValue='Tokyo' options={[]} />
    </form>
  );
  const form = screen.getByRole('form') as HTMLFormElement;
  const city = screen.getByRole('combobox');
  fireEvent.change(city, { target: { value: 'Berlin' } });
  fireEvent.click(screen.getByLabelText('Other'));
  form.reset();
  fireEvent.click(screen.getByLabelText('Share'));
  fireEvent.input(city, { target: { value: 'Paris' } });
  await waitFor(() =>
    expect(screen.getByLabelText('Other')).toHaveAttribute(
      'aria-checked',
      'false'
    )
  );
  expect(Object.fromEntries(new FormData(form))).toEqual({
    share: 'on',
    city: 'Paris',
  });
});

it('keeps controlled checkbox and single and multiple selections on their form owner', async () => {
  const change = vi.fn();
  const view = (updated: boolean) => (
    <>
      <form id='profile' aria-label='Profile'>
        <Checkbox
          label='Share'
          name='share'
          checked={updated}
          onChange={change}
        />
        <Select
          label='City'
          name='city'
          value={updated ? 'b' : 'a'}
          onChange={change}
        >
          <option value='a'>A</option>
          <option value='b'>B</option>
        </Select>
        <Checkbox label='Uncontrolled' defaultChecked />
      </form>
      <Select
        label='Colors'
        form='profile'
        name='colors'
        multiple
        value={updated ? ['red', 'blue'] : ['green']}
        onChange={change}
      >
        <option value='red'>Red</option>
        <option value='green'>Green</option>
        <option value='blue'>Blue</option>
      </Select>
    </>
  );
  const { rerender } = render(view(false));
  const form = screen.getByRole('form') as HTMLFormElement;
  const read = () => Array.from(new FormData(form));
  rerender(view(true));
  fireEvent.click(screen.getByLabelText('Uncontrolled'));
  form.reset();
  await waitFor(() =>
    expect(read()).toEqual([
      ['share', 'on'],
      ['city', 'b'],
      ['colors', 'red'],
      ['colors', 'blue'],
    ])
  );
  expect(screen.getByLabelText('Uncontrolled')).toBeChecked();
  rerender(view(false));
  form.reset();
  await waitFor(() =>
    expect(read()).toEqual([
      ['city', 'a'],
      ['colors', 'green'],
    ])
  );
  expect(change).not.toHaveBeenCalled();
});

it('distinguishes a missing radio default from an explicitly selected empty value', async () => {
  const options = [
    { label: 'None', value: '' },
    { label: 'All', value: 'all' },
  ];
  render(
    <form aria-label='Choices'>
      <RadioGroup name='choice' label='Choice' required options={options} />
      <RadioGroup
        name='default'
        label='Default'
        defaultValue=''
        options={options}
      />
    </form>
  );
  const form = screen.getByRole('form') as HTMLFormElement;
  expect(form.checkValidity()).toBe(false);
  expect(new FormData(form).get('choice')).toBeNull();
  fireEvent.click(screen.getAllByLabelText('None')[0]);
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).get('choice')).toBe('');
  form.reset();
  await waitFor(() => expect(form.checkValidity()).toBe(false));
  expect(new FormData(form).get('default')).toBe('');
});

it('ignores a reset while the owner ref is detached', () => {
  const ref = {
    current: document.createElement('input') as HTMLInputElement | null,
  };
  const reset = vi.fn();
  renderHook(() => useFormReset({ current: null }, reset));
  const { unmount } = renderHook(() => useFormReset(ref, reset));
  ref.current = null;
  fireEvent.reset(document.body);
  unmount();
  expect(reset).not.toHaveBeenCalled();
});
