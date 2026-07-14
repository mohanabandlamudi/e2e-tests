export type AdminTemplatePreviewModalProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  sections: { label: string; content: string; isHtml?: boolean }[];
};
