import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import Button from '../Button';
import { FileUpload } from './index';

describe('FileUpload', () => {
  it('renders a polished empty single-file composition', () => {
    const { container } = render(<FileUpload label='Attachment' />);

    expect(
      screen.getByRole('group', { name: 'Attachment' })
    ).toBeInTheDocument();
    expect(screen.getByText('Drag and drop a file here')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Browse files' })
    ).toBeInTheDocument();

    const dropzone = screen.getByRole('region', { name: 'Attachment' });
    expect(dropzone).toHaveAttribute('data-state', 'empty');
    expect(dropzone).toHaveAttribute('data-default-content', 'true');

    const input = container.querySelector('input[type="file"]');
    expect(input?.getAttribute('aria-labelledby')).toContain('-label');
  });

  it('uses compact replacement copy after a single file is selected', () => {
    const file = new File(['hello'], 'greeting.txt', { type: 'text/plain' });

    render(<FileUpload label='Attachment' value={[file]} />);

    const dropzone = screen.getByRole('region', { name: 'Attachment' });
    expect(dropzone).toHaveAttribute('data-state', 'replace');
    expect(screen.getByText('Drop a new file to replace')).toBeInTheDocument();
    expect(
      screen.getByText(
        'The current file remains until a valid replacement is selected'
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Replace file' })
    ).toBeInTheDocument();

    fireEvent.dragEnter(dropzone, {
      dataTransfer: { files: [], types: ['Files'] },
    });

    expect(screen.getByText('Drop the file to replace')).toBeInTheDocument();
  });

  it('uses append copy when multiple files are already selected', () => {
    const selected = new File(['selected'], 'selected.txt', {
      type: 'text/plain',
    });

    render(
      <FileUpload label='Attachments' multiple value={[selected]}>
        <FileUpload.Dropzone data-testid='dropzone' />
      </FileUpload>
    );

    const dropzone = screen.getByTestId('dropzone');
    expect(dropzone).toHaveAttribute('data-state', 'append');
    expect(screen.getByText('Add more files')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Add files' })
    ).toBeInTheDocument();

    fireEvent.dragEnter(dropzone, {
      dataTransfer: { files: [], types: ['Files'] },
    });

    expect(screen.getByText('Drop files to add')).toBeInTheDocument();
  });

  it('adds dropped files and renders their metadata', () => {
    const onValueChange = vi.fn();
    const file = new File(['hello'], 'greeting.txt', {
      type: 'text/plain',
      lastModified: 123,
    });

    render(
      <FileUpload label='Attachments' onValueChange={onValueChange}>
        <FileUpload.Dropzone data-testid='dropzone' />
        <FileUpload.List />
      </FileUpload>
    );

    fireEvent.drop(screen.getByTestId('dropzone'), {
      dataTransfer: { files: [file], types: ['Files'] },
    });

    expect(onValueChange).toHaveBeenCalledWith([file]);
    expect(screen.getByRole('listitem')).toHaveTextContent('greeting.txt');
    expect(screen.getByRole('listitem')).toHaveTextContent('TXT · 5 B');
    expect(screen.getByRole('status')).toHaveTextContent('1 file added');
    expect(screen.getByTestId('dropzone')).toHaveAttribute(
      'data-state',
      'replace'
    );
    expect(
      screen.getByRole('button', { name: 'Replace file' })
    ).toBeInTheDocument();
  });

  it('opens the file dialog through the default trigger', () => {
    const { container } = render(<FileUpload label='Attachments' />);
    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    const clickSpy = vi.spyOn(input, 'click');

    fireEvent.click(screen.getByRole('button', { name: 'Browse files' }));

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('supports an asChild trigger', () => {
    const { container } = render(
      <FileUpload label='Attachment'>
        <FileUpload.Trigger asChild>
          <Button variant='secondary'>Attach file</Button>
        </FileUpload.Trigger>
      </FileUpload>
    );
    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    const clickSpy = vi.spyOn(input, 'click');

    fireEvent.click(screen.getByRole('button', { name: 'Attach file' }));

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('respects prevented trigger clicks', () => {
    const onClick = vi.fn((event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
    });
    const { container } = render(
      <FileUpload label='Attachment'>
        <FileUpload.Trigger onClick={onClick}>Attach file</FileUpload.Trigger>
      </FileUpload>
    );
    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    const clickSpy = vi.spyOn(input, 'click');

    fireEvent.click(screen.getByRole('button', { name: 'Attach file' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(clickSpy).not.toHaveBeenCalled();
  });

  it('composes consumer and internal drop handlers', () => {
    const onDrop = vi.fn();
    const onValueChange = vi.fn();
    const file = new File(['x'], 'file.txt', { type: 'text/plain' });

    render(
      <FileUpload label='Attachments' onValueChange={onValueChange}>
        <FileUpload.Dropzone data-testid='dropzone' onDrop={onDrop} />
      </FileUpload>
    );

    fireEvent.drop(screen.getByTestId('dropzone'), {
      dataTransfer: { files: [file], types: ['Files'] },
    });

    expect(onDrop).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith([file]);
  });

  it('allows a consumer to prevent internal drop handling', () => {
    const onValueChange = vi.fn();
    const file = new File(['x'], 'file.txt', { type: 'text/plain' });

    render(
      <FileUpload label='Attachments' onValueChange={onValueChange}>
        <FileUpload.Dropzone
          data-testid='dropzone'
          onDrop={(event) => event.preventDefault()}
        />
      </FileUpload>
    );

    fireEvent.drop(screen.getByTestId('dropzone'), {
      dataTransfer: { files: [file], types: ['Files'] },
    });

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('removes one duplicate file at a time and returns focus to the trigger', () => {
    const onValueChange = vi.fn();
    const file = new File(['x'], 'duplicate.txt', { type: 'text/plain' });

    render(
      <FileUpload
        label='Attachments'
        multiple
        value={[file, file]}
        onValueChange={onValueChange}
      />
    );

    const trigger = screen.getByRole('button', { name: 'Add files' });
    const removeButtons = screen.getAllByRole('button', {
      name: 'Remove duplicate.txt',
    });

    fireEvent.click(removeButtons[0]);

    expect(onValueChange).toHaveBeenCalledWith([file]);
    expect(trigger).toHaveFocus();
  });

  it('shows and removes the indexed attachment, ignoring stale and mismatched rows', () => {
    const first = new File(['a'], 'first.txt');
    const second = new File(['b'], 'second.txt');
    const onValueChange = vi.fn();
    const view = (files: File[]) => (
      <FileUpload
        label='Files'
        multiple
        value={files}
        onValueChange={onValueChange}
      >
        <ul>
          <FileUpload.Item fileIndex={1} />
          <FileUpload.Item fileIndex={2} />
          <FileUpload.Item file={first} fileIndex={1} />
        </ul>
      </FileUpload>
    );
    const { rerender } = render(view([first, second]));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Remove second.txt' }));
    expect(onValueChange).toHaveBeenCalledWith([first]);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    rerender(view([first]));
    expect(screen.queryByRole('listitem')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('second.txt removed');
  });

  it('ignores a delayed removal after replacement, disabling, or unmount', () => {
    const first = new File(['a'], 'first.txt');
    const next = new File(['b'], 'second.txt');
    const onValueChange = vi.fn();
    const callbacks: Array<() => void> = [];
    const view = (file: File, disabled = false) => (
      <FileUpload
        label='Files'
        value={[file]}
        disabled={disabled}
        onValueChange={onValueChange}
      >
        <ul>
          <FileUpload.Item file={file}>
            {(current, remove) => {
              callbacks.push(remove);
              return current.name;
            }}
          </FileUpload.Item>
        </ul>
      </FileUpload>
    );
    const { rerender, unmount } = render(view(first));
    const removeFirst = callbacks[0];
    rerender(view(next));
    removeFirst();
    const removeNext = callbacks[callbacks.length - 1];
    rerender(view(next, true));
    removeNext();
    unmount();
    removeNext();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('only announces controlled additions when the owner accepts the files', () => {
    const file = new File(['x'], 'notes.txt');
    const view = (files: File[]) => (
      <FileUpload label='Files' value={files} multiple accept='.txt' />
    );
    const { rerender } = render(view([]));
    fireEvent.drop(screen.getByRole('region'), {
      dataTransfer: {
        files: [file, new File([], 'photo.png')],
        types: ['Files'],
      },
    });
    expect(screen.getByRole('status').textContent).toBe('1 file was rejected');
    rerender(view([file]));
    expect(screen.getByRole('status')).toHaveTextContent('1 file added');
  });

  it('announces committed file changes by identity and count, ignoring reordering', () => {
    const first = new File(['a'], 'first.txt');
    const second = new File(['b'], 'second.txt');
    const third = new File(['c'], 'third.txt');
    const view = (files: File[]) => (
      <FileUpload label='Files' value={files} multiple />
    );
    const { rerender } = render(view([first, second, first]));
    const status = screen.getByRole('status');
    rerender(view([second, first, first]));
    expect(status).toBeEmptyDOMElement();
    rerender(view([first, second]));
    expect(status).toHaveTextContent('first.txt removed');
    rerender(view([second, third]));
    expect(status).toHaveTextContent('1 file added');
    rerender(view([second, third, third]));
    expect(status).toHaveTextContent('1 file added');
    rerender(view([second]));
    expect(status).toHaveTextContent('2 files removed');
    rerender(view([first, first, second]));
    expect(status).toHaveTextContent('2 files added');
    rerender(view([]));
    expect(status).toHaveTextContent('Files cleared');
  });

  it('renders custom item content', () => {
    const file = new File(['x'], 'custom.txt', { type: 'text/plain' });

    render(
      <FileUpload label='Attachments' value={[file]}>
        <FileUpload.List>
          <FileUpload.Item>
            {(currentFile) => (
              <span data-testid='custom-item'>{currentFile.name}</span>
            )}
          </FileUpload.Item>
        </FileUpload.List>
      </FileUpload>
    );

    expect(screen.getByTestId('custom-item')).toHaveTextContent('custom.txt');
  });

  it('does not render an empty list', () => {
    render(
      <FileUpload label='Attachments'>
        <FileUpload.List data-testid='file-list' />
      </FileUpload>
    );

    expect(screen.queryByTestId('file-list')).not.toBeInTheDocument();
  });

  it('displays deduplicated rejection messages with structured details', () => {
    const onFilesRejected = vi.fn();
    const first = new File(['x'], 'first.exe', { type: '' });
    const second = new File(['x'], 'second.exe', { type: '' });

    render(
      <FileUpload
        label='Attachments'
        accept='image/*'
        multiple
        onFilesRejected={onFilesRejected}
      >
        <FileUpload.Dropzone data-testid='dropzone' />
      </FileUpload>
    );

    fireEvent.drop(screen.getByTestId('dropzone'), {
      dataTransfer: { files: [first, second], types: ['Files'] },
    });

    expect(screen.getAllByText('File type is not allowed')).toHaveLength(1);
    expect(onFilesRejected).toHaveBeenCalledWith([
      {
        file: first,
        code: 'file-invalid-type',
        reason: 'File type is not allowed',
      },
      {
        file: second,
        code: 'file-invalid-type',
        reason: 'File type is not allowed',
      },
    ]);
  });

  it('propagates disabled state and native required state', () => {
    const { container } = render(
      <FileUpload label='Attachment' disabled required />
    );

    expect(screen.getByRole('button', { name: 'Browse files' })).toBeDisabled();
    expect(container.querySelector('input[type="file"]')).toBeRequired();
  });

  it('focuses the trigger when native validation fails', () => {
    const { container } = render(<FileUpload label='Attachment' required />);
    const trigger = screen.getByRole('button', { name: 'Browse files' });
    const input = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;

    fireEvent.invalid(input);

    expect(trigger).toHaveFocus();
  });

  it('marks the dropzone as dragging only for file payloads', () => {
    render(
      <FileUpload label='Attachments'>
        <FileUpload.Dropzone data-testid='dropzone' />
      </FileUpload>
    );
    const dropzone = screen.getByTestId('dropzone');

    fireEvent.dragEnter(dropzone, {
      dataTransfer: { files: [], types: ['text/plain'] },
    });
    expect(dropzone).not.toHaveAttribute('data-dragging');

    fireEvent.dragEnter(dropzone, {
      dataTransfer: { files: [], types: ['Files'] },
    });
    expect(dropzone).toHaveAttribute('data-dragging', 'true');
    expect(screen.getByText('Drop the file to add')).toBeInTheDocument();
  });

  it('throws when a compound child is used outside FileUpload', () => {
    expect(() =>
      render(<FileUpload.Trigger>Upload</FileUpload.Trigger>)
    ).toThrow('must be rendered inside <FileUpload>');
  });

  it('has no accessibility violations in default and populated states', async () => {
    const file = new File(['hello'], 'greeting.txt', { type: 'text/plain' });
    const { container, rerender } = render(
      <FileUpload label='Attachments' helperText='Up to 5 MB' />
    );

    expect(await axe(container)).toHaveNoViolations();

    rerender(
      <FileUpload label='Attachments' helperText='Up to 5 MB' value={[file]} />
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});

it('keeps validation and caller descriptions on native and slotted upload triggers', () => {
  render(
    <>
      <span id='extra'>PDF only</span>
      <FileUpload label='Files' helperText='10 MB maximum' error='Rejected'>
        <FileUpload.Trigger aria-describedby='extra' aria-invalid={false}>
          Browse
        </FileUpload.Trigger>
        <FileUpload.Trigger asChild>
          <button type='button' aria-describedby='extra' aria-invalid={false}>
            Choose
          </button>
        </FileUpload.Trigger>
      </FileUpload>
    </>
  );
  for (const name of ['Browse', 'Choose']) {
    const trigger = screen.getByRole('button', { name });
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    expect(trigger).toHaveAccessibleDescription(/Rejected 10 MB maximum/);
    expect(trigger).toHaveAccessibleDescription(/PDF only/);
  }
});
