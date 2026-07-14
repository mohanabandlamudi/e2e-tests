"use client";

import { Plus, List, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchIcon } from "@/assets";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminViewStore } from "@/store/useAdminViewStore";
import { cn } from "@/lib/utils";
import {
  MediaStats,
  MediaDataTable,
  MediaCardList,
  MediaForm,
  MediaDeleteModal,
  MediaStatusActionModal,
  MediaPreviewModal,
} from "@/components/admin/admin-media";
import { useMediaLibraryManagerPage } from "./MediaLibraryManagerPage.hooks";

export function MediaLibraryManagerPage() {
  const {
    media,
    mediaForTable,
    total,
    totalForTable,
    stats,
    filterStore,
    isLoading,
    isTableLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFormOpen,
    editingMedia,
    isDeletingMedia,
    statusActionMedia,
    statusAction,
    previewMedia,
    isActionLoading,
    handleSearchChange,
    handleStatusFilterChange,
    handleTypeFilterChange,
    handlePaginationChange,
    handleSortChange,
    handleDataTableSortChange,
    sortOptions,
    handleCreate,
    handleEdit,
    handleDelete,
    handlePublish,
    handleArchive,
    handleClone,
    handleConfirmStatusAction,
    setStatusActionMedia,
    setStatusAction,
    setIsDeletingMedia,
    handleConfirmDelete,
    handleFormSuccess,
    setIsFormOpen,
    handlePreview,
    setPreviewMedia,
    isEditingMediaLoading,
  } = useMediaLibraryManagerPage();

  const { viewMode, setViewMode } = useAdminViewStore();

  return (
    <div className="w-full space-y-4 pt-2">
      {/* Header Actions */}
      <div className="flex items-end justify-between gap-4">
        <h2 className="hidden md:block text-lg font-bold truncate">Media Library</h2>
        <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
          <Button variant="actionAdd" onClick={handleCreate} className="font-semibold w-full md:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Upload Media
          </Button>
        </div>
      </div>

      {/* Stats and Filters Section */}
      <div className="flex flex-col md:flex-row gap-4">
        {/* Stats Section */}
        <div className="w-full md:w-72">
          <MediaStats stats={stats} isLoading={isLoading} />
        </div>

        {/* Filters Section */}
        <div className="flex-1 flex flex-col gap-2 bg-white p-2 rounded-lg border border-[#E2E8F0]">
          {/* Search Bar */}
          <div className="w-full space-y-1.5">
            <label className="text-xs font-bold text-[#656A73] uppercase text-nowrap">Search</label>
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#656A73] pointer-events-none" />
              <Input
                variant="adminSearchBar"
                placeholder="Search by title or caption"
                value={filterStore.q ?? ""}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-10 h-11"
              />
            </div>
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] md:grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2 items-end">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#656A73] uppercase">Status</label>
              <Select
                value={filterStore.status ?? "all"}
                onValueChange={(value) => handleStatusFilterChange(value === "all" ? undefined : value)}
              >
                <SelectTrigger variant="adminFilter">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Published">Published</SelectItem>
                  <SelectItem value="Archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#656A73] uppercase">Type</label>
              <Select
                value={filterStore.type ?? "all"}
                onValueChange={(value) => handleTypeFilterChange(value === "all" ? undefined : value)}
              >
                <SelectTrigger variant="adminFilter">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="IMAGE">Image</SelectItem>
                  <SelectItem value="AUDIO">Audio</SelectItem>
                  <SelectItem value="VIDEO">Video</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#656A73] uppercase">Sort By</label>
              <Select value={filterStore.sort} onValueChange={(value) => handleSortChange(value)}>
                <SelectTrigger variant="adminFilter">
                  <SelectValue placeholder="Newest First" />
                </SelectTrigger>
                <SelectContent>
                  {sortOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                handleStatusFilterChange(undefined);
                handleTypeFilterChange(undefined);
                handleSortChange("-createdAt");
              }}
              className="h-11 px-4 border-[#E2E8F0] text-xs font-bold uppercase text-[#656A73] rounded-lg hidden lg:flex w-full"
            >
              Clear Filters
            </Button>
          </div>
        </div>
      </div>

      {/* Media Content */}
      <div className="space-y-4">
        {/* View Switcher (Desktop only) */}
        <div className="hidden md:flex items-center gap-3 mb-2">
          <div className="inline-flex p-1 bg-[#F1F5F9] rounded-lg">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode("table")}
              className={cn(
                "h-8 px-3 text-[10px] font-bold uppercase transition-all",
                viewMode === "table"
                  ? "bg-white text-primary shadow-sm"
                  : "border-transparent text-[#656A73] hover:text-primary"
              )}
            >
              <List className="h-3.5 w-3.5 mr-1.5" />
              Table
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode("card")}
              className={cn(
                "h-8 px-3 text-[10px] font-bold uppercase transition-all",
                viewMode === "card"
                  ? "bg-white text-primary shadow-sm"
                  : "border-transparent text-[#656A73] hover:text-primary"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5 mr-1.5" />
              Cards
            </Button>
          </div>
          <div className="text-sm font-semibold text-muted-foreground">Total Media Items: {total}</div>
        </div>

        {/* Desktop View: Data Table or Card List based on viewMode */}
        <div className="hidden md:block">
          {viewMode === "table" ? (
            <MediaDataTable
              items={mediaForTable}
              isLoading={isTableLoading}
              total={totalForTable}
              pagination={{
                pageIndex: (filterStore.page || 1) - 1,
                pageSize: filterStore.pageSize || 10,
              }}
              onPaginationChange={handlePaginationChange}
              sorting={
                filterStore.sort
                  ? [
                      {
                        id: filterStore.sort.replace("-", ""),
                        desc: filterStore.sort.startsWith("-"),
                      },
                    ]
                  : []
              }
              onSortingChange={handleDataTableSortChange}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onPublish={handlePublish}
              onArchive={handleArchive}
              onClone={handleClone}
              onPreview={handlePreview}
            />
          ) : (
            <MediaCardList
              items={media}
              isLoading={isLoading}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onPublish={handlePublish}
              onArchive={handleArchive}
              onClone={handleClone}
              onPreview={handlePreview}
              onLoadMore={fetchNextPage}
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
            />
          )}
        </div>

        {/* Mobile View: Card List (Always) */}
        <div className="md:hidden">
          <MediaCardList
            items={media}
            isLoading={isLoading}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onPublish={handlePublish}
            onArchive={handleArchive}
            onClone={handleClone}
            onPreview={handlePreview}
            onLoadMore={fetchNextPage}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
          />
        </div>
      </div>

      {/* Modals & Forms */}
      {isFormOpen && !isEditingMediaLoading && (
        <MediaForm
          item={editingMedia}
          onSuccess={handleFormSuccess}
          onClose={() => {
            setIsFormOpen(false);
          }}
        />
      )}

      <MediaDeleteModal
        open={!!isDeletingMedia}
        onOpenChange={(open: boolean) => !open && setIsDeletingMedia(null)}
        item={isDeletingMedia}
        onConfirm={handleConfirmDelete}
        isLoading={isActionLoading}
      />

      <MediaStatusActionModal
        open={!!statusActionMedia && !!statusAction}
        onOpenChange={(open: boolean) => {
          if (!open) {
            setStatusActionMedia(null);
            setStatusAction(null);
          }
        }}
        item={statusActionMedia}
        action={statusAction}
        onConfirm={handleConfirmStatusAction}
        isLoading={isActionLoading}
      />

      <MediaPreviewModal
        open={!!previewMedia}
        onOpenChange={(open: boolean) => !open && setPreviewMedia(null)}
        item={previewMedia}
      />
    </div>
  );
}
