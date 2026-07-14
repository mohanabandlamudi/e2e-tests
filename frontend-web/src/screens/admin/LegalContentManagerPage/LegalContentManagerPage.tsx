"use client";

import { FormProvider } from "react-hook-form";
import ReactMarkdown from "react-markdown";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TextareaController } from "@/components/form-controllers";
import { APP_CONTENT_LABELS, APP_CONTENT_TAB_ORDER, type AppContentType } from "@/resources/admin-app-content";
import { formatDate } from "@/utils/formatting";
import { useLegalContentManagerPage } from "./LegalContentManagerPage.hooks";

function LegalMarkdownBody({ content }: { content: string }) {
  return (
    <ReactMarkdown
      components={{
        h1: ({ ...props }) => (
          <h1 className="text-lg sm:text-xl font-extrabold text-[#111827] first:mt-0 mt-4 mb-2 block" {...props} />
        ),
        h2: ({ ...props }) => (
          <h2 className="text-base sm:text-lg font-bold text-[#111827] first:mt-0 mt-4 mb-2 block" {...props} />
        ),
        h3: ({ ...props }) => (
          <h3 className="text-sm sm:text-base font-extrabold text-[#111827] first:mt-0 mt-5 mb-1 block" {...props} />
        ),
        p: ({ ...props }) => <p className="mb-3 leading-6 sm:leading-7 text-xs sm:text-sm text-[#4b5563]" {...props} />,
        ul: ({ ...props }) => (
          <ul
            className="list-disc pl-6 sm:pl-8 mb-4 space-y-2 marker:text-gray-400 text-xs sm:text-sm text-[#4b5563]"
            {...props}
          />
        ),
        ol: ({ ...props }) => (
          <ol className="list-decimal pl-6 sm:pl-8 mb-4 space-y-2 text-xs sm:text-sm text-[#4b5563]" {...props} />
        ),
        li: ({ ...props }) => <li className="pl-1" {...props} />,
        a: ({ ...props }) => (
          <a
            className="text-primary underline underline-offset-2 font-medium"
            target="_blank"
            rel="noreferrer"
            {...props}
          />
        ),
        strong: ({ ...props }) => <strong className="font-bold text-[#111827]" {...props} />,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

export function LegalContentManagerPage() {
  const {
    form,
    selectedType,
    handleTypeChange,
    isEditMode,
    handleStartEdit,
    handleCancelEdit,
    isLoading,
    isSaving,
    isRefetching,
    error,
    refetch,
    handleSave,
    contentPreview,
    updatedAt,
  } = useLegalContentManagerPage();

  return (
    <div className="w-full space-y-4 md:space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <SidebarTrigger />
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-5 w-5 shrink-0 text-black" aria-hidden />
            <h1 className="text-lg sm:text-xl font-bold text-black truncate">Legal Content Manager</h1>
          </div>
        </div>
      </div>

      <FormProvider {...form}>
        <Tabs
          value={selectedType}
          onValueChange={(v) => handleTypeChange(v as AppContentType)}
          className="w-full"
          aria-label="Legal Content Manager Tabs"
        >
          <ScrollArea className="w-full pb-2" orientation="horizontal">
            <TabsList variant="adminQuaternary">
              {APP_CONTENT_TAB_ORDER.map((type) => (
                <TabsTrigger key={type} variant="adminQuaternary" value={type}>
                  {APP_CONTENT_LABELS[type]}
                </TabsTrigger>
              ))}
            </TabsList>
          </ScrollArea>

          {APP_CONTENT_TAB_ORDER.map((type) => (
            <TabsContent key={type} value={type} className="mt-4">
              {selectedType === type && (
                <>
                  {isLoading ? (
                    <div className="flex items-center justify-center min-h-[280px]">
                      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
                    </div>
                  ) : error ? (
                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
                      <p className="text-sm text-red-600 font-medium">Failed to load content. Please try again.</p>
                      <Button type="button" variant="actionSubmit" onClick={() => refetch()}>
                        Retry
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2 mb-4">
                        {isEditMode ? (
                          <>
                            <Button
                              type="button"
                              variant="actionCancel"
                              onClick={handleCancelEdit}
                              disabled={isSaving}
                              className="font-semibold"
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              variant="actionSubmit"
                              onClick={() => void handleSave()}
                              disabled={!form.formState.isDirty || !form.formState.isValid || isSaving || isRefetching}
                              className="font-semibold"
                            >
                              {isSaving ? "Saving…" : "Save"}
                            </Button>
                          </>
                        ) : (
                          <Button type="button" variant="actionAdd" onClick={handleStartEdit} className="font-semibold">
                            Update Content
                          </Button>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-[#656A73] mb-4">
                        {updatedAt
                          ? `Last updated: ${formatDate(new Date(updatedAt), "MM/DD/YYYY")}`
                          : "No saved version yet"}
                      </p>

                      {!isEditMode ? (
                        contentPreview === "No preview content yet." ? (
                          <p className="text-sm text-[#656A73]">No preview content yet.</p>
                        ) : (
                          <div className="rounded-xl border border-[#E2E8F0] bg-[#f9fafb] p-5 sm:p-8 max-w-none">
                            <LegalMarkdownBody content={contentPreview} />
                          </div>
                        )
                      ) : (
                        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 space-y-3">
                          <p className="text-xs sm:text-sm text-[#656A73]">
                            Supports markdown such as headings, bullet lists, links, and bold text.
                          </p>
                          <TextareaController
                            control={form.control}
                            name="content"
                            label="Content"
                            placeholder="Write content in markdown..."
                            variant="adminPrimary"
                            rows={16}
                            className="min-h-[320px] font-mono text-sm"
                          />
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </FormProvider>
    </div>
  );
}
