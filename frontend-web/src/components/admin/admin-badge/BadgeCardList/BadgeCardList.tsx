"use client";

import { BadgeCard } from "../BadgeCard/BadgeCard";
import { Loader2 } from "lucide-react";
import { useBadgeCardList } from "./BadgeCardList.hooks";
import type { BadgeCardListProps } from "./BadgeCardList.types";

export function BadgeCardList({
  items,
  onEdit,
  onDelete,
  onPublish,
  onArchive,
  onClone,
  onLoadMore,
  hasNextPage,
  isFetchingNextPage,
}: BadgeCardListProps) {
  const { loadMoreRef } = useBadgeCardList({
    onLoadMore,
    hasNextPage,
    isFetchingNextPage,
  });

  if (items.length === 0) {
    return (
      <div className="text-center py-10 bg-white rounded-xl border border-dashed border-gray-300">
        <p className="text-gray-500 text-sm">No badges found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {items.map((item) => (
          <BadgeCard
            key={item.id}
            item={item}
            onEdit={onEdit}
            onDelete={onDelete}
            onPublish={onPublish}
            onArchive={onArchive}
            onClone={onClone}
          />
        ))}
      </div>

      {/* Infinite scroll trigger */}
      <div ref={loadMoreRef} className="h-10 flex items-center justify-center">
        {isFetchingNextPage && (
          <div className="flex items-center gap-2 text-muted-foreground animate-pulse">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm font-medium">Loading more badges...</span>
          </div>
        )}
      </div>
    </div>
  );
}
