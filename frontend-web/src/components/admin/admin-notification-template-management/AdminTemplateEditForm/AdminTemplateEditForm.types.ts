export type AdminTemplateEditFormProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  showSubject: boolean;
  isSubjectRequired: boolean;
  subjectLabel?: string;
  subjectPlaceholder?: string;
  subject?: string;
  body: string;
  placeholders: Record<string, string>;
  requiredPlaceholders: string[];
  onSave: (data: { subject?: string; body: string }) => void;
  onPreview: (data: { subject?: string; body: string }) => void;
  isLoading: boolean;
};
