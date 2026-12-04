import { useState, useRef } from 'react';
import { UploadCloud, X, FileAudio } from 'lucide-react';

interface AudioUploadProps {
  onFileSelect: (file: File | null) => void;
  disabled?: boolean;
}

export function AudioUpload({ onFileSelect, disabled = false }: AudioUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const supportedTypes = [
    'audio/wav',
    'audio/mpeg',
    'audio/mp3',
    'audio/flac',
    'audio/ogg',
    'audio/x-m4a',
  ];

  const handleFile = (selectedFile: File) => {
    setError(null);
    if (
      !supportedTypes.includes(selectedFile.type) &&
      !selectedFile.name.match(/\.(wav|mp3|flac|m4a|ogg)$/i)
    ) {
      setError('Unsupported format. Please upload WAV, MP3, FLAC, M4A, or OGG.');
      return;
    }
    const maxMb = 25;
    if (selectedFile.size > maxMb * 1024 * 1024) {
      setError(`File exceeds maximum allowed size of ${maxMb}MB.`);
      return;
    }
    if (selectedFile.size === 0) {
      setError('File is empty.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setFile(selectedFile);
    onFileSelect(selectedFile);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (disabled) return;
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (disabled) return;
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const removeFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFile(null);
    setError(null);
    onFileSelect(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="w-full">
      {!file ? (
        <div
          className={`relative border border-dashed rounded-xl p-8 flex flex-col items-center justify-center transition-colors cursor-pointer ${
            disabled
              ? 'opacity-50 cursor-not-allowed border-neutral-200 bg-neutral-50'
              : dragActive
                ? 'border-neutral-950 bg-neutral-100'
                : 'border-neutral-300 hover:border-neutral-500 bg-neutral-50/50'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => !disabled && inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".wav,.mp3,.flac,.m4a,.ogg,audio/*"
            className="hidden"
            onChange={handleChange}
            disabled={disabled}
          />
          <UploadCloud className="w-8 h-8 text-neutral-400 mb-3" />
          <p className="text-sm font-medium text-neutral-900 mb-1">
            Drop audio file here or click to browse
          </p>
          <p className="text-xs text-neutral-500">
            WAV, MP3, FLAC, M4A, or OGG (max 25 MB)
          </p>
          {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        </div>
      ) : (
        <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 bg-white border border-neutral-200 rounded-lg flex items-center justify-center shrink-0">
            <FileAudio className="w-5 h-5 text-neutral-700" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-neutral-950 truncate">{file.name}</p>
            <p className="text-xs text-neutral-500">
              {(file.size / (1024 * 1024)).toFixed(2)} MB • {file.type || 'audio'}
            </p>
            {previewUrl && (
              <audio src={previewUrl} controls className="mt-2 h-8 w-full max-w-md" />
            )}
          </div>
          <button
            onClick={removeFile}
            disabled={disabled}
            className="p-1.5 text-neutral-400 hover:text-neutral-950 rounded-lg hover:bg-neutral-200/60 transition-colors"
            title="Remove file"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
