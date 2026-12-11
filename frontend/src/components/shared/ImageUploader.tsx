'use client';
import { useId, useState } from 'react';
import { api } from '@/lib/api';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return `${file.name}: only JPG and PNG images are allowed.`;
  }
  if (file.size > MAX_SIZE_BYTES) {
    return `${file.name}: file must be 5 MB or smaller.`;
  }
  return null;
}

export async function uploadImageFile<T = unknown>(
  endpoint: string,
  file: File,
  fieldName = 'image',
): Promise<T> {
  const formData = new FormData();
  formData.append(fieldName, file);
  return api<T>(endpoint, { method: 'POST', body: formData });
}

interface ImageUploaderProps {
  label?: string;
  maxFiles?: number;
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
}

export function ImageUploader({
  label = 'Upload images',
  maxFiles = 5,
  files,
  onChange,
  disabled = false,
}: ImageUploaderProps) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);

  const handleSelect = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);

    if (files.length + incoming.length > maxFiles) {
      setError(`You can upload at most ${maxFiles} image${maxFiles === 1 ? '' : 's'}.`);
      return;
    }

    for (const file of incoming) {
      const validationError = validateImageFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    setError(null);
    onChange([...files, ...incoming]);
  };

  const removeAt = (index: number) => {
    setError(null);
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>

      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png"
        multiple={maxFiles > 1}
        disabled={disabled || files.length >= maxFiles}
        onChange={(e) => {
          handleSelect(e.target.files);
          e.target.value = '';
        }}
        className="block w-full rounded-card border border-dashed border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 file:mr-3 file:rounded-card file:border-0 file:bg-primary-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-700 hover:file:bg-primary-100 disabled:opacity-50"
      />

      <p className="text-xs text-muted-500">
        JPG or PNG, up to 5 MB each ({files.length}/{maxFiles} selected).
      </p>

      {error && (
        <p role="alert" className="text-sm text-danger-600">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${index}`}
              className="flex items-center justify-between rounded-card border border-gray-200 bg-white px-3 py-2 text-sm"
            >
              <span className="truncate text-gray-800">
                {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
              </span>
              <button
                type="button"
                onClick={() => removeAt(index)}
                className="ml-3 text-xs font-medium text-danger-600 hover:underline"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
