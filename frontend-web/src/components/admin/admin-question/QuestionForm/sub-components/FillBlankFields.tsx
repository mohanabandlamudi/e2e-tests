"use client";

import React, { useEffect, useMemo } from "react";
import { useFormContext, useFieldArray, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Plus, X } from "lucide-react";
import { InputController } from "@/components/form-controllers";
import type { FillBlankFormErrors } from "../QuestionForm.types";

// Parse question text to extract blank names like {Blank1}, {blank2}, etc.
// Accepts both "Blank" and "blank" (case-insensitive). The canonical stored
// name uses the capitalized braced form `{Blank<n>}` to match the mobile app
// (which stores the literal matched placeholder).
const parseBlanksFromText = (text: string): string[] => {
  const blankPattern = /\{[Bb]lank\s*(\d+)\}/g;
  const matches = Array.from(text.matchAll(blankPattern));
  const uniqueNumbers = Array.from(new Set(matches.map((m) => parseInt(m[1], 10))));
  uniqueNumbers.sort((a, b) => a - b);
  return uniqueNumbers.map((n) => `{Blank${n}}`);
};

// Two stored blank names refer to the same blank if their numeric ordinal
// matches, regardless of casing or surrounding braces. Handles legacy data
// stored as `Blank1`, `{Blank1}`, `{blank1}`, `1`, etc.
const blankNumberOf = (name: string): number | null => {
  if (/^\d+$/.test(name)) return parseInt(name, 10);
  const m = name.match(/[Bb]lank\s*(\d+)/);
  return m ? parseInt(m[1], 10) : null;
};

