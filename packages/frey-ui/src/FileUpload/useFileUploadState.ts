import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useClientLayoutEffect } from '../hooks/useClientLayoutEffect';
import { useControllableValue } from '../hooks/useControllableState';
import { useFormReset } from '../hooks/useFormReset';
import {
  type FileUploadRejected,
  type FileValidationRule,
  getFileValidationError,
} from './fileValidation';
import { useFileUploadDragState } from './useFileUploadDragState';

const EMPTY_FILES: File[] = [];

export type UseFileUploadStateOptions = FileValidationRule & {
  value?: File[];
  defaultValue?: File[];
  onValueChange?: (files: File[]) => void;
  onFilesRejected?: (rejected: FileUploadRejected[]) => void;
  disabled?: boolean;
};

export type UseFileUploadStateReturn = {
  files: File[];
  rejected: FileUploadRejected[];
  statusMessage: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onInputChange: React.ChangeEventHandler<HTMLInputElement>;
  openFileDialog: () => void;
  removeFile: (file: File) => void;
  removeFileAt: (index: number, expected?: File) => void;
  clearFiles: () => void;
  isDragOver: boolean;
  onDragEnter: React.DragEventHandler<HTMLElement>;
  onDragLeave: React.DragEventHandler<HTMLElement>;
  onDragOver: React.DragEventHandler<HTMLElement>;
  onDragEnd: React.DragEventHandler<HTMLElement>;
  onDrop: React.DragEventHandler<HTMLElement>;
};

function getSelectionMessage(
  acceptedCount: number,
  rejectedCount: number
): string {
  const parts: string[] = [];

  if (acceptedCount > 0) {
    parts.push(
      `${acceptedCount} ${acceptedCount === 1 ? 'file' : 'files'} added`
    );
  }

  if (rejectedCount > 0) {
    parts.push(
      `${rejectedCount} ${rejectedCount === 1 ? 'file was' : 'files were'} rejected`
    );
  }

  return parts.join('. ');
}

// Count occurrences because the same File can be selected more than once.
// Order alone does not tell us which attachment was added or removed.
function getCommittedChangeMessage(
  previous: File[],
  files: File[],
  rejectedCount: number
): string | undefined {
  const remaining = new Map<File, number>();
  for (const file of files) {
    remaining.set(file, (remaining.get(file) ?? 0) + 1);
  }
  const removed = previous.filter((file) => {
    const count = remaining.get(file);
    if (!count) return true;
    remaining.set(file, count - 1);
    return false;
  });

  const added = files.length - previous.length + removed.length;
  if (added) return getSelectionMessage(added, rejectedCount);
  if (!removed.length) return;
  if (removed.length === 1) return `${removed[0].name} removed`;
  return files.length ? `${removed.length} files removed` : 'Files cleared';
}

