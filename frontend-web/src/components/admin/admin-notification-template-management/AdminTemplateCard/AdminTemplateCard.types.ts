export type AdminTemplateCardProps = {
  title: string;
  subject?: string;
  body: string;
  updatedAt?: string;
  updatedBy?: string;
  onEdit: () => void;
  onPreview?: () => void;
  isLoading?: boolean;
};