export function FillBlankFields() {
  const {
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext();

  const questionText = useWatch({ control, name: "questionText" }) || "";

  // Parse blanks from question text
  const parsedBlanks = useMemo(() => parseBlanksFromText(questionText), [questionText]);

  const { fields, replace } = useFieldArray({
    control,
    name: "fillBlank.blanks",
  });

  // Watch blanks to get latest names and options for rendering
  const blanksValues = useWatch({
    control,
    name: "fillBlank.blanks",
  });

  const isInitialMount = React.useRef(true);

  // Auto-generate blanks when question text changes (Mobile Logic)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      // Skip auto-generation on first mount if we already have blanks from the DB.
      // This prevents accidentally wiping out the options if a false positive update is triggered.
      if (fields.length > 0) {
        return;
      }
    }

    if (parsedBlanks.length > 0) {
      const currentBlanks: { name: string; options?: { text: string; isCorrect: boolean }[] }[] =
        getValues("fillBlank.blanks") || [];
      console.log("DEBUG: parsedBlanks:", parsedBlanks, "currentBlanks:", JSON.stringify(currentBlanks));

      // Check if we need to update blanks by comparing ordinals
      const needsUpdate =
        parsedBlanks.length !== currentBlanks.length ||
        parsedBlanks.some((name) => {
          const ordinal = blankNumberOf(name);
          return ordinal === null || !currentBlanks.some((b) => blankNumberOf(b.name) === ordinal);
        }) ||
        currentBlanks.some((b) => !b.options || b.options.length < 2);
      console.log("DEBUG: needsUpdate:", needsUpdate);

      if (needsUpdate) {
        const newBlanks = parsedBlanks.map((blankName) => {
          const ordinal = blankNumberOf(blankName);
          // Try to find existing blank with same ordinal (case/brace-insensitive) to preserve options
          const existingBlank = currentBlanks.find((b) => blankNumberOf(b.name) === ordinal);
          console.log("DEBUG: blankName:", blankName, "existingBlank:", existingBlank);
          if (existingBlank) {
            // Deep clone to prevent React Hook Form from losing nested arrays during replace
            const cloned = JSON.parse(JSON.stringify(existingBlank));
            if (!cloned.options) cloned.options = [];
            while (cloned.options.length < 2) {
              cloned.options.push({ text: "", isCorrect: false });
            }
            return cloned;
          }
          // Create new blank with at least two empty options
          return {
            name: blankName,
            options: [
              { text: "", isCorrect: false },
              { text: "", isCorrect: false },
            ],
          };
        });
        replace(newBlanks);
      }
    } else {
      // Clear blanks if no placeholders found
      if (fields.length > 0) {
        replace([]);
      }
    }
  }, [parsedBlanks, replace, fields.length, getValues]);

  // Initial setup if null
  useEffect(() => {
    const currentFillBlank = getValues("fillBlank");
    if (!currentFillBlank) {
      setValue("fillBlank", { blanks: [] }, { shouldValidate: false });
    }
  }, [getValues, setValue]);

  const handleAddOption = (blankIndex: number) => {
    const currentBlanks: { options?: { text: string; isCorrect: boolean }[] }[] = getValues("fillBlank.blanks") || [];
    const currentOptions = currentBlanks[blankIndex]?.options || [];
    if (currentOptions.length >= 10) return;
    setValue(`fillBlank.blanks.${blankIndex}.options`, [...currentOptions, { text: "", isCorrect: false }], {
      shouldValidate: true,
    });
  };

  const handleRemoveOption = (blankIndex: number, optionIndex: number) => {
    const currentBlanks: { options?: { text: string; isCorrect: boolean }[] }[] = getValues("fillBlank.blanks") || [];
    const currentOptions = currentBlanks[blankIndex]?.options || [];
    if (currentOptions.length > 2) {
      const updatedOptions = [...currentOptions];
      updatedOptions.splice(optionIndex, 1);
      setValue(`fillBlank.blanks.${blankIndex}.options`, updatedOptions, { shouldValidate: true });
    }
  };

  const handleToggleCorrect = (blankIndex: number, optionIndex: number) => {
    const currentBlanks: { options?: { text: string; isCorrect: boolean }[] }[] = getValues("fillBlank.blanks") || [];
    const currentOptions = currentBlanks[blankIndex]?.options || [];
    currentOptions.forEach((_, i) => {
      setValue(`fillBlank.blanks.${blankIndex}.options.${i}.isCorrect`, i === optionIndex, { shouldValidate: true });
    });
  };

  if (fields.length === 0) {
    return (
      <div className="p-6 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] border-dashed flex flex-col items-center justify-center text-center gap-2">
        <p className="text-sm font-semibold text-[#656A73]">No blanks detected.</p>
        <p className="text-xs text-muted-foreground">
          Add placeholders like{" "}
          <code className="bg-white px-1.5 py-0.5 rounded border border-[#E2E8F0] font-mono text-primary font-bold">
            {"{Blank1}"}
          </code>
          ,{" "}
          <code className="bg-white px-1.5 py-0.5 rounded border border-[#E2E8F0] font-mono text-primary font-bold">
            {"{Blank2}"}
          </code>{" "}
          in your Question Text above to generate blanks automatically.
        </p>
      </div>
    );
  }

  const fillBlankErrors = errors.fillBlank as FillBlankFormErrors | undefined;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {fields.map((field, blankIndex) => {
          const blank = blanksValues?.[blankIndex];
          const blankName = blank?.name || "";
          const options = blank?.options || [];
          const optionsErrors = fillBlankErrors?.blanks?.[blankIndex]?.options;
          const MAX_OPTIONS_PER_BLANK = 10;

          return (
            <div
              key={field.id}
              className="p-5 bg-white rounded-xl border border-[#E2E8F0] shadow-sm space-y-4 animate-in fade-in zoom-in-95 duration-300"
            >
              <div className="flex items-center gap-2 border-b border-[#F1F5F9] pb-3 mb-2">
                <span className="text-sm font-bold text-[#0F172A] bg-[#F1F5F9] px-2 py-0.5 rounded-md">
                  {blankName}
                </span>
                <span className="text-[10px] uppercase font-bold text-red-500 tracking-wider">Required</span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-[#656A73] uppercase tracking-widest">
                    Answer Options <span className="text-red-500">*</span>{" "}
                    <span className="normal-case font-normal text-muted-foreground ml-1">(Minimum 2 options)</span>
                  </label>
                </div>

                <div className="space-y-3">
                  {options.map((option: { text: string; isCorrect: boolean }, optionIndex: number) => (
                    <div key={optionIndex} className="group animate-in fade-in slide-in-from-left-1 duration-200">
                      <div className="flex items-start gap-2">
                        <div className="flex-1">
                          <InputController
                            control={control}
                            name={`fillBlank.blanks.${blankIndex}.options.${optionIndex}.text`}
                            placeholder={`Option ${optionIndex + 1}`}
                            variant="adminPrimary"
                            error={optionsErrors?.[optionIndex]?.text?.message}
                            required
                          />
                        </div>

                        <div className="shrink-0 pt-0.5">
                          <Button
                            type="button"
                            variant={option.isCorrect ? "actionPublish" : "outline"}
                            size="sm"
                            className="h-10 px-3 font-bold text-[11px]"
                            onClick={() => handleToggleCorrect(blankIndex, optionIndex)}
                          >
                            Correct
                          </Button>
                        </div>

                        {options.length > 2 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 text-red-500 hover:text-red-600 hover:bg-red-50 border border-[#E2E8F0] shrink-0"
                            onClick={() => handleRemoveOption(blankIndex, optionIndex)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 text-[11px] font-bold text-primary hover:bg-primary/5 border border-dashed border-primary/20 w-fit px-4"
                  onClick={() => handleAddOption(blankIndex)}
                  disabled={options.length >= MAX_OPTIONS_PER_BLANK}
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Add Option
                </Button>
                <p className="text-xs text-[#94A3B8]">Maximum 10 options allowed per blank.</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
