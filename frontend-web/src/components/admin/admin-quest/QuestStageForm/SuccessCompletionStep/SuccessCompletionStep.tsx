"use client";

import * as React from "react";
import { useFormContext } from "react-hook-form";
import type { CreateAdminQuestStageInput } from "@/resources/admin-quest";
import { InputController, TextareaController, BadgeSelectorController } from "@/components/form-controllers";
import { SliderController } from "@/components/form-controllers/SliderController";
import { cn } from "@/lib/utils";
import { useSuccessCompletionStep } from "./SuccessCompletionStep.hooks";

export function SuccessCompletionStep() {
  const { formState } = useFormContext<CreateAdminQuestStageInput>();
  const { control, totalPoints, passingPoints, passingPercentage, sliderMax, isPassingPointsExceeded } =
    useSuccessCompletionStep();

  return (
    <div className="space-y-6">
      {/* Passing Points with Slider */}
      <div className="space-y-3">
        <p className="text-sm font-bold text-[#393737]">Total Available: {totalPoints} points</p>
        <SliderController
          control={control}
          name="successCompletion.passingPoints"
          label="Passing Points"
          variant="adminPrimary"
          min={0}
          max={sliderMax}
          step={1}
        />
        {totalPoints > 0 && (
          <div className="space-y-1">
            <p className={cn("text-xs font-semibold", isPassingPointsExceeded ? "text-destructive" : "text-[#656A73]")}>
              Required to Pass: {passingPoints ?? 0} points ({passingPercentage}%)
            </p>
            {isPassingPointsExceeded && <p className="text-xs text-destructive">Reconfigure passing points</p>}
          </div>
        )}
      </div>

      <TextareaController
        variant="adminPrimary"
        control={control}
        name="successCompletion.mascotMessage"
        label="Mascot Message"
        placeholder="Enter mascot message"
        required
        rows={3}
        error={formState.errors.successCompletion?.mascotMessage?.message as string}
      />

      <BadgeSelectorController
        control={control}
        name="successCompletion.stageBadgeId"
        label="Stage Badge"
        placeholder="Select stage badge (optional)"
        filters={{ status: "Published" }}
      />

      <TextareaController
        variant="adminPrimary"
        control={control}
        name="successCompletion.reflectionPrompt"
        label="Reflection Prompt"
        placeholder="Enter reflection prompt"
        required
        rows={3}
        error={formState.errors.successCompletion?.reflectionPrompt?.message as string}
      />

      <InputController
        variant="adminPrimary"
        control={control}
        name="successCompletion.nextButtonText"
        label="Next Button Text"
        placeholder="Enter next button text"
        required
        error={formState.errors.successCompletion?.nextButtonText?.message as string}
      />
    </div>
  );
}
