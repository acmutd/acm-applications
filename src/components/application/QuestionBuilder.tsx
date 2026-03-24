import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  QUESTION_TYPE_LABELS,
  type Question,
  type QuestionType,
} from "@/types";
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Type,
  ListChecks,
  CheckSquare,
  SlidersHorizontal,
  Link2,
  Upload,
  AlignLeft,
} from "lucide-react";

const typeIcons: Record<QuestionType, React.ReactNode> = {
  free_response: <Type className="h-4 w-4" />,
  multiple_choice: <ListChecks className="h-4 w-4" />,
  checkbox: <CheckSquare className="h-4 w-4" />,
  scale_1_10: <SlidersHorizontal className="h-4 w-4" />,
  link: <Link2 className="h-4 w-4" />,
  file_upload: <Upload className="h-4 w-4" />,
  text_section: <AlignLeft className="h-4 w-4" />,
};

interface QuestionBuilderProps {
  questions: Question[];
  onChange: (questions: Question[]) => void;
}

export function QuestionBuilder({ questions, onChange }: QuestionBuilderProps) {
  const [addingType, setAddingType] = useState(false);

  function addQuestion(type: QuestionType) {
    const needsOptions = type === "multiple_choice" || type === "checkbox";
    const newQuestion: Question = {
      id: crypto.randomUUID(),
      type,
      text: "",
      required: type !== "text_section",
      options: needsOptions ? ["Option 1", "Option 2"] : undefined,
      order: questions.length,
    };
    onChange([...questions, newQuestion]);
    setAddingType(false);
  }

  function updateQuestion(id: string, partial: Partial<Question>) {
    onChange(
      questions.map((q) => (q.id === id ? { ...q, ...partial } : q)),
    );
  }

  function removeQuestion(id: string) {
    onChange(
      questions
        .filter((q) => q.id !== id)
        .map((q, i) => ({ ...q, order: i })),
    );
  }

  function moveQuestion(id: string, direction: "up" | "down") {
    const idx = questions.findIndex((q) => q.id === id);
    if (
      (direction === "up" && idx === 0) ||
      (direction === "down" && idx === questions.length - 1)
    )
      return;

    const newQuestions = [...questions];
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    [newQuestions[idx], newQuestions[swapIdx]] = [
      newQuestions[swapIdx],
      newQuestions[idx],
    ];
    onChange(newQuestions.map((q, i) => ({ ...q, order: i })));
  }

  function addOption(questionId: string) {
    const question = questions.find((q) => q.id === questionId);
    if (!question?.options) return;
    updateQuestion(questionId, {
      options: [...question.options, `Option ${question.options.length + 1}`],
    });
  }

  function updateOption(questionId: string, optionIndex: number, value: string) {
    const question = questions.find((q) => q.id === questionId);
    if (!question?.options) return;
    const newOptions = [...question.options];
    newOptions[optionIndex] = value;
    updateQuestion(questionId, { options: newOptions });
  }

  function removeOption(questionId: string, optionIndex: number) {
    const question = questions.find((q) => q.id === questionId);
    if (!question?.options || question.options.length <= 2) return;
    updateQuestion(questionId, {
      options: question.options.filter((_, i) => i !== optionIndex),
    });
  }

  return (
    <div className="space-y-4">
      {questions.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">
          No questions yet. Add your first one below.
        </p>
      )}

      {questions.map((question) => (
        <div
          key={question.id}
          className="rounded-lg border border-border p-4 space-y-3"
        >
          {/* Header row */}
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">
              {typeIcons[question.type]}
            </span>
            <span className="flex-1 text-xs text-muted-foreground">
              {QUESTION_TYPE_LABELS[question.type]}
            </span>
            <button
              type="button"
              onClick={() => moveQuestion(question.id, "up")}
              className="text-muted-foreground transition hover:text-foreground"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => moveQuestion(question.id, "down")}
              className="text-muted-foreground transition hover:text-foreground"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => removeQuestion(question.id)}
              className="text-muted-foreground transition hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          {/* Question text */}
          <Input
            value={question.text}
            onChange={(e) =>
              updateQuestion(question.id, { text: e.target.value })
            }
            placeholder={question.type === "text_section" ? "Enter section text to display..." : "Enter your question..."}
          />

          {/* Type selector */}
          <Select
            value={question.type}
            onValueChange={(v) => {
              const needsOptions = v === "multiple_choice" || v === "checkbox";
              updateQuestion(question.id, {
                type: v as QuestionType,
                options: needsOptions
                  ? question.options || ["Option 1", "Option 2"]
                  : undefined,
                required: v === "text_section" ? false : question.required,
              });
            }}
          >
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(QUESTION_TYPE_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Multiple choice / checkbox options */}
          {(question.type === "multiple_choice" || question.type === "checkbox") && question.options && (
            <div className="space-y-2 pl-4">
              <Label className="text-xs">Options</Label>
              {question.options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={opt}
                    onChange={(e) =>
                      updateOption(question.id, i, e.target.value)
                    }
                    className="h-9 text-sm"
                  />
                  {question.options!.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(question.id, i)}
                      className="text-muted-foreground transition hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => addOption(question.id)}
              >
                <Plus className="mr-1 h-3 w-3" />
                Add Option
              </Button>
            </div>
          )}

          {/* File upload note */}
          {question.type === "file_upload" && (
            <p className="text-xs text-muted-foreground">
              Accepts PDF, DOC, DOCX, PNG, JPG. Max 10MB.
            </p>
          )}

          {/* Text section note */}
          {question.type === "text_section" && (
            <p className="text-xs text-muted-foreground">
              This text will be shown to the applicant. They won't need to respond.
            </p>
          )}

          {/* Required toggle — hide for text sections */}
          {question.type !== "text_section" && (
            <div className="flex items-center gap-2">
              <Switch
                checked={question.required}
                onCheckedChange={(checked) =>
                  updateQuestion(question.id, { required: checked })
                }
                id={`required-${question.id}`}
              />
              <Label htmlFor={`required-${question.id}`} className="text-xs">
                Required
              </Label>
            </div>
          )}
        </div>
      ))}

      {/* Add question */}
      {addingType ? (
        <div className="rounded-lg border border-dashed border-border p-4">
          <p className="mb-3 text-sm font-medium">Choose question type</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Object.entries(QUESTION_TYPE_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => addQuestion(key as QuestionType)}
                className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm transition hover:bg-secondary"
              >
                {typeIcons[key as QuestionType]}
                {label}
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={() => setAddingType(false)}
          >
            Cancel
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="secondary"
          onClick={() => setAddingType(true)}
          className="w-full"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Question
        </Button>
      )}
    </div>
  );
}
