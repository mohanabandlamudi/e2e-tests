import type { AdminMediaListInput } from "@/resources/admin-media/admin-media.types";

export type AdminMediaSelectorProps = {
  value: string | null | undefined;
  onChange: (value: string | null | undefined) => void;
  placeholder?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  filters?: Omit<AdminMediaListInput, "page" | "pageSize" | "sort">;
  gridCols?: number;
};
