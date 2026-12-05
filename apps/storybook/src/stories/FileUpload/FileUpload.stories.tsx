import type { FileUploadProps } from 'frey-ui';
import { Button, FileUpload } from 'frey-ui';
import { useState } from 'react';
import { expect, within } from 'storybook/test';
import preview from '../../../.storybook/preview';

const STRING_TYPE = 'string';
const BOOLEAN_TYPE = 'boolean';
const NUMBER_TYPE = 'number';
const NONE_DEFAULT = 'None';
const FALSE_DEFAULT = 'false';
const PDF_MIME_TYPE = 'application/pdf';

/** Let people select and manage local files before a form uploads them. */
const meta = preview.type<{ args: FileUploadProps }>().meta({
  component: FileUpload,
  parameters: {
    layout: 'centered',
  },
  decorators: [
    (Story) => (
      <div style={{ width: 'min(36rem, 90vw)' }}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    children: {
      control: false,
      description: 'Custom compound component composition.',
      table: {
        type: { summary: 'ReactNode' },
        defaultValue: { summary: 'Default dropzone and file list' },
      },
    },
    label: {
      control: { type: 'text' },
      description: 'Accessible field label.',
      table: {
        type: { summary: STRING_TYPE },
        defaultValue: { summary: 'Required' },
      },
    },
    hideLabel: {
      control: { type: BOOLEAN_TYPE },
      description: 'Visually hides the field label.',
      table: {
        type: { summary: BOOLEAN_TYPE },
        defaultValue: { summary: FALSE_DEFAULT },
      },
    },
    helperText: {
      control: { type: 'text' },
      description: 'Additional guidance displayed below the field.',
      table: {
        type: { summary: STRING_TYPE },
        defaultValue: { summary: NONE_DEFAULT },
      },
    },
    error: {
      control: { type: 'text' },
      description: 'External validation error shown instead of rejections.',
      table: {
        type: { summary: STRING_TYPE },
        defaultValue: { summary: NONE_DEFAULT },
      },
    },
    required: {
      control: { type: BOOLEAN_TYPE },
      description: 'Marks the file input as required while empty.',
      table: {
        type: { summary: BOOLEAN_TYPE },
        defaultValue: { summary: FALSE_DEFAULT },
      },
    },
    id: {
      control: { type: 'text' },
      description: 'Stable identifier for the field and file input.',
      table: {
        type: { summary: STRING_TYPE },
        defaultValue: { summary: 'Generated' },
      },
    },
    name: {
      control: { type: 'text' },
      description: 'Name submitted by the native file input.',
      table: {
        type: { summary: STRING_TYPE },
        defaultValue: { summary: NONE_DEFAULT },
      },
    },
    className: {
      control: { type: 'text' },
      description: 'Additional class name for the field wrapper.',
      table: {
        type: { summary: STRING_TYPE },
        defaultValue: { summary: NONE_DEFAULT },
      },
    },
    style: {
      control: { type: 'object' },
      description: 'Inline styles for the field wrapper.',
      table: {
        type: { summary: 'CSSProperties' },
        defaultValue: { summary: NONE_DEFAULT },
      },
    },
    value: {
      control: false,
      description: 'Controlled selected files.',
      table: {
        type: { summary: 'File[]' },
        defaultValue: { summary: NONE_DEFAULT },
      },
    },
    defaultValue: {
      control: false,
      description: 'Initial files for uncontrolled usage.',
      table: {
        type: { summary: 'File[]' },
        defaultValue: { summary: '[]' },
      },
    },
    onValueChange: {
      action: 'value changed',
      description: 'Called whenever the selected files change.',
      table: {
        type: { summary: '(files: File[]) => void' },
        defaultValue: { summary: NONE_DEFAULT },
      },
    },
    onFilesRejected: {
      action: 'files rejected',
      description: 'Called with structured details for rejected files.',
      table: {
        type: { summary: '(rejected: FileUploadRejected[]) => void' },
        defaultValue: { summary: NONE_DEFAULT },
      },
    },
    disabled: {
      control: { type: BOOLEAN_TYPE },
      description: 'Disables browsing, dropping, and removal.',
      table: {
        type: { summary: BOOLEAN_TYPE },
        defaultValue: { summary: FALSE_DEFAULT },
      },
    },
    accept: {
      control: { type: 'text' },
      description: 'Accepted MIME types or file extensions.',
      table: {
        type: { summary: STRING_TYPE },
        defaultValue: { summary: 'Any file' },
      },
    },
    maxSize: {
      control: { type: NUMBER_TYPE },
      description: 'Maximum file size in bytes.',
      table: {
        type: { summary: NUMBER_TYPE },
        defaultValue: { summary: 'Unlimited' },
      },
    },
    minSize: {
      control: { type: NUMBER_TYPE },
      description: 'Minimum file size in bytes.',
      table: {
        type: { summary: NUMBER_TYPE },
        defaultValue: { summary: '0' },
      },
    },
    maxFiles: {
      control: { type: NUMBER_TYPE },
      description: 'Maximum number of selected files.',
      table: {
        type: { summary: NUMBER_TYPE },
        defaultValue: { summary: 'Unlimited' },
      },
    },
    multiple: {
      control: { type: BOOLEAN_TYPE },
      description: 'Allows more than one selected file.',
      table: {
        type: { summary: BOOLEAN_TYPE },
        defaultValue: { summary: FALSE_DEFAULT },
      },
    },
    validate: {
      control: false,
      description: 'Custom validation function returning an error or null.',
      table: {
        type: { summary: '(file: File) => string | null' },
        defaultValue: { summary: NONE_DEFAULT },
      },
    },
  },
});

const previewFile = new File(
  [
    Uint8Array.from([
      137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1,
      0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84,
      8, 215, 99, 248, 207, 192, 240, 31, 0, 5, 0, 1, 255, 137, 153, 61, 29, 0,
      0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
    ]),
  ],
  'profile-photo.png',
  { type: 'image/png', lastModified: 1 }
);

const reportFile = new File(['Quarterly report'], 'quarterly-report.pdf', {
  type: PDF_MIME_TYPE,
  lastModified: 2,
});

/** Use the standard upload field for a single attachment. */
export const Default = meta.story({
  args: {
    label: 'Attachment',
    helperText:
      'Files are selected locally and are not uploaded automatically.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const dropzone = canvas.getByRole('region', { name: 'Attachment' });

    await expect(dropzone).toHaveAttribute('data-state', 'empty');
    await expect(
      canvas.getByRole('button', { name: 'Browse files' })
    ).toBeInTheDocument();
    await expect(
      canvas.getByText('Drag and drop a file here')
    ).toBeInTheDocument();
  },
});

/** Show the selected attachment and give people a way to remove it. */
export const SelectedSingleFile = meta.story({
  args: {
    label: 'Attachment',
    defaultValue: [previewFile],
    helperText:
      'Files are selected locally and are not uploaded automatically.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const dropzone = canvas.getByRole('region', { name: 'Attachment' });

    await expect(dropzone).toHaveAttribute('data-state', 'replace');
    await expect(
      canvas.getByRole('button', { name: 'Replace file' })
    ).toBeInTheDocument();
    await expect(canvas.getByText('profile-photo.png')).toBeInTheDocument();
  },
});

/** Preview an image when the chosen file needs a visual confirmation. */
export const ImagePreview = meta.story({
  args: {
    label: 'Profile picture',
    accept: 'image/png,image/jpeg',
    maxSize: 2 * 1024 * 1024,
    defaultValue: [previewFile],
  },
});

/** Manage several attachments with one file input. */
export const MultipleFiles = meta.story({
  args: {
    label: 'Project files',
    multiple: true,
    maxFiles: 5,
    maxSize: 5 * 1024 * 1024,
    accept: 'image/*,.pdf,.docx',
    defaultValue: [previewFile, reportFile],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const dropzone = canvas.getByRole('region', { name: 'Project files' });

    await expect(dropzone).toHaveAttribute('data-state', 'append');
    await expect(
      canvas.getByRole('button', { name: 'Add files' })
    ).toBeInTheDocument();
  },
});

/** Explain why no more files can be added after reaching the limit. */
export const AtMaximumFiles = meta.story({
  args: {
    label: 'Project files',
    multiple: true,
    maxFiles: 2,
    accept: 'image/*,.pdf',
    defaultValue: [previewFile, reportFile],
    helperText: 'Remove a file before selecting another one.',
  },
});

/** Place a file picker behind a custom button when space is limited. */
export const TriggerOnly = meta.story({
  args: {
    label: 'Attachment',
    hideLabel: true,
  },
  render: (args) => (
    <FileUpload {...args}>
      <FileUpload.Trigger asChild>
        <Button variant='secondary'>Attach file</Button>
      </FileUpload.Trigger>
      <FileUpload.List />
    </FileUpload>
  ),
});

/** Compose the trigger and file list for a more tailored attachment workflow. */
export const CustomComposition = meta.story({
  args: {
    label: 'Design assets',
    accept: 'image/*',
    multiple: true,
    maxFiles: 3,
  },
  render: (args) => (
    <FileUpload {...args}>
      <FileUpload.Dropzone
        heading='Add design assets'
        description='Drop images here or browse from your device'
      />
      <FileUpload.List>
        <FileUpload.Item>
          {(file, onRemove) => (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <span>{file.name}</span>
              <Button variant='ghost' size='sm' onClick={onRemove}>
                Remove
              </Button>
            </div>
          )}
        </FileUpload.Item>
      </FileUpload.List>
    </FileUpload>
  ),
});

/** Let application state own the selected files. */
export const Controlled = meta.story({
  args: {
    label: 'Controlled files',
    multiple: true,
  },
  render: function ControlledFileUpload(args) {
    const [files, setFiles] = useState<File[]>([]);

    return <FileUpload {...args} value={files} onValueChange={setFiles} />;
  },
});

/** Show feedback when a replacement is rejected. */
export const ReplacementError = meta.story({
  args: {
    label: 'Profile picture',
    accept: 'image/png,image/jpeg',
    defaultValue: [previewFile],
    error: 'Choose a PNG or JPEG image smaller than 2 MB.',
  },
});

/** Display the reason a selected file cannot be accepted. */
export const ValidationError = meta.story({
  args: {
    label: 'Identity document',
    accept: '.pdf',
    maxSize: 1024 * 1024,
    error: 'Upload a PDF smaller than 1 MB.',
  },
});

/** Require an attachment before proceeding with the form. */
export const Required = meta.story({
  args: {
    label: 'Supporting document',
    required: true,
    helperText: 'A supporting document is required.',
  },
});

/** Show an unavailable file picker before any selection has been made. */
export const DisabledEmpty = meta.story({
  args: {
    label: 'Locked attachment',
    disabled: true,
  },
});

/** Keep selected files visible while changes are unavailable. */
export const Disabled = meta.story({
  args: {
    label: 'Locked attachment',
    disabled: true,
    defaultValue: [
      new File(['Locked'], 'locked-document.pdf', {
        type: PDF_MIME_TYPE,
      }),
    ],
  },
});

/** Check that a long filename fits without breaking the layout. */
export const LongFilename = meta.story({
  args: {
    label: 'Long filename',
    defaultValue: [
      new File(
        ['Long filename'],
        'final-approved-quarterly-financial-report-with-appendices-and-supporting-evidence.pdf',
        { type: PDF_MIME_TYPE }
      ),
    ],
  },
});

/** Check attachment actions in a narrow form column. */
export const NarrowContainer = meta.story({
  args: {
    label: 'Attachment',
    defaultValue: [previewFile],
  },
  render: (args) => (
    <div style={{ width: '20rem', maxWidth: '80vw' }}>
      <FileUpload {...args} />
    </div>
  ),
});
