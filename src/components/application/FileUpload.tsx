import { useState, useRef } from "react";
import { uploadToDrive } from "@/lib/drive";
import { useAuth } from "@/hooks/useAuth";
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
  applicationId: string;
  questionId: string;
  currentFileUrl?: string;
  onUpload: (url: string, fileName: string) => void;
}

export function FileUpload({
  applicationId,
  questionId,
  currentFileUrl,
  onUpload,
}: FileUploadProps) {
  const { user, getGoogleAccessToken } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: globalThis.File) {
    setError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("File type not supported. Use PDF, DOC, DOCX, PNG, or JPG.");
      return;
    }

    if (file.size > MAX_SIZE) {
      setError("File is too large. Maximum size is 10MB.");
      return;
    }

    if (!user) return;

    setUploading(true);
    try {
      const token = await getGoogleAccessToken();
      const subfolder = `${applicationId}/${user.uid}/${questionId}`;
      const { webViewLink } = await uploadToDrive(file, token, subfolder);
      setFileName(file.name);
      onUpload(webViewLink, file.name);
    } catch (err) {
      console.error("Upload error:", err);
      const msg = err instanceof Error ? err.message : "Upload failed";
      if (msg.includes("401") || msg.includes("403")) {
        setError("Drive permission expired. Try signing out and back in.");
      } else {
        setError(msg);
      }
    } finally {
      setUploading(false);
    }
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
    onUpload("", "");
    if (inputRef.current) inputRef.current.value = "";
  }

  if (fileName || currentFileUrl) {
    return (
      <div className="flex items-center gap-3 rounded-md border border-border bg-background px-4 py-3">
        <File className="h-4 w-4 text-muted-foreground" />
        <span className="flex-1 truncate text-sm">
          {fileName || "Uploaded file"}
        </span>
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
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-border px-6 py-8 text-center transition hover:border-muted-foreground",
          uploading && "pointer-events-none opacity-60",
        )}
      >
        <Upload className="mb-2 h-6 w-6 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          {uploading ? "Uploading to Google Drive..." : "Click to upload or drag and drop"}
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
