"use client";

import { Loader2 } from "lucide-react";
import { useSpiritFoodTemplatesTab } from "./SpiritFoodTemplatesTab.hooks";
import {
  AdminTemplateCard,
  AdminTemplateEditForm,
  AdminTemplatePreviewModal,
} from "@/components/admin/admin-notification-template-management";

export function SpiritFoodTemplatesTab() {
  const {
    templates,
    isLoading,
    editingKey,
    setEditingKey,
    editingProps,
    placeholdersRecord,
    requiredPlaceholders,
    handleSave,
    handlePreview,
    previewSections,
    setPreviewSections,
    previewTitle,
    isSaving,
    isPreviewLoading,
  } = useSpiritFoodTemplatesTab();

  if (isLoading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        <AdminTemplateCard title="SMS Template" body={templates?.sms || ""} onEdit={() => setEditingKey("sms")} />
        <AdminTemplateCard
          title="Email Template"
          subject={templates?.email?.subject}
          body={templates?.email?.html || ""}
          onEdit={() => setEditingKey("email")}
        />
        <AdminTemplateCard
          title="Push Notification Template"
          subject={templates?.inapp?.title}
          body={templates?.inapp?.body || ""}
          onEdit={() => setEditingKey("inApp")}
        />
      </div>

      {editingProps && (
        <AdminTemplateEditForm
          key={editingKey}
          isOpen={!!editingKey}
          onClose={() => setEditingKey(null)}
          title={editingProps.title}
          showSubject={editingProps.showSubject}
          isSubjectRequired={editingProps.isSubjectRequired}
          subjectLabel={editingProps.subjectLabel}
          subjectPlaceholder={editingProps.subjectPlaceholder}
          subject={editingProps.subject}
          body={editingProps.body}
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
