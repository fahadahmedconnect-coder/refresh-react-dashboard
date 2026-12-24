import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

// Toolbar configuration
const modules = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ color: [] }, { background: [] }],
    [{ list: 'ordered' }, { list: 'bullet' }],
    [{ align: [] }],
    ['link'],
    ['clean'],
  ],
};

const formats = [
  'header',
  'bold',
  'italic',
  'underline',
  'strike',
  'color',
  'background',
  'list',
  'bullet',
  'align',
  'link',
];

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write something...',
  disabled = false,
  rows = 6,
}) {
  const minHeight = rows * 24;

  return (
    <div className="rich-text-editor">
      <ReactQuill
        theme="snow"
        value={value || ''}
        onChange={onChange}
        placeholder={placeholder}
        readOnly={disabled}
        modules={modules}
        formats={formats}
        style={{ minHeight: `${minHeight}px` }}
      />

      <style>{`
        .rich-text-editor .ql-toolbar {
          border: 1px solid hsl(var(--border));
          border-radius: 12px 12px 0 0;
          background: hsl(var(--muted) / 0.5);
        }

        .rich-text-editor .ql-container {
          border: 1px solid hsl(var(--border));
          border-top: none;
          border-radius: 0 0 12px 12px;
          background: hsl(var(--background));
          font-family: inherit;
          font-size: 14px;
          min-height: ${minHeight}px;
        }

        .rich-text-editor .ql-editor {
          min-height: ${minHeight}px;
          color: hsl(var(--foreground));
        }

        .rich-text-editor .ql-editor.ql-blank::before {
          color: hsl(var(--muted-foreground));
          font-style: normal;
        }

        .rich-text-editor .ql-toolbar button:hover,
        .rich-text-editor .ql-toolbar button:focus {
          color: hsl(var(--primary));
        }

        .rich-text-editor .ql-toolbar button.ql-active {
          color: hsl(var(--primary));
        }

        .rich-text-editor .ql-toolbar .ql-stroke {
          stroke: hsl(var(--muted-foreground));
        }

        .rich-text-editor .ql-toolbar .ql-fill {
          fill: hsl(var(--muted-foreground));
        }

        .rich-text-editor .ql-toolbar button:hover .ql-stroke,
        .rich-text-editor .ql-toolbar button.ql-active .ql-stroke {
          stroke: hsl(var(--primary));
        }

        .rich-text-editor .ql-toolbar button:hover .ql-fill,
        .rich-text-editor .ql-toolbar button.ql-active .ql-fill {
          fill: hsl(var(--primary));
        }

        .rich-text-editor .ql-toolbar .ql-picker {
          color: hsl(var(--muted-foreground));
        }

        .rich-text-editor .ql-toolbar .ql-picker-options {
          background: hsl(var(--card));
          border-color: hsl(var(--border));
          border-radius: 8px;
          box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
        }

        .rich-text-editor .ql-editor a {
          color: hsl(var(--primary));
        }

        .rich-text-editor .ql-container.ql-disabled {
          background: hsl(var(--muted));
          opacity: 0.6;
        }

        .rich-text-editor .ql-container:focus-within {
          border-color: hsl(var(--primary));
          box-shadow: 0 0 0 2px hsl(var(--primary) / 0.2);
        }
      `}</style>
    </div>
  );
}