export function useFileUploadState(
  options: UseFileUploadStateOptions
): UseFileUploadStateReturn {
  const {
    value,
    defaultValue = EMPTY_FILES,
    onValueChange,
    onFilesRejected,
    disabled: disabledProp,
    accept,
    maxSize,
    minSize,
    maxFiles,
    multiple,
    validate,
  } = options;

  const isControlled = value !== undefined;
  const [files, setFiles, resetValue] = useControllableValue<File[]>(
    value,
    defaultValue,
    onValueChange
  );
  const [rejected, setRejected] = useState<FileUploadRejected[]>([]);
  const [statusMessage, setStatusMessage] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const filesRef = useRef(files);
  const disabled = Boolean(disabledProp);

  useClientLayoutEffect(() => {
    const previous = filesRef.current;
    filesRef.current = files;
    // A controlled owner can decline or defer a proposal. Announce only
    // changes to its committed selection, including same-size replacements.
    if (!isControlled || previous === files) return;
    const message = getCommittedChangeMessage(previous, files, rejected.length);
    if (message) setStatusMessage(message);
  }, [files, isControlled, rejected.length]);

  const validationRule = useMemo<FileValidationRule>(
    () => ({
      accept,
      maxSize,
      minSize,
      maxFiles,
      multiple: multiple === true,
      validate,
    }),
    [accept, maxSize, minSize, maxFiles, multiple, validate]
  );

  const syncInputFiles = useCallback((nextFiles: File[]): boolean => {
    const input = inputRef.current;

    if (!input) {
      return false;
    }

    if (nextFiles.length === 0) {
      input.value = '';
      return true;
    }

    if (typeof DataTransfer === 'undefined') {
      return false;
    }

    try {
      const dataTransfer = new DataTransfer();

      for (const file of nextFiles) {
        dataTransfer.items.add(file);
      }

      input.files = dataTransfer.files;
      return true;
    } catch {
      return false;
    }
  }, []);

  const proposeFiles = useCallback(
    (nextFiles: File[]) => {
      setFiles(nextFiles);

      if (isControlled) {
        syncInputFiles(filesRef.current);
        return;
      }

      filesRef.current = nextFiles;
      syncInputFiles(nextFiles);
    },
    [isControlled, setFiles, syncInputFiles]
  );

  const processFiles = useCallback(
    (incoming: File[]) => {
      if (disabled) {
        return;
      }

      let acceptedCount = 0;
      const nextRejected: FileUploadRejected[] = [];
      const isMultiple = validationRule.multiple === true;
      const currentFiles = isMultiple ? [...filesRef.current] : [];

      for (const file of incoming) {
        const validationError = getFileValidationError(
          file,
          validationRule,
          currentFiles
        );

        if (validationError) {
          nextRejected.push({ file, ...validationError });
          continue;
        }

        currentFiles.push(file);
        acceptedCount++;
      }

      setRejected(nextRejected);
      setStatusMessage(
        getSelectionMessage(
          isControlled ? 0 : acceptedCount,
          nextRejected.length
        )
      );

      if (nextRejected.length > 0) {
        onFilesRejected?.(nextRejected);
      }

      if (acceptedCount > 0) {
        proposeFiles(currentFiles);
        return;
      }

      syncInputFiles(filesRef.current);
    },
    [
      disabled,
      isControlled,
      onFilesRejected,
      proposeFiles,
      syncInputFiles,
      validationRule,
    ]
  );

  const removeFileAt = useCallback(
    (index: number, expected?: File) => {
      const currentFiles = filesRef.current;
      const removedFile = currentFiles[index];

      if (disabled || !removedFile || (expected && removedFile !== expected)) {
        return;
      }

      const nextFiles = [
        ...currentFiles.slice(0, index),
        ...currentFiles.slice(index + 1),
      ];

      setRejected([]);
      setStatusMessage(isControlled ? '' : `${removedFile.name} removed`);
      proposeFiles(nextFiles);
    },
    [disabled, isControlled, proposeFiles]
  );

  const removeFile = useCallback(
    (file: File) => {
      removeFileAt(filesRef.current.indexOf(file));
    },
    [removeFileAt]
  );

  const clearFiles = useCallback(() => {
    if (disabled) {
      return;
    }

    setRejected([]);
    setStatusMessage(isControlled ? '' : 'Files cleared');
    proposeFiles([]);
  }, [disabled, isControlled, proposeFiles]);

  const onInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const inputFiles = event.currentTarget.files;

      if (!inputFiles || inputFiles.length === 0) {
        return;
      }

      processFiles(Array.from(inputFiles));
    },
    [processFiles]
  );

  const openFileDialog = useCallback(() => {
    if (!disabled) {
      inputRef.current?.click();
    }
  }, [disabled]);

  useEffect(() => {
    syncInputFiles(files);
  }, [files, syncInputFiles]);

  useFormReset(inputRef, () => {
    setRejected([]);
    setStatusMessage('');
    filesRef.current = resetValue();
    syncInputFiles(filesRef.current);
  });

  const {
    isDragOver,
    onDragEnter,
    onDragLeave,
    onDragOver,
    onDragEnd,
    onDrop,
  } = useFileUploadDragState(processFiles, disabled);

  return useMemo(
    () => ({
      files,
      rejected,
      statusMessage,
      inputRef,
      onInputChange,
      openFileDialog,
      removeFile,
      removeFileAt,
      clearFiles,
      isDragOver,
      onDragEnter,
      onDragLeave,
      onDragOver,
      onDragEnd,
      onDrop,
    }),
    [
      clearFiles,
      files,
      isDragOver,
      onDragEnd,
      onDragEnter,
      onDragLeave,
      onDragOver,
      onDrop,
      onInputChange,
      openFileDialog,
      rejected,
      removeFile,
      removeFileAt,
      statusMessage,
    ]
  );
}
