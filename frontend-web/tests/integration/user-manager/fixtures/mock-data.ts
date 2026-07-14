import type {
  AdminUserListItem,
  AdminUserProfileResponse,
  AdminUserStatsResponse,
  AdminUserActivityResponse,
  AdminUserSettingsResponse,
  AdminUserSpiritFoodResponse,
  AdminUserFeedback,
  AdminUserBadgesListResponse,
  AdminUserSavedVersesListResponse,
} from "@/resources/admin-user-management/admin-user-management.types";

export const mockUsers: AdminUserListItem[] = [
  {
    id: "user-1",
    name: "John Doe",
    username: "johndoe",
    location: "New York",
    status: "active",
    joinedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "user-2",
    name: "Jane Smith",
    username: "janesmith",
    location: "Los Angeles",
    status: "suspended",
    joinedAt: "2026-01-02T00:00:00.000Z",
  },
];

export const mockUserProfiles: Record<string, AdminUserProfileResponse> = {
  "user-1": {
    profile: {
      id: "user-1",
      username: "johndoe",
      name: "John Doe",
      status: "active",
      joinedAt: "2026-01-01T00:00:00.000Z",
      lastActive: "2026-06-01T10:00:00.000Z",
      location: "New York",
    },
    stats: {
      totalXp: 120,
      globalRank: 12,
      dayStreak: 5,
    },
  },
  "user-2": {
    profile: {
      id: "user-2",
      username: "janesmith",
      name: "Jane Smith",
      status: "suspended",
      joinedAt: "2026-01-02T00:00:00.000Z",
      lastActive: "2026-05-20T08:00:00.000Z",
      location: "Los Angeles",
    },
    stats: {
      totalXp: 50,
      globalRank: 99,
      dayStreak: 0,
    },
  },
};

export const mockUserStats: AdminUserStatsResponse = {
  totalUsers: 2,
  activeUsers: 1,
  suspendedUsers: 1,
};

export const mockUserActivity: AdminUserActivityResponse = {
  activity: {
    questsCompleted: 3,
    quizzesCompleted: 5,
    swordDrillPlayed: 2,
  },
};

export const mockUserSpiritFood: AdminUserSpiritFoodResponse = {
  savedVerses: 2,
  deliveryTime: "08:00",
  deliveryMethods: ["sms", "email"],
  timezone: "America/New_York",
  isEnabled: true,
};

export const mockUserSettings: AdminUserSettingsResponse = {
  notifications: true,
  soundEffects: false,
};

export const mockUserFeedback: AdminUserFeedback[] = [
  {
    id: "fb-1",
    category: "general",
    message: "Great app! Loving the daily verse.",
    status: "open",
    createdAt: "2026-06-02T12:00:00.000Z",
    updatedAt: "2026-06-02T12:00:00.000Z",
  },
];

export const mockUserBadges: AdminUserBadgesListResponse = {
  items: [],
  totalEarned: 0,
  page: 1,
  pageSize: 20,
};

export const mockUserSavedVerses: AdminUserSavedVersesListResponse = {
  items: [
    {
      id: "verse-1",
      verseReference: "John 3:16",
      verseText: "For God so loved the world...",
      savedAt: "2026-06-01T00:00:00.000Z",
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

export const mockUserRoles = [
  {
    id: "ur-1",
    userId: "user-1",
    roleId: "role-user",
    roleName: "user",
    isActive: true,
    assignedBy: "admin",
    expiresAt: null,
  },
];

export const mockTimezones = {
  items: [
    {
      zoneName: "America/New_York",
      gmtOffset: -18000,
      gmtOffsetName: "UTC-05:00",
      abbreviation: "EST",
      tzName: "Eastern Standard Time",
    },
  ],
  pagination: {
    page: 1,
    limit: 20,
    total: 1,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  },
};
