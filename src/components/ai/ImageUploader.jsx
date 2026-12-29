import { useRef, useState } from 'react';
import { UploadCloud, X, RefreshCw, Image as ImageIcon } from 'lucide-react';
import { validateImageFile, formatFileSize } from '../../utils/image';

export function ImageUploader({
  file,
  previewUrl,
  onSelect,
  onRemove,
  error: externalError,
  label = 'Upload Road Photograph',
  helperText = 'JPG, JPEG, PNG, or WEBP • Max 5 MB (auto-compressed before upload)',
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleFile = (selected) => {
    if (!selected) return;
    const { valid, error } = validateImageFile(selected);
    if (!valid) {
      setLocalError(error);
      return;
    }
    setLocalError('');
    onSelect?.(selected);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer?.files?.[0];
    handleFile(dropped);
  };

  const shownError = externalError || localError;

  return (
    <div className="space-y-2">
      {label && <label className="label-text">{label}</label>}

      {previewUrl ? (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-navy-700 dark:bg-navy-950">
          <img
            src={previewUrl}
            alt="Selected road photograph preview"
            className="max-h-80 w-full object-contain"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white/95 px-4 py-2.5 dark:border-navy-800 dark:bg-navy-900/95">
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <ImageIcon className="h-4 w-4 shrink-0 text-electric-500" />
              <span className="truncate font-medium">{file?.name || 'Road image selected'}</span>
              {file?.size && <span className="shrink-0 text-slate-400">({formatFileSize(file.size)})</span>}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-navy-700 dark:text-slate-200 dark:hover:bg-navy-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  setLocalError('');
                  onRemove?.();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
              >
                <X className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
            dragging
              ? 'border-electric-500 bg-electric-50/70 dark:bg-electric-500/10'
              : 'border-slate-300 bg-slate-50/70 hover:border-electric-400 hover:bg-electric-50/30 dark:border-navy-700 dark:bg-navy-950/60 dark:hover:border-electric-500/60'
          }`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-electric-100 text-electric-600 dark:bg-electric-500/15 dark:text-electric-400">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Drop road photo here, or <span className="text-electric-600 dark:text-electric-400">browse files</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{helperText}</p>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {shownError && (
        <p className="text-xs font-medium text-red-600 dark:text-red-400">{shownError}</p>
      )}
    </div>
  );
}
