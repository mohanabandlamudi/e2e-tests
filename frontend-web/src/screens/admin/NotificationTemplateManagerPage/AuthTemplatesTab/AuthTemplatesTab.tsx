"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { useAuthTemplatesTab } from "./AuthTemplatesTab.hooks";
import {
  AdminTemplateCard,
  AdminTemplateEditForm,
  AdminTemplatePreviewModal,
} from "@/components/admin/admin-notification-template-management";

export function AuthTemplatesTab() {
  const {
    templates,
    isLoading,
    editingKey,
    setEditingKey,
    editingTemplate,
    showSubject,
    placeholdersRecord,
    requiredPlaceholders,
    handleSave,
    handlePreview,
    previewSections,
    setPreviewSections,
    previewTitle,
    getFormattedUpdatedBy,
    isSaving,
    isPreviewLoading,
    KEY_TO_TITLE_MAP,
  } = useAuthTemplatesTab();

  if (isLoading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 w-full h-full">
      {templates.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-[400px] border-2 border-dashed border-[#EBEBF0] rounded-xl bg-[#F9FAFB]">
          <p className="text-[#656A73] font-bold text-lg">No Auth Templates</p>
          <p className="text-[#83827E] text-sm mt-1 text-center">
            There are currently no authentication templates to display.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {templates.map((item) => (
            <AdminTemplateCard
              key={item.key}
              title={KEY_TO_TITLE_MAP[item.key] || item.key}
              subject={item.key !== "phone_verification_otp" ? item.subject : undefined}
              body={item.body}
              updatedAt={item.updatedAt}
              updatedBy={getFormattedUpdatedBy(item)}
              onEdit={() => setEditingKey(item.key)}
            />
          ))}
        </div>
      )}

      {editingTemplate && (
        <AdminTemplateEditForm
          key={editingKey}
          isOpen={!!editingKey}
          onClose={() => setEditingKey(null)}
          title={`Edit ${KEY_TO_TITLE_MAP[editingKey as string] || editingKey}`}
          showSubject={showSubject}
          isSubjectRequired={showSubject}
          subject={editingTemplate.subject}
          body={editingTemplate.body}
          placeholders={placeholdersRecord}
          requiredPlaceholders={requiredPlaceholders}
          onSave={handleSave}
          onPreview={handlePreview}
          isLoading={isSaving || isPreviewLoading}
        />
      )}

      <AdminTemplatePreviewModal
        visible={previewSections.length > 0}
        onClose={() => setPreviewSections([])}
        title={previewTitle}
        sections={previewSections}
      />
    </div>
  );
}
