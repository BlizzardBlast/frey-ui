import clsx from 'clsx';
import React from 'react';
import { useClientLayoutEffect } from '../hooks/useClientLayoutEffect';
import { CloseIcon } from '../Icons';
import { useFileUploadContext } from './FileUploadContext';
import { FileUploadPreview } from './FileUploadPreview';
import styles from './fileUpload.module.css';
import { formatFileSize, formatFileType } from './fileValidation';

export type FileUploadItemProps = Omit<
  React.HTMLAttributes<HTMLLIElement>,
  'children'
> & {
  file?: File;
  fileIndex?: number;
  preview?: boolean;
  children?:
    | React.ReactNode
    | ((file: File, onRemove: () => void) => React.ReactNode);
};

type FileUploadItemComponent = React.ForwardRefExoticComponent<
  Readonly<FileUploadItemProps> & React.RefAttributes<HTMLLIElement>
>;

export const FileUploadItem: FileUploadItemComponent = React.forwardRef<
  HTMLLIElement,
  Readonly<FileUploadItemProps>
>(function FileUploadItem(
  { file, fileIndex, preview = true, children, className, style, ...itemProps },
  forwardedRef
) {
  const context = useFileUploadContext();
  const currentIndex = fileIndex ?? (file ? context.files.indexOf(file) : 0);
  const currentFile = context.files[currentIndex];
  // A custom renderer may retain its remove callback through a confirmation.
  const latest = React.useRef<typeof context | null>(null);
  useClientLayoutEffect(() => {
    latest.current = context;
    return () => {
      latest.current = null;
    };
  }, [context]);

  if (!currentFile || (file && currentFile !== file)) {
    return null;
  }

  const onRemove = () => {
    const owner = latest.current;
    if (!owner || owner.disabled || owner.files[currentIndex] !== currentFile)
      return;
    owner.removeFileAt(currentIndex, currentFile);
    owner.triggerRef.current?.focus();
  };

  let content: React.ReactNode;

  if (typeof children === 'function') {
    content = children(currentFile, onRemove);
  } else if (children !== undefined) {
    content = children;
  } else {
    content = (
      <div className={styles.itemContent}>
        {preview && <FileUploadPreview file={currentFile} />}

        <span className={styles.fileDetails}>
          <span className={styles.fileName} title={currentFile.name}>
            {currentFile.name}
          </span>
          <span className={styles.fileMeta}>
            {formatFileType(currentFile)} · {formatFileSize(currentFile.size)}
          </span>
        </span>

        <button
          type='button'
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          disabled={context.disabled}
          aria-label={`Remove ${currentFile.name}`}
          className={styles.removeButton}
        >
          <CloseIcon size='sm' />
        </button>
      </div>
    );
  }

  return (
    <li
      ref={forwardedRef}
      className={clsx(styles.item, className)}
      style={style}
      {...itemProps}
    >
      {content}
    </li>
  );
});

FileUploadItem.displayName = 'FileUpload.Item';
