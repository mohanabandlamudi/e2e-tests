import { useState } from "react";
import {
  useGetNotificationTemplates,
  useUpsertNotificationTemplateByKey,
  useGetNotificationTemplatePlaceholders,
  usePreviewNotificationTemplateByKey,
  type NotificationTemplateItem,
  type NotificationTemplatePlaceholderItem,
  type UpsertNotificationTemplateInput,
} from "@/resources/admin-notification-template";

const KEY_TO_TITLE_MAP: Record<string, string> = {
  email_verification: "Email Verification",
  password_reset_otp: "Password Reset OTP",
  phone_verification_otp: "Phone Verification OTP",
};

export function useAuthTemplatesTab() {
  const { data: templates, isLoading } = useGetNotificationTemplates();
  const { data: placeholders } = useGetNotificationTemplatePlaceholders();

  const upsertMutation = useUpsertNotificationTemplateByKey();
  const previewMutation = usePreviewNotificationTemplateByKey();

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [previewSections, setPreviewSections] = useState<{ label: string; content: string }[]>([]);
  const [previewTitle, setPreviewTitle] = useState<string>("");

  const editingTemplate = templates?.items?.find((t) => t.key === editingKey) as NotificationTemplateItem | undefined;
  const editingTemplateMeta = placeholders?.items?.find((p) => p.key === editingKey) as
    | NotificationTemplatePlaceholderItem
    | undefined;

  const editingTemplatePlaceholders = editingTemplateMeta?.placeholders || [];
  const editingChannel = editingTemplateMeta?.channel;

  const placeholdersRecord = editingTemplatePlaceholders.reduce(
    (acc, curr) => {
      acc[curr.token] = curr.description;
      return acc;
    },
    {} as Record<string, string>
  );

  const requiredPlaceholders = editingTemplatePlaceholders.filter((p) => p.required).map((p) => p.token);

  // Only email channel has a subject field; SMS and in-app do not
  const showSubject = editingChannel === "email";

  const handleSave = (data: { subject?: string; body: string }) => {
    if (!editingKey) return;
    const input: UpsertNotificationTemplateInput = {
      subject: data.subject,
      body: data.body,
    };
    upsertMutation.mutate(
      { key: editingKey, input },
      {
        onSuccess: () => setEditingKey(null),
      }
    );
  };

  const handlePreview = (data: { subject?: string; body: string }) => {
    if (!editingKey) return;
    upsertMutation.mutate(
      { key: editingKey, input: { subject: data.subject, body: data.body } },
      {
        onSuccess: () => {
          previewMutation.mutate(
            {
              key: editingKey,
              input: { vars: {} }, // Vars is only for substituting placeholders, not source override
            },
            {
              onSuccess: (result) => {
                const sections: { label: string; content: string; isHtml?: boolean }[] = [];
                if (result.subject) sections.push({ label: "Subject", content: result.subject });
                sections.push({ label: "Body", content: result.body, isHtml: editingChannel === "email" });
                setPreviewTitle(KEY_TO_TITLE_MAP[editingKey] || editingKey);
                setPreviewSections(sections);
              },
            }
          );
        },
      }
    );
  };

  const getFormattedUpdatedBy = (item: NotificationTemplateItem) => {
    if (item.updatedByName && item.updatedByUsername) {
      return `${item.updatedByName} (@${item.updatedByUsername})`;
    }
    if (item.updatedByUsername) {
      return `@${item.updatedByUsername}`;
    }
    if (item.updatedByName) {
      return item.updatedByName;
    }
    return item.updatedBy;
  };

  return {
    templates: templates?.items || [],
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
    isSaving: upsertMutation.isPending,
    isPreviewLoading: previewMutation.isPending,
    KEY_TO_TITLE_MAP,
  };
}
