import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { type ChangeEvent, createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import Combobox, { type ComboboxOption } from './index';

const options: ReadonlyArray<ComboboxOption> = [
  {
    value: 'indonesia',
    label: 'Indonesia',
  },
  {
    value: 'singapore',
    label: 'Singapore',
  },
  {
    value: 'japan',
    label: 'Japan',
  },
];

function ControlledCombobox() {
  const [value, setValue] = useState('Indonesia');

  return (
    <>
      <Combobox
        label='Country'
        options={options}
        value={value}
        onChange={(event: ChangeEvent<HTMLInputElement>) =>
          setValue(event.target.value)
        }
      />
      <small data-testid='current-value'>{value}</small>
    </>
  );
}

function ControlledSelectCombobox() {
  const [value, setValue] = useState('Indonesia');

  return (
    <Combobox
      label='Country'
      options={options}
      value={value}
      onChange={(event: ChangeEvent<HTMLInputElement>) =>
        setValue(event.target.value)
      }
    />
  );
}

function DisableAfterOpenCombobox() {
  const [isDisabled, setIsDisabled] = useState(false);

  return (
    <div>
      <button type='button' onClick={() => setIsDisabled(true)}>
        Disable combobox
      </button>
      <Combobox label='Country' options={options} disabled={isDisabled} />
    </div>
  );
}

describe('Combobox', () => {
  it('renders with an accessible label', () => {
    render(<Combobox label='Country' options={options} />);

    expect(
      screen.getByRole('combobox', {
        name: 'Country',
      })
    ).toBeInTheDocument();
  });

  it('forwards object refs to the input element', () => {
    const ref = createRef<HTMLInputElement>();

    render(<Combobox label='Country' options={options} ref={ref} />);

    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it('supports callback refs', () => {
    let callbackRefNode: HTMLInputElement | null = null;

    render(
      <Combobox
        label='Country'
        options={options}
        ref={(node) => {
          callbackRefNode = node;
        }}
      />
    );

    expect(callbackRefNode).toBeInstanceOf(HTMLInputElement);
  });

  it('filters options based on typed query', async () => {
    const user = userEvent.setup();

    render(<Combobox label='Country' options={options} />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    await user.type(input, 'jap');

    expect(screen.getByRole('option', { name: 'Japan' })).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'Indonesia' })
    ).not.toBeInTheDocument();
  });

  it('selects an option in uncontrolled mode', async () => {
    const user = userEvent.setup();

    render(<Combobox label='Country' options={options} />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    await user.clear(input);
    await user.click(screen.getByRole('option', { name: 'Japan' }));

    expect(input).toHaveValue('Japan');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('supports controlled value updates', async () => {
    const user = userEvent.setup();

    render(<ControlledCombobox />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.clear(input);
    await user.type(input, 'Japan');

    expect(screen.getByTestId('current-value')).toHaveTextContent('Japan');
  });

  it('supports keyboard navigation and selection', async () => {
    const user = userEvent.setup();

    render(<Combobox label='Country' options={options} />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    expect(input).toHaveValue('Singapore');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('opens options on ArrowDown when focus handler prevents auto-open', async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        label='Country'
        options={options}
        onFocus={(event) => event.preventDefault()}
      />
    );

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    input.focus();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Indonesia' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('keeps active option unset when filtered options are empty', async () => {
    const user = userEvent.setup();

    render(<Combobox label='Country' options={options} />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    await user.type(input, 'zzzz-no-match');
    await user.keyboard('{ArrowDown}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('No results found');
    expect(input).not.toHaveAttribute('aria-activedescendant');
  });

  it('keeps active option unset when all filtered options are disabled', async () => {
    const user = userEvent.setup();
    const allDisabledOptions: ReadonlyArray<ComboboxOption> = [
      {
        value: 'indonesia',
        label: 'Indonesia',
        disabled: true,
      },
      {
        value: 'japan',
        label: 'Japan',
        disabled: true,
      },
    ];

    render(<Combobox label='Country' options={allDisabledOptions} />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(input).not.toHaveAttribute('aria-activedescendant');
  });

  it('opens options on ArrowUp and highlights the previous enabled option', async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        label='Country'
        options={options}
        onFocus={(event) => event.preventDefault()}
      />
    );

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    input.focus();
    await user.keyboard('{ArrowUp}');

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Japan' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('supports ArrowUp navigation when popup is already open', async () => {
    const user = userEvent.setup();

    render(<Combobox label='Country' options={options} />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    await user.keyboard('{ArrowUp}');

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Japan' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('closes the options popup on Escape', async () => {
    const user = userEvent.setup();

    render(<Combobox label='Country' options={options} />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('keeps popup open when input blurs to an element inside combobox', async () => {
    const user = userEvent.setup();

    render(<Combobox label='Country' options={options} />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);

    const option = screen.getByRole('option', { name: 'Indonesia' });

    fireEvent.blur(input, {
      relatedTarget: option,
    });

    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('does not open popup from click when click event is default prevented', async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        label='Country'
        options={options}
        onFocus={(event) => event.preventDefault()}
        onClick={(event) => event.preventDefault()}
      />
    );

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('does not handle navigation when keydown is already default prevented', async () => {
    const user = userEvent.setup();

    render(
      <Combobox
        label='Country'
        options={options}
        onKeyDown={(event) => event.preventDefault()}
      />
    );

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    await user.keyboard('{ArrowDown}');

    expect(input).not.toHaveAttribute('aria-activedescendant');
  });

  it('does not select when active option becomes stale before Enter', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Combobox label='Country' options={options} />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    await user.keyboard('{ArrowDown}{ArrowDown}');

    rerender(
      <Combobox
        label='Country'
        options={[
          {
            value: 'indonesia',
            label: 'Indonesia',
          },
        ]}
      />
    );

    await user.keyboard('{Enter}');

    expect(input).toHaveValue('');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('does not select disabled options', async () => {
    const user = userEvent.setup();
    const optionsWithDisabled: ReadonlyArray<ComboboxOption> = [
      {
        value: 'indonesia',
        label: 'Indonesia',
      },
      {
        value: 'japan',
        label: 'Japan',
        disabled: true,
      },
    ];

    render(<Combobox label='Country' options={optionsWithDisabled} />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    const disabledOption = screen.getByRole('option', { name: 'Japan' });

    expect(disabledOption).toBeDisabled();
    await user.click(disabledOption);

    expect(input).toHaveValue('');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('falls back to direct value assignment when native input setter is missing', () => {
    render(
      <Combobox
        label='Country'
        options={options}
        onChange={() => {
          // no-op
        }}
      />
    );

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    fireEvent.focus(input);

    const getOwnPropertyDescriptorSpy = vi
      .spyOn(Object, 'getOwnPropertyDescriptor')
      .mockImplementation(((target: object, property: PropertyKey) => {
        if (
          target === globalThis.HTMLInputElement.prototype &&
          property === 'value'
        ) {
          return undefined;
        }

        return Reflect.getOwnPropertyDescriptor(target, property);
      }) as typeof Object.getOwnPropertyDescriptor);

    try {
      fireEvent.click(screen.getByRole('option', { name: 'Japan' }));
    } finally {
      getOwnPropertyDescriptorSpy.mockRestore();
    }

    expect(input).toHaveValue('Japan');
  });

  it('uses listbox and option roles while options are visible', async () => {
    const user = userEvent.setup();

    render(<Combobox label='Country' options={options} />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);

    const listbox = screen.getByRole('listbox');
    const option = screen.getByRole('option', {
      name: 'Indonesia',
    });

    expect(listbox).toBeInTheDocument();
    expect(option).toHaveAttribute('tabindex', '-1');
  });

  it('keeps listbox closed after selecting an option in controlled mode', async () => {
    const user = userEvent.setup();

    render(<ControlledSelectCombobox />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    await user.clear(input);
    await user.click(screen.getByRole('option', { name: 'Japan' }));

    expect(input).toHaveValue('Japan');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('updates aria-expanded and aria-controls when component becomes disabled', async () => {
    const user = userEvent.setup();

    render(<DisableAfterOpenCombobox />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).toHaveAttribute('aria-controls');

    await user.click(screen.getByRole('button', { name: 'Disable combobox' }));

    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).not.toHaveAttribute('aria-controls');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('marks combobox invalid and shows error text', () => {
    render(
      <Combobox label='Country' options={options} error='Country is required' />
    );

    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveAttribute(
      'aria-invalid',
      'true'
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Country is required');
  });

  it('does not open options when disabled', async () => {
    const user = userEvent.setup();

    render(<Combobox label='Country' options={options} disabled />);

    const input = screen.getByRole('combobox', {
      name: 'Country',
    });

    await user.click(input);

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <Combobox label='Country' options={options} />
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

it('only consumes Escape for its own open popup, including no results', () => {
  render(<Combobox options={[]} label='Search' />);
  const input = screen.getByRole('combobox');
  fireEvent.focus(input);
  expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(false);
  expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(true);
});

it.each(['disabled', 'reordered', 'readonly', 'ambiguous'])(
  'validates current identity when %s',
  (mode) => {
    const change = vi.fn();
    const view = (items: ReadonlyArray<ComboboxOption>, readOnly = false) => (
      <Combobox
        readOnly={readOnly}
        onChange={change}
        label='City'
        options={items}
      />
    );
    const { rerender } = render(view(options));
    const input = screen.getByRole('combobox');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const first = { ...options[0], disabled: mode === 'disabled' };
    rerender(
      view(
        [options[1], first, ...(mode === 'ambiguous' ? [options[0]] : [])],
        mode === 'readonly'
      )
    );
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(change).toHaveBeenCalledTimes(mode === 'reordered' ? 1 : 0);
    expect(input).toHaveValue(mode === 'reordered' ? 'Indonesia' : '');
  }
);
it('waits for composition to end before accepting a deliberate Enter', () => {
  render(<Combobox label='City' options={options} />);
  const input = screen.getByRole('combobox');
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  fireEvent.compositionStart(input);
  fireEvent.keyDown(input, { key: 'Enter' });
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(input).toHaveValue('');
  fireEvent.compositionEnd(input);
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  expect(input).toHaveValue('');
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(input).toHaveValue('Indonesia');
});

it.each([1, 0.75])(
  'moves only its own list scrollport at zoom %s and tolerates a temporarily missing option',
  (zoom) => {
    render(<Combobox options={options} label='Country' />);
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    const list = screen.getByRole('listbox');
    const [first, second] = screen.getAllByRole('option');
    Object.defineProperty(list, 'clientHeight', { value: 60 });
    Object.defineProperty(list, 'currentCSSZoom', { value: zoom });
    list.style.padding = '4px';

    vi.spyOn(first, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, (4 - list.scrollTop) * zoom, 80, 20 * zoom)
    );
    vi.spyOn(second, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, (60 - list.scrollTop) * zoom, 80, 20 * zoom)
    );
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(list.scrollTop).toBe(0);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(list.scrollTop).toBe(24);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(list.scrollTop).toBe(0);
    second.removeAttribute('id');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(list.scrollTop).toBe(0);
  }
);

it('labels the expanded suggestion list even with the field label visually hidden', async () => {
  render(<Combobox label='Country' hideLabel options={options} />);
  await userEvent
    .setup()
    .click(screen.getByRole('combobox', { name: 'Country' }));
  const list = screen.getByRole('listbox', { name: 'Country' });
  expect(screen.getByRole('combobox')).toHaveAttribute(
    'aria-controls',
    list.id
  );
});
