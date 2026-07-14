import { useState } from "react";
import {
  useGetSpiritFoodDeliveryTemplates,
  useGetSpiritFoodTemplatePlaceholders,
  useUpsertSpiritFoodSmsTemplate,
  useUpsertSpiritFoodEmailTemplate,
  useUpsertSpiritFoodInAppTemplate,
  usePreviewSpiritFoodTemplate,
} from "@/resources/admin-notification-template";
import { NotificationTemplatePlaceholder } from "@/resources/admin-notification-template";

export type EditingKey = "sms" | "email" | "inApp" | null;

export function useSpiritFoodTemplatesTab() {
  const { data: templates, isLoading } = useGetSpiritFoodDeliveryTemplates();
  const { data: placeholders } = useGetSpiritFoodTemplatePlaceholders();

  const smsMutation = useUpsertSpiritFoodSmsTemplate();
  const emailMutation = useUpsertSpiritFoodEmailTemplate();
  const inAppMutation = useUpsertSpiritFoodInAppTemplate();
  const previewMutation = usePreviewSpiritFoodTemplate();

  const [editingKey, setEditingKey] = useState<EditingKey>(null);
  const [previewSections, setPreviewSections] = useState<{ label: string; content: string }[]>([]);
  const [previewTitle, setPreviewTitle] = useState<string>("");

  const isSaving = smsMutation.isPending || emailMutation.isPending || inAppMutation.isPending;

  const handleSave = (data: { subject?: string; body: string }) => {
    if (editingKey === "sms") {
      smsMutation.mutate({ template: data.body }, { onSuccess: () => setEditingKey(null) });
    } else if (editingKey === "email") {
      emailMutation.mutate({ subject: data.subject || "", html: data.body }, { onSuccess: () => setEditingKey(null) });
    } else if (editingKey === "inApp") {
      inAppMutation.mutate({ title: data.subject || "", body: data.body }, { onSuccess: () => setEditingKey(null) });
    }
  };

  const handlePreview = (data: { subject?: string; body: string }) => {
    previewMutation.mutate(
      { template: data.body, sample: placeholders?.sample },
      {
        onSuccess: (result) => {
          const titleMap: Record<string, string> = {
            sms: "SMS Template Preview",
            email: "Email Template Preview",
            inApp: "Push Notification Preview",
          };
          const title = titleMap[editingKey ?? ""] || "Preview";
          const sections: { label: string; content: string; isHtml?: boolean }[] = [];
          if (data.subject) sections.push({ label: "Subject / Title", content: data.subject });
          sections.push({ label: "Body", content: result.rendered, isHtml: editingKey === "email" });
          setPreviewTitle(title);
          setPreviewSections(sections);
        },
      }
    );
  };

  const editingTemplatePlaceholders =
    placeholders?.items?.find((p) => p.channel === (editingKey === "inApp" ? "inapp" : editingKey))?.placeholders || [];

  const placeholdersRecord = editingTemplatePlaceholders.reduce(
    (acc, curr: NotificationTemplatePlaceholder) => {
      acc[curr.token] = curr.description;
      return acc;
    },
    {} as Record<string, string>
  );

  const requiredPlaceholders = editingTemplatePlaceholders.filter((p) => p.required).map((p) => p.token);

  const getEditingProps = () => {
    switch (editingKey) {
      case "sms":
        return {
          title: "Edit SMS Template",
          showSubject: false,
          isSubjectRequired: false,
          subject: undefined,
          body: templates?.sms || "",
        };
      case "email":
        return {
          title: "Edit Email Template",
          showSubject: true,
          isSubjectRequired: true,
          subjectLabel: "Subject",
          subjectPlaceholder: "Enter email subject...",
          subject: templates?.email?.subject,
          body: templates?.email?.html || "",
        };
      case "inApp":
        return {
          title: "Edit Push Notification Template",
          showSubject: true,
          isSubjectRequired: true,
          subjectLabel: "Title",
          subjectPlaceholder: "Enter notification title...",
          subject: templates?.inapp?.title,
          body: templates?.inapp?.body || "",
        };
      default:
        return null;
    }
  };

  return {
    templates,
    isLoading,
    editingKey,
    setEditingKey,
    isSaving,
    isPreviewLoading: previewMutation.isPending,
    handleSave,
    handlePreview,
    previewSections,
    setPreviewSections,
    previewTitle,
    editingProps: getEditingProps(),
    placeholdersRecord,
    requiredPlaceholders,
  };
}
