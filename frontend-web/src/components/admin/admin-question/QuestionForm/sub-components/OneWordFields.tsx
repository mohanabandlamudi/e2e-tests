"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { InputController, CheckboxController } from "@/components/form-controllers";
import { Button } from "@/components/ui/button";
import type { OneWordFormErrors } from "../QuestionForm.types";

export function OneWordFields() {
  const {
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "oneWord.additionalAcceptedAnswers",
  });
  const oneWordErrors = errors.oneWord as OneWordFormErrors | undefined;

  React.useEffect(() => {
    const oneWord = getValues("oneWord");
    if (!oneWord) {
      setValue(
        "oneWord",
        {
          answer: "",
          additionalAcceptedAnswers: [],
          caseSensitive: false,
          allowTrim: true,
        },
        { shouldValidate: false }
      );
      return;
    }

    if (!Array.isArray(oneWord.additionalAcceptedAnswers)) {
      setValue("oneWord.additionalAcceptedAnswers", [], { shouldValidate: false });
    }
  }, [getValues, setValue]);

  return (
    <div className="space-y-6">
      <InputController
        control={control}
        name="oneWord.answer"
        label="Answer"
        placeholder="Enter the correct answer"
        variant="adminPrimary"
        error={oneWordErrors?.answer?.message}
        required
      />

      <div className="space-y-3">
        {fields.map((field, index) => (
          <div key={field.id} className="flex items-start gap-2">
            <div className="flex-1">
              <InputController
                control={control}
                name={`oneWord.additionalAcceptedAnswers.${index}`}
                label={`Additional answer ${index + 1}`}
                placeholder="Enter another accepted answer"
                variant="adminPrimary"
                error={oneWordErrors?.additionalAcceptedAnswers?.[index]?.message}
                required
              />
            </div>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-10 p-0 mt-6"
              onClick={() => remove(index)}
              aria-label={`Remove additional answer ${index + 1}`}
            >
              <Trash2 className="h-4 w-4 text-red-500" />
            </Button>
          </div>
        ))}

        <Button
          type="button"
          variant="outline"
          className="h-9 rounded-lg border-transparent bg-[#AEDDFF] px-4 text-sm font-semibold text-[#2F4A5B] shadow-none hover:bg-[#9CD5FF] hover:text-[#2F4A5B]"
          onClick={() => append("")}
          disabled={fields.length >= 10}
        >
          <Plus className="mr-2 h-4 w-4 text-[#1E2F3A]" />
          Add another answer
        </Button>
        <p className="text-xs text-[#94A3B8]">Maximum 10 additional answers allowed</p>

        {oneWordErrors?.additionalAcceptedAnswers?.root?.message && (
          <p className="text-xs text-red-500">{oneWordErrors.additionalAcceptedAnswers.root.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <CheckboxController
          control={control}
          name="oneWord.caseSensitive"
          label="Case Sensitive"
          description='Require exact case matching (e.g., "Jesus" vs "jesus")'
        />

        <CheckboxController
          control={control}
          name="oneWord.allowTrim"
          label="Allow Trim"
          description="Automatically remove leading and trailing whitespace from user input"
        />
      </div>
    </div>
  );
}
