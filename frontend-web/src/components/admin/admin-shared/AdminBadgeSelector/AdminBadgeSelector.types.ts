import type { AdminBadgeListInput } from "@/resources/admin-badge/admin-badge.types";

export type AdminBadgeSelectorProps = {
  value: string | null | undefined;
  onChange: (value: string | null | undefined) => void;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  filters?: Omit<AdminBadgeListInput, "page" | "pageSize" | "sort">;
};
