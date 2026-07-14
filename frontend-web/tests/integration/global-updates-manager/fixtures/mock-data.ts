import type {
  GlobalUpdateSummary,
  GlobalUpdateDetail,
  GlobalUpdateStatsResponse,
} from "@/resources/admin-global-updates/admin-global-updates.types";

export const mockGlobalUpdates: GlobalUpdateSummary[] = [
  {
    id: "update-1",
    title: "Version 2.0 Released",
    message: "Check out the new features!",
    type: "AppUpdate",
    status: "Draft",
    targetType: "AllUsers",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "update-2",
    title: "Weekly Maintenance",
    message: "System will be down for 2 hours.",
    type: "Maintenance",
    status: "Delivered",
    targetType: "AllUsers",
    deliveredAt: "2026-01-02T10:00:00.000Z",
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T10:00:00.000Z",
  },
];

export const mockGlobalUpdateDetails: Record<string, GlobalUpdateDetail> = {
  "update-1": {
    id: "update-1",
    title: "Version 2.0 Released",
    message: "Check out the new features!",
    type: "AppUpdate",
    status: "Draft",
    targetType: "AllUsers",
    createdBy: "admin-user-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  "update-2": {
    id: "update-2",
    title: "Weekly Maintenance",
    message: "System will be down for 2 hours.",
    type: "Maintenance",
    status: "Delivered",
    targetType: "AllUsers",
    deliveredAt: "2026-01-02T10:00:00.000Z",
    createdBy: "admin-user-1",
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T10:00:00.000Z",
  },
};

export const mockGlobalUpdateStats: GlobalUpdateStatsResponse = {
  totalUpdates: 2,
  sentThisMonth: 1,
  scheduled: 0,
  avgReadRate: 75,
};
