"use client";

import { FormProvider, useWatch, type Control, type Path } from "react-hook-form";
import { Trash2, FileText, Plus, Shuffle, Timer, User, Users, Medal, AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  InputController,
  TagSelectorController,
  SelectController,
  TextareaController,
  SwitchController,
  SliderController,
  BadgeSelectorController,
} from "@/components/form-controllers";
import { AdminQuestionSelector } from "@/components/admin/admin-shared/AdminQuestionSelector";
import {
  QUIZ_DIFFICULTY_OPTIONS,
  QUIZ_DIFFICULTY_LABELS,
  QUESTION_DIFFICULTY_POINTS_RANGE,
} from "@/resources/admin-quiz/admin-quiz.constants";
import { QUESTION_TYPE_LABELS } from "@/resources/admin-question/admin-question.constants";
import { formatQuestionText } from "@/resources/admin-question/admin-question.utils";
import { useQuizForm } from "./QuizForm.hooks";
import type { QuizFormProps, RadioOptionProps, GameModeCardProps } from "./QuizForm.types";
import type {
  QuizRandomization,
  TimeLimitType,
  QuestionDifficulty,
  CreateAdminQuizInput,
  RandomSubsetConfig,
} from "@/resources/admin-quiz/admin-quiz.types";

const RadioOption = ({ id, value, label, description, selected }: Omit<RadioOptionProps, "onSelect">) => (
  <Label
    htmlFor={id}
    className={cn(
      "flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer",
      selected
        ? "bg-primary/5 border-primary ring-1 ring-primary/20"
        : "bg-white border-[#E2E8F0] hover:border-[#CBD5E1]"
    )}
  >
    <RadioGroupItem value={value} id={id} className="mt-1" />
    <div className="flex flex-col gap-0.5">
      <span className={cn("text-xs font-bold", selected ? "text-primary" : "text-black")}>{label}</span>
      {description && <span className="text-[10px] font-medium text-[#656A73]">{description}</span>}
    </div>
  </Label>
);

const GameModeCard = ({
  id,
  label,
  description,
  icon,
  bgColor,
  borderColor,
  onToggle,
  control,
  name,
}: GameModeCardProps) => (
  <div
    id={id}
    className={cn("flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer", bgColor, borderColor)}
    onClick={onToggle}
  >
    <div className="flex items-center justify-center w-9 h-9 bg-white rounded-lg shrink-0 shadow-sm">{icon}</div>
    <div className="flex-1 flex flex-col gap-0.5">
      <span className="text-xs font-bold text-black">{label}</span>
      <span className="text-[10px] font-medium text-[#656A73]">{description}</span>
    </div>
    <div onClick={(e) => e.stopPropagation()}>
      <SwitchController control={control} name={name} size="sm" />
    </div>
  </div>
);

