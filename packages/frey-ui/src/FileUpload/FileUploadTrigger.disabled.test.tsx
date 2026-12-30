import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FileUpload } from './index';

describe('FileUpload.Trigger disabled asChild behavior', () => {
  it('disables a native button child', () => {
    const onClick = vi.fn();
    const { container } = render(
      <FileUpload label='Attachment' disabled>
        <FileUpload.Trigger asChild>
          <button type='button' onClick={onClick}>
            Attach file
          </button>
        </FileUpload.Trigger>
      </FileUpload>
    );
    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    const inputClick = vi.spyOn(input, 'click');
    const trigger = screen.getByRole('button', { name: 'Attach file' });

    fireEvent.click(trigger);

    expect(trigger).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
    expect(inputClick).not.toHaveBeenCalled();
  });

  it('suppresses activation for a non-button child', () => {
    const onClick = vi.fn();
    const { container } = render(
      <FileUpload label='Attachment' disabled>
        <FileUpload.Trigger asChild>
          <a href='/upload' onClick={onClick}>
            Attach link
          </a>
        </FileUpload.Trigger>
      </FileUpload>
    );
    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    const inputClick = vi.spyOn(input, 'click');
    const trigger = screen.getByRole('link', { name: 'Attach link' });

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-disabled', 'true');
    expect(onClick).not.toHaveBeenCalled();
    expect(inputClick).not.toHaveBeenCalled();
  });
});

it('cancels capture and auxiliary actions from disabled triggers and children', () => {
  const action = vi.fn();
  render(
    <FileUpload label='Attachment'>
      <FileUpload.Trigger
        disabled
        asChild
        onClickCapture={action}
        onAuxClickCapture={action}
        onAuxClick={action}
      >
        <a
          href='#attach'
          onClickCapture={action}
          onAuxClickCapture={action}
          onAuxClick={action}
          aria-disabled={false}
        >
          Choose
        </a>
      </FileUpload.Trigger>
    </FileUpload>
  );
  const link = screen.getByRole('link');
  expect(link).toHaveAttribute('aria-disabled', 'true');
  expect(fireEvent.click(link)).toBe(false);
  expect(
    fireEvent(
      link,
      new MouseEvent('auxclick', { button: 1, bubbles: true, cancelable: true })
    )
  ).toBe(false);
  expect(action).not.toHaveBeenCalled();
});
