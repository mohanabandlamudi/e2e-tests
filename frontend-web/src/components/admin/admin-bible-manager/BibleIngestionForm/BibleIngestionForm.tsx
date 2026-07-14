"use client";

import { FormProvider, Controller } from "react-hook-form";
import { Loader2, Info, Book, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { InputController } from "@/components/form-controllers";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useBibleIngestionForm } from "./BibleIngestionForm.hooks";

export function BibleIngestionForm() {
  const { form, isSubmitting, isDragging, setIsDragging, onSubmit } = useBibleIngestionForm();

  return (
    <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
      <div className="px-4 md:px-6 py-4 border-b border-[#F1F5F9] bg-[#F8FAFC]">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[#3B82F6]/10 rounded-lg shrink-0">
            <Book className="h-4 w-4 md:h-5 md:w-5 text-[#3B82F6]" />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-bold text-black">Upload Translation</h2>
            <p className="text-xs md:text-sm font-medium text-[#656A73]">
              Upload raw Lockman (.txt) or CSV files for AI ingestion
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 md:p-6">
        <FormProvider {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6 font-plus-jakarta-sans text-black"
            noValidate
          >
            <div className="space-y-6">
              {/* File Upload */}
              <div className="space-y-3">
                <Label className="text-xs font-bold text-[#656A73] uppercase tracking-wider">Raw File</Label>
                <Controller
                  control={form.control}
                  name="file"
                  render={({ field: { onChange, value, ...rest }, fieldState: { error } }) => (
                    <div className="space-y-1">
                      <div className="flex items-center justify-center w-full">
                        <label
                          htmlFor="dropzone-file"
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (!isSubmitting) setIsDragging(true);
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            setIsDragging(false);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            setIsDragging(false);
                            if (isSubmitting) return;
                            const droppedFile = e.dataTransfer.files?.[0];
                            if (droppedFile) onChange(droppedFile);
                          }}
                          className={cn(
                            "flex flex-col items-center justify-center w-full h-24 md:h-32 border-2 border-dashed rounded-xl cursor-pointer transition-colors",
                            isDragging ? "bg-[#F1F5F9] border-primary" : "bg-[#F8FAFC]",
                            error ? "border-red-300 hover:bg-red-50" : "border-[#CBD5E1] hover:bg-[#F1F5F9]",
                            isSubmitting && "opacity-50 cursor-not-allowed pointer-events-none"
                          )}
                        >
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <Upload
                              className={cn(
                                "w-6 h-6 md:w-8 md:h-8 mb-2 md:mb-3",
                                error ? "text-red-400" : isDragging ? "text-[#3B82F6]" : "text-[#656A73]"
                              )}
                            />
                            <p className="mb-1 text-xs md:text-sm font-bold text-[#3B82F6]">Tap to upload</p>
                            <p className="text-[10px] md:text-xs font-medium text-[#656A73]">
                              TXT (Lockman) or CSV (Max 10MB)
                            </p>
                            {value && (
                              <p className="mt-2 text-xs font-bold text-green-600 truncate max-w-[200px] md:max-w-[300px]">
                                Selected: {value.name}
                              </p>
                            )}
                          </div>
                          <input
                            {...rest}
                            id="dropzone-file"
                            type="file"
                            accept=".txt,.csv"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) onChange(file);
                            }}
                            disabled={isSubmitting}
                          />
                        </label>
                      </div>
                      {error && <p className="text-xs font-semibold text-red-500 mt-1">{error.message}</p>}
                    </div>
                  )}
                />
              </div>

              {/* Format Selection */}
              <div className="space-y-3">
                <Label className="text-xs font-bold text-[#656A73] uppercase tracking-wider">File Format</Label>
                <Controller
                  control={form.control}
                  name="format"
                  render={({ field }) => (
                    <>
                      <RadioGroup
                        onValueChange={(val) => {
                          field.onChange(val);
                          if (form.getValues("file")) {
                            form.trigger("file");
                          }
                        }}
                        value={field.value}
                        className="grid grid-cols-2 gap-4"
                        disabled={isSubmitting}
                      >
                        <Label
                          htmlFor="format-lockman"
                          className={cn(
                            "flex items-start gap-3 p-4 rounded-xl border transition-all cursor-pointer",
                            field.value === "lockman"
                              ? "bg-[#3B82F6]/5 border-[#3B82F6]"
                              : "bg-white border-[#E2E8F0] hover:border-[#CBD5E1]",
                            isSubmitting && "opacity-50 cursor-not-allowed"
                          )}
                        >
                          <RadioGroupItem
                            value="lockman"
                            id="format-lockman"
                            className="mt-0.5 border-[#CBCACA] data-[state=checked]:bg-[#7EF435] data-[state=checked]:border-[#53DA3B] [&_svg]:hidden"
                          />
                          <div className="flex flex-col gap-1">
                            <span
                              className={cn(
                                "text-xs md:text-sm font-bold",
                                field.value === "lockman" ? "text-[#3B82F6]" : "text-black"
                              )}
                            >
                              Lockman (.txt)
                            </span>
                            <span className="text-xs font-medium text-[#656A73]">Standard publisher format</span>
                          </div>
                        </Label>

                        <Label
                          htmlFor="format-csv"
                          className={cn(
                            "flex items-start gap-3 p-4 rounded-xl border transition-all cursor-pointer",
                            field.value === "csv"
                              ? "bg-[#3B82F6]/5 border-[#3B82F6]"
                              : "bg-white border-[#E2E8F0] hover:border-[#CBD5E1]",
                            isSubmitting && "opacity-50 cursor-not-allowed"
                          )}
                        >
                          <RadioGroupItem
                            value="csv"
                            id="format-csv"
                            className="mt-0.5 border-[#CBCACA] data-[state=checked]:bg-[#7EF435] data-[state=checked]:border-[#53DA3B] [&_svg]:hidden"
                          />
                          <div className="flex flex-col gap-1">
                            <span
                              className={cn(
                                "text-xs md:text-sm font-bold",
                                field.value === "csv" ? "text-[#3B82F6]" : "text-black"
                              )}
                            >
                              CSV
                            </span>
                            <span className="text-xs font-medium text-[#656A73]">Comma separated values</span>
                          </div>
                        </Label>
                      </RadioGroup>
                      {form.formState.errors.format && (
                        <p className="text-xs font-semibold text-red-500 mt-2">
                          {form.formState.errors.format.message as string}
                        </p>
                      )}

                      {field.value === "lockman" && (
                        <Alert className="mt-4 bg-blue-50/50 border-blue-100 text-blue-800">
                          <Info className="h-4 w-4 text-blue-600" />
                          <AlertTitle className="text-blue-800 font-bold">Lockman Formatting Rules</AlertTitle>
                          <AlertDescription className="text-blue-700 mt-2 flex flex-col gap-2">
                            <p>
                              To ensure successful AI ingestion, Lockman .txt files must strictly adhere to the standard
                              format guidelines.
                            </p>
                            <div className="flex flex-wrap gap-4 mt-1">
                              <a
                                href="/docs/lockman_codes_full.docx"
                                download
                                className="text-sm font-semibold underline underline-offset-2 hover:text-blue-900 transition-colors"
                              >
                                Download Format Codes
                              </a>
                              <a
                                href="/docs/lockman_front_nasb.docx"
                                download
                                className="text-sm font-semibold underline underline-offset-2 hover:text-blue-900 transition-colors"
                              >
                                Download Example NASB
                              </a>
                              <a
                                href="/docs/sample_lockman.txt"
                                download
                                className="text-sm font-semibold underline underline-offset-2 hover:text-blue-900 transition-colors"
                              >
                                Download Sample .txt
                              </a>
                            </div>
                          </AlertDescription>
                        </Alert>
                      )}

                      {field.value === "csv" && (
                        <Alert className="mt-4 bg-[#3B82F6]/5 border-[#3B82F6]/20">
                          <Info className="h-4 w-4 text-[#3B82F6]" />
                          <AlertTitle className="text-sm font-bold text-slate-800">Need a template?</AlertTitle>
                          <AlertDescription className="text-slate-600 mt-1 flex flex-col gap-2 text-xs">
                            <p>Download a sample CSV format file to see the expected structure before uploading.</p>
                            <div className="flex gap-4 mt-1">
                              <a
                                href="/docs/sample_bible.csv"
                                download
                                className="font-semibold text-[#3B82F6] hover:underline transition-all"
                              >
                                Download Sample .csv
                              </a>
                            </div>
                          </AlertDescription>
                        </Alert>
                      )}
                    </>
                  )}
                />
              </div>

              <div className="h-px w-full bg-[#F1F5F9]" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputController
                  control={form.control}
                  name="bibleId"
                  label="Bible ID"
                  placeholder="e.g. nasb-1995"
                  error={form.formState.errors.bibleId?.message as string}
                  required
                />

                <InputController
                  control={form.control}
                  name="languageCode"
                  label="Language Code"
                  placeholder="e.g. eng"
                  error={form.formState.errors.languageCode?.message as string}
                />

                <InputController
                  control={form.control}
                  name="bibleVersionCode"
                  label="Version Code"
                  placeholder="e.g. NASB"
                  error={form.formState.errors.bibleVersionCode?.message as string}
                  required
                />

                <InputController
                  control={form.control}
                  name="bibleVersionName"
                  label="Version Name"
                  placeholder="e.g. New American Standard Bible"
                  error={form.formState.errors.bibleVersionName?.message as string}
                  required
                />
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="actionSubmit"
                className="w-full h-11 text-sm font-bold"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Uploading and parsing... This may take a minute.
                  </>
                ) : (
                  "Upload"
                )}
              </Button>
            </div>
          </form>
        </FormProvider>
      </div>
    </div>
  );
}
