import { useState } from "react";
import {
  useAdminBadgeList,
  useAdminBadgeListPaginated,
  useAdminBadgeFilterStore,
  useAdminBadgeStatusStats,
  AdminBadgeSummary,
  BadgeStatusAction,
} from "@/resources/admin-badge";

export const useBadgeManagerPage = () => {
  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingBadge, setEditingBadge] = useState<AdminBadgeSummary | undefined>(undefined);
  const [deletingBadge, setDeletingBadge] = useState<AdminBadgeSummary | undefined>(undefined);
  const [actionBadge, setActionBadge] = useState<{ id: string; name: string; action: BadgeStatusAction } | null>(null);

  // Data Fetching
  const filters = useAdminBadgeFilterStore();
  const { data: badgeData, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useAdminBadgeList(filters);
  const { data: stats, isLoading: isStatsLoading } = useAdminBadgeStatusStats();

  // For card view (infinite scroll)
  const allBadges = badgeData?.pages.flatMap((page) => page?.items ?? []) ?? [];
  const totalBadges = badgeData?.pages[0]?.total ?? 0;

  // For table view (paginated)
  const tableFilters = {
    status: filters.status,
    category: filters.category,
    rarity: filters.rarity,
    assignmentType: filters.assignmentType,
    tags: filters.tags,
    q: filters.q,
    page: filters.page || 1,
    pageSize: filters.pageSize || 10,
    sort: filters.sort,
  };
  const { data: tableData, isLoading: isTableLoading } = useAdminBadgeListPaginated(tableFilters);
  const badgesForTable = tableData?.items ?? [];
  const totalForTable = tableData?.total ?? 0;

  const handleCreate = () => {
    setEditingBadge(undefined);
    setIsCreateModalOpen(true);
  };

  const handleEdit = (badge: AdminBadgeSummary) => {
    setEditingBadge(badge);
    setIsCreateModalOpen(true);
  };

  const handleDelete = (badge: AdminBadgeSummary) => {
    setDeletingBadge(badge);
  };

  const handlePublish = (badge: AdminBadgeSummary) => {
    setActionBadge({ id: badge.id, name: badge.name, action: "Publish" });
  };

  const handleArchive = (badge: AdminBadgeSummary) => {
    setActionBadge({ id: badge.id, name: badge.name, action: "Archive" });
  };

  const handleClone = async (badge: AdminBadgeSummary) => {
    setActionBadge({ id: badge.id, name: badge.name, action: "Clone" });
  };

  const handleSearch = (value: string) => {
    filters.setFilters({ q: value });
  };

  const handlePaginationChange = (pagination: { pageIndex: number; pageSize: number }) => {
    filters.setFilters({ page: pagination.pageIndex + 1, pageSize: pagination.pageSize });
  };

  return {
    badges: allBadges,
    badgesForTable,
    totalBadges,
    totalForTable,
    isLoading,
    isTableLoading,
    stats,
    isStatsLoading,
    filters,

    // Modal Interaction
    isCreateModalOpen,
    setIsCreateModalOpen,
    handleCreate,
    handleEdit,

    editingBadge,
    setEditingBadge,

    deletingBadge,
    setDeletingBadge,

    actionBadge,
    setActionBadge,

    handleDelete,
    handlePublish,
    handleArchive,
    handleClone,

    // Search/Pagination
    handleSearch,
    handlePaginationChange,

    // Infinite Scroll (for mobile mostly)
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  };
};
