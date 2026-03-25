import { useState, useRef } from "react";
import { Upload, File, X } from "lucide-react";
import { cn } from "@/lib/cn";

const ACCEPTED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

interface FileUploadProps {
  questionId: string;
  currentFileName?: string;
  onFileSelect: (file: globalThis.File | null) => void;
}

export function FileUpload({
  questionId,
  currentFileName,
  onFileSelect,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(currentFileName || null);
  const [error, setError] = useState<string | null>(null);

  function handleFile(file: globalThis.File) {
    setError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("File type not supported. Use PDF, DOC, DOCX, PNG, or JPG.");
      return;
    }

    if (file.size > MAX_SIZE) {
      setError("File is too large. Maximum size is 10MB.");
      return;
    }

    setFileName(file.name);
    onFileSelect(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  function handleRemove() {
    setFileName(null);
    onFileSelect(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  if (fileName) {
    return (
      <div className="flex items-center gap-3 rounded-md border border-border bg-background px-4 py-3">
        <File className="h-4 w-4 text-muted-foreground" />
        <span className="flex-1 truncate text-sm">{fileName}</span>
        <button
          type="button"
          onClick={handleRemove}
          className="text-muted-foreground transition hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => inputRef.current?.click()}
        className="flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-border px-6 py-8 text-center transition hover:border-muted-foreground"
      >
        <Upload className="mb-2 h-6 w-6 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Click to upload or drag and drop
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          PDF, DOC, DOCX, PNG, JPG (max 10MB)
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
        onChange={handleChange}
        className="hidden"
      />
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}
