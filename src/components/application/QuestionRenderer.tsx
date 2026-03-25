import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FileUpload } from "./FileUpload";
import { QUESTION_TYPE_LABELS, type Answer, type Question } from "@/types";

function isValidUrl(str: string): boolean {
  try {
    const url = new URL(str.match(/^https?:\/\//) ? str : `https://${str}`);
    return !!url.hostname.includes(".");
  } catch {
    return false;
  }
}

interface QuestionRendererProps {
  question: Question;
  answer?: Answer;
  onChange: (value: string, fileUrl?: string) => void;
  onFileSelect?: (questionId: string, file: globalThis.File | null) => void;
}

export function QuestionRenderer({
  question,
  answer,
  onChange,
  onFileSelect,
}: QuestionRendererProps) {
  const value = answer?.value ?? "";

  // Text section — just display text, no input
  if (question.type === "text_section") {
    return (
      <div className="rounded-md border border-border bg-secondary/30 px-4 py-3">
        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
          {question.text}
        </p>
      </div>
    );
  }

  // Parse checkbox selections
  const selectedCheckboxes: string[] = question.type === "checkbox" && value
    ? JSON.parse(value)
    : [];

  function toggleCheckbox(opt: string) {
    const current = [...selectedCheckboxes];
    const idx = current.indexOf(opt);
    if (idx === -1) {
      current.push(opt);
    } else {
      current.splice(idx, 1);
    }
    onChange(JSON.stringify(current));
  }

  return (
    <div className="space-y-2">
      <Label>
        {question.text}
        {question.required && (
          <span className="ml-1 text-destructive">*</span>
        )}
      </Label>
      <p className="text-xs text-muted-foreground">
        {QUESTION_TYPE_LABELS[question.type]}
      </p>

      {question.type === "free_response" && (
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type your answer..."
          rows={4}
        />
      )}

      {question.type === "multiple_choice" && question.options && (
        <RadioGroup value={value} onValueChange={(v) => onChange(v)}>
          {question.options.map((opt) => (
            <div key={opt} className="flex items-center gap-2">
              <RadioGroupItem value={opt} id={`${question.id}-${opt}`} />
              <Label
                htmlFor={`${question.id}-${opt}`}
                className="font-normal text-sm"
              >
                {opt}
              </Label>
            </div>
          ))}
        </RadioGroup>
      )}

      {question.type === "checkbox" && question.options && (
        <div className="space-y-2">
          {question.options.map((opt) => {
            const checked = selectedCheckboxes.includes(opt);
            return (
              <label
                key={opt}
                className="flex cursor-pointer items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => toggleCheckbox(opt)}
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border transition ${
                    checked
                      ? "border-foreground bg-foreground text-background"
                      : "border-foreground"
                  }`}
                >
                  {checked && (
                    <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
                <span className="text-sm">{opt}</span>
              </label>
            );
          })}
        </div>
      )}

      {question.type === "scale_1_10" && (
        <div className="flex gap-1">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChange(String(n))}
              className={`flex h-10 w-10 items-center justify-center rounded-md text-sm font-medium transition ${
                value === String(n)
                  ? "bg-acm-gradient text-white"
                  : "border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      )}

      {question.type === "link" && (
        <div className="space-y-1">
          <Input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://..."
            error={!!value && !isValidUrl(value)}
          />
          {value && !isValidUrl(value) && (
            <p className="text-xs text-destructive">Enter a valid URL (e.g. https://example.com)</p>
          )}
        </div>
      )}

      {question.type === "file_upload" && (
        <FileUpload
          questionId={question.id}
          currentFileName={answer?.value}
          onFileSelect={(file) => {
            onChange(file ? file.name : "");
            onFileSelect?.(question.id, file);
          }}
        />
      )}
    </div>
  );
}