const RandomSubsetConfigFields = ({
  control,
  name,
  questions,
}: {
  control: Control<CreateAdminQuizInput>;
  name: Path<CreateAdminQuizInput>;
  questions: readonly { difficulty: QuestionDifficulty }[];
}) => {
  const easyPool = questions.filter((q) => q.difficulty === "EASY").length;
  const mediumPool = questions.filter((q) => q.difficulty === "MEDIUM").length;
  const hardPool = questions.filter((q) => q.difficulty === "HARD").length;

  // Use watch to get the current values from the form for point displays
  const config = (useWatch({ control, name }) || {}) as Partial<RandomSubsetConfig>;

  const totalPicked =
    (config.easyQuestionCount || 0) + (config.mediumQuestionCount || 0) + (config.hardQuestionCount || 0);

  return (
    <div className="mt-3 space-y-5 bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8F0]">
      {/* Picked Summary Banner */}
      <div className="space-y-3 p-3 bg-[#EBF5FF]/50 rounded-lg border border-[#3B82F6]/20">
        <div className="flex gap-2">
          <Info className="h-3.5 w-3.5 text-[#3B82F6] mt-0.5" />
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-[#1E40AF] uppercase tracking-wider">
              {`Imported ${questions.length} questions from question bank:`}
            </p>
            <p className="text-[11px] text-[#1E3A8A]">{`${easyPool} Easy, ${mediumPool} Medium, ${hardPool} Hard.`}</p>
          </div>
        </div>

        {totalPicked > 0 ? (
          <div className="pt-2 border-t border-[#3B82F6]/10 flex gap-2">
            <div className="h-3.5 w-3.5" /> {/* Spacer */}
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-[#1E40AF]">
                Each user will receive {totalPicked} question{totalPicked !== 1 ? "s" : ""}:
              </p>
              <p className="text-[11px] text-[#1E3A8A]">
                {`${config.easyQuestionCount || 0} Easy, ${config.mediumQuestionCount || 0} Medium, ${
                  config.hardQuestionCount || 0
                } Hard.`}
              </p>
            </div>
          </div>
        ) : (
          <div className="pt-2 border-t border-red-100 flex gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-red-500 mt-0.5" />
            <p className="text-[11px] font-semibold text-red-700">
              Please select at least 1 question for the Random Subset.
            </p>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {/* Easy Questions Row */}
        {easyPool > 0 && (
          <div className="flex flex-col md:flex-row gap-4 items-end pb-4 border-b border-[#E2E8F0]/50 last:border-0 last:pb-0">
            <div className="flex-1 w-full">
              <SliderController
                control={control}
                name={`${name}.easyQuestionCount` as unknown as Path<CreateAdminQuizInput>}
                label={`Easy (${config.easyQuestionCount || 0}/${easyPool})`}
                min={0}
                max={easyPool}
                step={1}
              />
            </div>
            <div className="w-full md:w-32">
              <InputController
                control={control}
                name={`${name}.easyQuestionPoints` as unknown as Path<CreateAdminQuizInput>}
                label="Points"
                placeholder="5"
                type="number"
              />
            </div>
          </div>
        )}

        {/* Medium Questions Row */}
        {mediumPool > 0 && (
          <div className="flex flex-col md:flex-row gap-4 items-end pb-4 border-b border-[#E2E8F0]/50 last:border-0 last:pb-0">
            <div className="flex-1 w-full">
              <SliderController
                control={control}
                name={`${name}.mediumQuestionCount` as unknown as Path<CreateAdminQuizInput>}
                label={`Medium (${config.mediumQuestionCount || 0}/${mediumPool})`}
                min={0}
                max={mediumPool}
                step={1}
              />
            </div>
            <div className="w-full md:w-32">
              <InputController
                control={control}
                name={`${name}.mediumQuestionPoints` as unknown as Path<CreateAdminQuizInput>}
                label="Points"
                placeholder="10"
                type="number"
              />
            </div>
          </div>
        )}

        {/* Hard Questions Row */}
        {hardPool > 0 && (
          <div className="flex flex-col md:flex-row gap-4 items-end pb-4 border-b border-[#E2E8F0]/50 last:border-0 last:pb-0">
            <div className="flex-1 w-full">
              <SliderController
                control={control}
                name={`${name}.hardQuestionCount` as unknown as Path<CreateAdminQuizInput>}
                label={`Hard (${config.hardQuestionCount || 0}/${hardPool})`}
                min={0}
                max={hardPool}
                step={1}
              />
            </div>
            <div className="w-full md:w-32">
              <InputController
                control={control}
                name={`${name}.hardQuestionPoints` as unknown as Path<CreateAdminQuizInput>}
                label="Points"
                placeholder="15"
                type="number"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export function QuizForm(props: QuizFormProps) {
  const {
    form,
    onSubmit,
    isMutationLoading,
    isEditMode,
    isSwordDrillEnabled,
    timeLimitType,
    randomization,
    fields,
    remove,
    isOpen,
    handleOpenChange,
    handleAddQuestions,
    allowMultiplayer,
    allowQuick,
    swordDrillTimeLimitType,
    swordDrillRandomization,
    allQuestionsMap,
    watchedQuestions,
  } = useQuizForm(props);

  return (
    <Sheet open={isOpen} onOpenChange={handleOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto p-0 flex flex-col">
        <FormProvider {...form}>
          <form onSubmit={onSubmit} className="flex flex-col h-full font-plus-jakarta-sans text-black">
            <div className="px-6 pt-6 pb-4 border-b border-[#F1F5F9]">
              <SheetHeader className="px-0 space-y-1 text-left">
                <SheetTitle className="text-xl font-bold text-black">
                  {isEditMode ? "Edit Quiz" : "Create New Quiz"}
                </SheetTitle>
                <SheetDescription className="text-sm font-semibold text-[#656A73]">
                  {isEditMode ? "Update the quiz details." : "Fill in the details to create a new quiz."}
                </SheetDescription>
              </SheetHeader>
            </div>

            <ScrollArea className="flex-1">
              <div className="p-6 space-y-8">
                {/* Basic Fields */}
                <div className="space-y-5">
                  <InputController
                    variant="adminPrimary"
                    control={form.control}
                    name="title"
                    label="Title"
                    placeholder="Enter quiz title"
                    required
                  />

                  <TextareaController
                    variant="adminPrimary"
                    control={form.control}
                    name="description"
                    label="Description"
                    placeholder="Enter quiz description"
                    required
                    rows={3}
                  />

                  <div className="grid grid-cols-1 gap-4">
                    <SelectController
                      variant="adminPrimary"
                      control={form.control}
                      name="difficulty"
                      label="Difficulty"
                      placeholder="Select difficulty"
                      options={QUIZ_DIFFICULTY_OPTIONS.map((opt) => ({
                        label: QUIZ_DIFFICULTY_LABELS[opt],
                        value: opt,
                      }))}
                      required
                    />

                    <TagSelectorController control={form.control} name="tags" label="Tags" placeholder="Select tags" />
                  </div>

                  <BadgeSelectorController
                    control={form.control}
                    name="completionBadgeId"
                    label="Completion Badge"
                    placeholder="Select completion badge (optional)"
                    filters={{ status: "Published" }}
                  />

                  <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-black uppercase tracking-wider">Guest Users</span>
                        <span className="text-[10px] font-medium text-[#656A73]">
                          Show this quiz on the guest login screen
                        </span>
                      </div>
                      <SwitchController control={form.control} name="enableForSample" size="sm" />
                    </div>
                  </div>
                </div>

                {/* Question Selection Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-[#656A73] opacity-80" />
                      <h3 className="text-sm font-bold text-black uppercase tracking-wider">Questions</h3>
                    </div>
                    <span className="text-[10px] font-bold text-[#656A73] uppercase tracking-wider">
                      {fields.length} {fields.length === 1 ? "Question" : "Questions"}
                    </span>
                  </div>

                  {fields.length > 0 && (
                    <div className="space-y-3">
                      {fields.map((field, index) => {
                        const question = allQuestionsMap.get((field as { questionId: string }).questionId);
                        return (
                          <div
                            key={field.id}
                            className="flex flex-col gap-4 p-4 bg-white rounded-xl border border-[#E2E8F0] shadow-sm relative group hover:border-primary/20 transition-colors"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-[9px] font-bold text-primary uppercase bg-primary/5 px-2 py-0.5 rounded-full">
                                  Question {index + 1}
                                </span>
                                {question && (
                                  <Badge variant={`type${question.type}`} size="xs" className="text-[9px] px-1 h-4">
                                    {QUESTION_TYPE_LABELS[question.type]}
                                  </Badge>
                                )}
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                className="text-red-500 hover:text-red-600 hover:bg-red-50 h-7 w-7 p-0"
                                onClick={() => {
                                  remove(index);
                                  form.trigger("questions");
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>

                            {question && (
                              <p className="text-xs font-semibold text-black line-clamp-2">
                                {formatQuestionText(question.questionText, question.type)}
                              </p>
                            )}

                            <div className="grid grid-cols-1 gap-4">
                              <div className="w-full space-y-2.5">
                                <Label className="text-[10px] font-bold text-[#656A73] uppercase">Difficulty</Label>
                                <div className="flex gap-2">
                                  {["EASY", "MEDIUM", "HARD"].map((diff) => {
                                    const isSelected = form.watch(`questions.${index}.difficulty`) === diff;
                                    const variant = (
                                      isSelected
                                        ? `difficulty${diff === "EASY" ? "Easy" : diff === "MEDIUM" ? "Medium" : "Hard"}Active`
                                        : `difficulty${diff === "EASY" ? "Easy" : diff === "MEDIUM" ? "Medium" : "Hard"}`
                                    ) as
                                      | "difficultyEasy"
                                      | "difficultyMedium"
                                      | "difficultyHard"
                                      | "difficultyEasyActive"
                                      | "difficultyMediumActive"
                                      | "difficultyHardActive";

                                    return (
                                      <Button
                                        key={diff}
                                        type="button"
                                        size="xs"
                                        variant={variant}
                                        className="flex-1 h-8 text-[10px] font-bold transition-all"
                                        onClick={() => {
                                          const difficulty = diff as QuestionDifficulty;
                                          form.setValue(`questions.${index}.difficulty`, difficulty, {
                                            shouldValidate: true,
                                            shouldDirty: true,
                                          });

                                          // Adjust points to fit within new difficulty range
                                          const currentPoints = form.getValues(`questions.${index}.points`) || 5;
                                          const range = QUESTION_DIFFICULTY_POINTS_RANGE[difficulty];
                                          let newPoints = currentPoints;

                                          if (newPoints > range.max) newPoints = range.max;
                                          if (newPoints < range.min) newPoints = range.min;

                                          form.setValue(`questions.${index}.points`, newPoints, {
                                            shouldValidate: true,
                                            shouldDirty: true,
                                          });
                                        }}
                                      >
                                        {diff}
                                      </Button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="w-full space-y-2.5">
                                <SliderController
                                  control={form.control}
                                  name={`questions.${index}.points`}
                                  label={`Points: ${form.watch(`questions.${index}.points`) ?? 5}`}
                                  min={
                                    QUESTION_DIFFICULTY_POINTS_RANGE[
                                      form.watch(`questions.${index}.difficulty`) as QuestionDifficulty
                                    ]?.min ?? 5
                                  }
                                  max={
                                    QUESTION_DIFFICULTY_POINTS_RANGE[
                                      form.watch(`questions.${index}.difficulty`) as QuestionDifficulty
                                    ]?.max ?? 10
                                  }
                                  step={1}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <AdminQuestionSelector
                    value={(fields as unknown as { questionId: string }[]).map((f) => f.questionId)}
                    onChange={handleAddQuestions}
                    label=""
                    placeholder="Add Question"
                    filters={{
                      status: "Published",
                    }}
                    trigger={
                      <Button
                        variant="outline"
                        className="w-full border-dashed border-2 h-14 bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#656A73] font-bold"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Add Question
                      </Button>
                    }
                  />
                </div>

                {/* Randomization Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Shuffle className="h-5 w-5 text-[#656A73] opacity-80" />
                    <h3 className="text-sm font-bold text-black uppercase tracking-wider">Randomization</h3>
                  </div>
                  <RadioGroup
                    value={randomization}
                    onValueChange={(val) =>
                      form.setValue("randomization", val as QuizRandomization, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }
                    className="grid grid-cols-1 gap-3"
                  >
                    <RadioOption
                      id="quiz-rand-none"
                      value="None"
                      label="None"
                      description="Questions appear in the order you arrange them"
                      selected={randomization === "None"}
                    />
                    <RadioOption
                      id="quiz-rand-shuffle"
                      value="ShuffleAll"
                      label="Shuffle All"
                      description="Use all questions, but randomize their order each time"
                      selected={randomization === "ShuffleAll"}
                    />
                    <RadioOption
                      id="quiz-rand-subset"
                      value="RandomSubset"
                      label="Random Subset"
                      description="Select random subset from pool each time"
                      selected={randomization === "RandomSubset"}
                    />
                  </RadioGroup>
                  {randomization === "RandomSubset" && (
                    <RandomSubsetConfigFields
                      control={form.control as unknown as Control<CreateAdminQuizInput>}
                      name="randomSubsetConfig"
                      questions={watchedQuestions as unknown as readonly { difficulty: QuestionDifficulty }[]}
                    />
                  )}
                </div>

                {/* Timing Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Timer className="h-5 w-5 text-[#656A73] opacity-80" />
                    <h3 className="text-sm font-bold text-black uppercase tracking-wider">Timing</h3>
                  </div>
                  <RadioGroup
                    value={timeLimitType ?? "None"}
                    onValueChange={(val) => {
                      form.setValue("timeLimitType", val as TimeLimitType, { shouldValidate: true, shouldDirty: true });
                      if (val === "None")
                        form.setValue("timeLimitValue", undefined, { shouldValidate: true, shouldDirty: true });
                    }}
                    className="grid grid-cols-1 gap-3"
                  >
                    <RadioOption
                      id="quiz-time-none"
                      value="None"
                      label="Untimed"
                      description="User can take as long as they need (default)"
                      selected={timeLimitType === "None"}
                    />
                    <RadioOption
                      id="quiz-time-total"
                      value="TotalQuizTime"
                      label="Total Time Limit"
                      description="Set time limit for entire quiz"
                      selected={timeLimitType === "TotalQuizTime"}
                    />
                    <RadioOption
                      id="quiz-time-per-q"
                      value="PerQuestion"
                      label="Per-Question Time Limit"
                      description="Set time limit for each question"
                      selected={timeLimitType === "PerQuestion"}
                    />
                  </RadioGroup>
                  {timeLimitType !== "None" && (
                    <div className="space-y-2 mt-2 bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8F0]">
                      <InputController
                        variant="adminPrimary"
                        type="number"
                        control={form.control}
                        name="timeLimitValue"
                        label={timeLimitType === "PerQuestion" ? "Seconds Per Question" : "Time Limit Value (seconds)"}
                        placeholder={
                          timeLimitType === "PerQuestion" ? "Enter seconds per question" : "Enter time limit value"
                        }
                        required
                      />
                      {timeLimitType === "PerQuestion" && (
                        <p className="text-[10px] font-medium text-[#656A73] italic">
                          Recommended: 10-15s for quick questions, 25-30s for complex matching
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Enable for Sword Drill Section */}
                <div className="p-4 bg-[#EFF6FF] rounded-xl border border-[#BFDBFE]">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 flex flex-col gap-0.5">
                      <span className="text-sm font-bold text-black uppercase tracking-wider">
                        Enable for Sword Drill
                      </span>
                      <span className="text-[11px] font-medium text-[#656A73]">
                        Make this quiz available in Sword Drill mode
                      </span>
                    </div>
                    <SwitchController control={form.control} name="isSwordDrillEnabled" />
                  </div>
                </div>

                {isSwordDrillEnabled && (
                  <div
                    key="sword-drill-config"
                    className="space-y-8 p-6 rounded-xl border border-[#E4E4E4] bg-white shadow-sm"
                  >
                    {/* Time Settings Sub-section */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <Timer className="h-5 w-5 text-[#656A73] opacity-80" />
                        <h3 className="text-sm font-bold text-black uppercase tracking-wider">Time Settings</h3>
                      </div>
                      <div className="grid grid-cols-1 gap-5">
                        <SelectController
                          variant="adminPrimary"
                          control={form.control}
                          name="swordDrillConfig.timeLimitType"
                          label="Time Limit Type"
                          options={[
                            { value: "TotalQuizTime", label: "Total Quiz Time" },
                            { value: "PerQuestion", label: "Per Question" },
                          ]}
                          required
                        />
                        <InputController
                          variant="adminPrimary"
                          type="number"
                          control={form.control}
                          name="swordDrillConfig.timeLimitValue"
                          label={
                            swordDrillTimeLimitType === "PerQuestion"
                              ? "Seconds Per Question"
                              : "Time Limit Value (seconds)"
                          }
                          required
                        />
                      </div>
                    </div>

                    {/* Game Modes Sub-section */}
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Users className="h-5 w-5 text-black" />
                          <h3 className="text-sm font-bold text-black uppercase tracking-wider">Game Modes</h3>
                        </div>
                        <p className="text-[10px] font-medium text-[#656A73] pl-7">
                          Select which modes this quiz can be played in
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-3">
                        <GameModeCard
                          id="solo"
                          label="Solo Mode"
                          description="Individual practice and personal growth"
                          icon={<User className="h-5 w-5 text-[#3862EA]" />}
                          bgColor="bg-[#EFF6FF]"
                          borderColor="border-[#BFDBFE]"
                          control={form.control}
                          name="swordDrillConfig.allowSolo"
                          onToggle={() =>
                            form.setValue("swordDrillConfig.allowSolo", !form.getValues("swordDrillConfig.allowSolo"), {
                              shouldValidate: true,
                              shouldDirty: true,
                            })
                          }
                        />

                        <GameModeCard
                          id="quick"
                          label="Quick Mode"
                          description="Fast-paced head-to-head challenges"
                          icon={<Users className="h-5 w-5 text-[#FF6B35]" />}
                          bgColor="bg-[#FFF4ED]"
                          borderColor="border-[#FDBA74]"
                          control={form.control}
                          name="swordDrillConfig.allowQuick"
                          onToggle={() =>
                            form.setValue(
                              "swordDrillConfig.allowQuick",
                              !form.getValues("swordDrillConfig.allowQuick"),
                              { shouldValidate: true, shouldDirty: true }
                            )
                          }
                        />

                        <GameModeCard
                          id="multiplayer"
                          label="Multiplayer Mode"
                          description="Competitive play with rankings and bonuses"
                          icon={<Users className="h-5 w-5 text-[#8200DA]" />}
                          bgColor="bg-[#F3E8FF]"
                          borderColor="border-[#D8B4FE]"
                          control={form.control}
                          name="swordDrillConfig.allowMultiplayer"
                          onToggle={() =>
                            form.setValue(
                              "swordDrillConfig.allowMultiplayer",
                              !form.getValues("swordDrillConfig.allowMultiplayer"),
                              { shouldValidate: true, shouldDirty: true }
                            )
                          }
                        />
                      </div>
                    </div>

                    {/* Multiplayer Bonus Points Sub-section */}
                    {allowMultiplayer && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <Medal className="h-5 w-5 text-[#D97706]" />
                          <h3 className="text-sm font-bold text-black uppercase tracking-wider">
                            Multiplayer Bonus Points
                          </h3>
                        </div>
                        <div className="grid grid-cols-2 gap-3 pl-7">
                          <InputController
                            variant="adminPrimary"
                            type="number"
                            control={form.control}
                            name="swordDrillConfig.firstRankPoints"
                            label="1st Place"
                            placeholder="50"
                          />
                          <InputController
                            variant="adminPrimary"
                            type="number"
                            control={form.control}
                            name="swordDrillConfig.secondRankPoints"
                            label="2nd Place"
                            placeholder="30"
                          />
                          <InputController
                            variant="adminPrimary"
                            type="number"
                            control={form.control}
                            name="swordDrillConfig.thirdRankPoints"
                            label="3rd Place"
                            placeholder="10"
                          />
                          <InputController
                            variant="adminPrimary"
                            type="number"
                            control={form.control}
                            name="swordDrillConfig.otherRankPoints"
                            label="Other Players"
                            placeholder="2"
                          />
                        </div>
                      </div>
                    )}

                    {/* Quick Mode Points Sub-section */}
                    {allowQuick && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <Medal className="h-5 w-5 text-[#D97706]" />
                          <h3 className="text-sm font-bold text-black uppercase tracking-wider">Quick Mode Points</h3>
                        </div>
                        <div className="grid grid-cols-2 gap-3 pl-7">
                          <InputController
                            variant="adminPrimary"
                            type="number"
                            control={form.control}
                            name="swordDrillConfig.pointsForWinner"
                            label="Winner"
                            placeholder="20"
                          />
                          <InputController
                            variant="adminPrimary"
                            type="number"
                            control={form.control}
                            name="swordDrillConfig.pointsForLoser"
                            label="Loser"
                            placeholder="5"
                          />
                        </div>
                      </div>
                    )}

                    {/* Randomization Sub-section */}
                    <div className="space-y-4 pt-4 border-t border-[#F1F5F9]">
                      <div className="flex items-center gap-2">
                        <Shuffle className="h-5 w-5 text-[#656A73] opacity-80" />
                        <h3 className="text-sm font-bold text-black uppercase tracking-wider">Randomization</h3>
                      </div>
                      <RadioGroup
                        value={swordDrillRandomization}
                        onValueChange={(val) =>
                          form.setValue("swordDrillConfig.randomization", val as "ShuffleAll" | "RandomSubset", {
                            shouldValidate: true,
                            shouldDirty: true,
                          })
                        }
                        className="grid grid-cols-1 gap-3"
                      >
                        <RadioOption
                          id="sd-rand-shuffle"
                          value="ShuffleAll"
                          label="Shuffle All"
                          description="Shuffle questions each time"
                          selected={swordDrillRandomization === "ShuffleAll"}
                        />
                        <RadioOption
                          id="sd-rand-subset"
                          value="RandomSubset"
                          label="Random Subset"
                          description="Select random subset from pool each time"
                          selected={swordDrillRandomization === "RandomSubset"}
                        />
                      </RadioGroup>
                      {swordDrillRandomization === "RandomSubset" && (
                        <RandomSubsetConfigFields
                          control={form.control as unknown as Control<CreateAdminQuizInput>}
                          name="swordDrillConfig.swordDrillRandomSubsetConfig"
                          questions={watchedQuestions as unknown as readonly { difficulty: QuestionDifficulty }[]}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            <SheetFooter className="px-4 py-4 pb-6 border-t border-[#E2E8F0] bg-white mt-auto flex flex-row gap-3 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                className="flex-1 h-11 text-sm font-bold"
                disabled={isMutationLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="actionSubmit"
                className="flex-1 h-11 text-sm font-bold"
                disabled={isMutationLoading || !form.formState.isValid}
              >
                {isMutationLoading ? "Saving..." : isEditMode ? "Update Quiz" : "Create Quiz"}
              </Button>
            </SheetFooter>
          </form>
        </FormProvider>
      </SheetContent>
    </Sheet>
  );
}
