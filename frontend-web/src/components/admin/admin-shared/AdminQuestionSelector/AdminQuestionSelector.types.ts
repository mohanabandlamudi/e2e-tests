import { AdminQuestionListInput, AdminQuestionSummary } from "@/resources/admin-question";

export type AdminQuestionSelectedMeta = Pick<AdminQuestionSummary, "id" | "questionText" | "type">;

export type AdminQuestionSelectorProps = {
  value: string[]; // array of question IDs
  onChange: (selectedIds: string[], selectedMeta: AdminQuestionSelectedMeta[]) => void;
  placeholder?: string;
  error?: string;
  label?: string;
  disabled?: boolean;
  trigger?: React.ReactNode;
  filters?: Omit<AdminQuestionListInput, "page" | "pageSize" | "sort">;
};
