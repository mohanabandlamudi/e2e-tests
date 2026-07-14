"use client";

import React from "react";
import { useFormContext, useFieldArray } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import { InputController, CheckboxController } from "@/components/form-controllers";
import type { MCQFormErrors } from "../QuestionForm.types";

export function MCQFields() {
  const MAX_OPTIONS = 10;
  const {
    control,
    formState: { errors },
    watch,
    setValue,
  } = useFormContext();
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "mcq.options",
  });

  const multiSelect = watch("mcq.multiSelect");
  const mcqErrors = errors.mcq as MCQFormErrors | undefined;

  // Initialize options if empty
  React.useEffect(() => {
    if (fields.length === 0) {
      replace([
        { text: "", isCorrect: false },
        { text: "", isCorrect: false },
      ]);
    }
  }, [fields.length, replace]);

  const prevMultiSelect = React.useRef<boolean | undefined>(undefined);

  // When multiSelect is disabled by the user, clear all correct answers
  React.useEffect(() => {
    // Only clear if transitioning from true to false (user toggled off).
    // This prevents wiping out options on initial load or reset.
    if (prevMultiSelect.current === true && multiSelect === false) {
      fields.forEach((_, i) => {
        setValue(`mcq.options.${i}.isCorrect`, false, { shouldValidate: false });
      });
    }
    prevMultiSelect.current = multiSelect;
  }, [multiSelect]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleCorrect = (index: number) => {
    if (multiSelect) {
      const current = watch(`mcq.options.${index}.isCorrect`);
      setValue(`mcq.options.${index}.isCorrect`, !current, { shouldValidate: true });
    } else {
      // For single select, only one can be correct
      fields.forEach((_, i) => {
        setValue(`mcq.options.${i}.isCorrect`, i === index, { shouldValidate: true });
      });
    }
  };

  return (
    <div className="space-y-4">
      <CheckboxController
        control={control}
        name="mcq.multiSelect"
        label="Allow Multiple Selection"
        description="Allow users to select multiple correct answers"
      />

      <div className="space-y-3 pt-2">
        <label className="text-[11px] font-bold text-[#656A73] uppercase tracking-wider">Options</label>
        {fields.map((field, index) => (
          <div
            key={field.id}
            className="flex items-start gap-2 group animate-in fade-in slide-in-from-left-2 duration-300"
          >
            <div className="flex-1">
              <div className="flex items-start gap-2">
                <div className="flex-1">
                  <InputController
                    control={control}
                    name={`mcq.options.${index}.text`}
                    variant="adminPrimary"
                    placeholder={`Option ${index + 1}`}
                    error={mcqErrors?.options?.[index]?.text?.message}
                    required
                  />
                </div>

                <Button
                  type="button"
                  variant={watch(`mcq.options.${index}.isCorrect`) ? "actionPublish" : "outline"}
                  size="sm"
                  className="h-11 px-4 mt-0 shrink-0 font-bold"
                  onClick={() => toggleCorrect(index)}
                >
                  Correct
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 text-red-500 hover:text-red-600 hover:bg-red-50 shrink-0 border border-[#E2E8F0] rounded-lg"
                  onClick={() => remove(index)}
                  disabled={fields.length <= 2}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ))}

        {mcqErrors?.options?.root && (
          <p className="text-xs text-red-500 font-medium">{mcqErrors.options.root.message}</p>
        )}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full h-11 border-dashed border-[#E2E8F0] text-[#656A73] hover:bg-[#F9FAFB] font-bold uppercase text-[11px] tracking-wider"
        onClick={() => append({ text: "", isCorrect: false })}
        disabled={fields.length >= MAX_OPTIONS}
      >
        <Plus className="h-4 w-4 mr-2" />
        Add New Option
      </Button>
      <p className="text-xs text-[#94A3B8]">Maximum 10 options allowed</p>
    </div>
  );
}
