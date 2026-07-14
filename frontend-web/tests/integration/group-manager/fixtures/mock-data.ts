import type {
  AdminGroupListItem,
  AdminGroupDetail,
  AdminGroupStats,
  AdminGroupReport,
  AdminGroupAnnouncement,
  AdminGroupActivityLogEntry,
  AdminGroupMember,
  AdminGroupAssignment,
  AdminGroupLeaderboardEntry,
} from "@/resources/admin-group-management/admin-group-management.types";

export const mockGroups: AdminGroupListItem[] = [
  {
    id: "group-1",
    name: "Bible Explorers",
    description: "Exploring scriptures weekly.",
    iconPath: "church",
    type: "bible_study",
    privacy: "public",
    status: "active",
    memberCount: 15,
    activityScore: 80,
    totalQuizzes: 3,
    totalQuests: 2,
    lastActivityAt: "2026-06-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    leader: { id: "user-leader-1", name: "Pastor John", username: "pastorjohn" },
    reportsCount: 1,
  },
  {
    id: "group-2",
    name: "Youth Fellowship",
    description: "Friday night youth study.",
    iconPath: "youth",
    type: "youth_group",
    privacy: "private",
    status: "active",
    memberCount: 8,
    activityScore: 65,
    totalQuizzes: 1,
    totalQuests: 1,
    lastActivityAt: "2026-06-02T00:00:00.000Z",
    createdAt: "2026-01-02T00:00:00.000Z",
    leader: { id: "user-leader-2", name: "Sarah Connor", username: "sarahc" },
    reportsCount: 0,
  },
];

export const mockGroupDetails: Record<string, AdminGroupDetail> = {
  "group-1": {
    id: "group-1",
    name: "Bible Explorers",
    description: "Exploring scriptures weekly.",
    iconPath: "church",
    memberCount: 15,
    activityScore: 80,
    createdAt: "2026-01-01T00:00:00.000Z",
    type: "bible_study",
    privacy: "public",
    status: "active",
    totalQuizzes: 3,
    totalQuests: 2,
    reportsCount: 1,
    flaggedAnnouncementsCount: 0,
  },
  "group-2": {
    id: "group-2",
    name: "Youth Fellowship",
    description: "Friday night youth study.",
    iconPath: "youth",
    memberCount: 8,
    activityScore: 65,
    createdAt: "2026-01-02T00:00:00.000Z",
    type: "youth_group",
    privacy: "private",
    status: "active",
    totalQuizzes: 1,
    totalQuests: 1,
    reportsCount: 0,
    flaggedAnnouncementsCount: 0,
  },
};

export const mockGroupStats: AdminGroupStats = {
  totalGroups: 2,
  activeGroups: 2,
  suspendedGroups: 0,
  totalMembers: 23,
  avgActivityScore: 72,
  flaggedGroups: 0,
};

export const mockGroupReports: AdminGroupReport[] = [
  {
    id: "rep-1",
    title: "Inappropriate content",
    description: "Inappropriate language",
    status: "pending",
    reportedBy: { id: "user-alice", name: "Alice", username: "alice" },
    reportedAt: "2026-06-01T00:00:00.000Z",
    groupId: "group-1",
  },
];

export const mockGroupAnnouncements: AdminGroupAnnouncement[] = [
  {
    id: "ann-1",
    content: "Saturday Meeting Cancelled — We will resume next week.",
    views: 12,
    postedBy: { id: "user-leader-1", name: "Pastor John", username: "pastorjohn" },
    postedAt: "2026-06-02T00:00:00.000Z",
    isFlagged: false,
  },
];

export const mockGroupActivityLog: AdminGroupActivityLogEntry[] = [
  {
    type: "member",
    timestamp: "2026-06-03T00:00:00.000Z",
    actor: { name: "Bob Jenkins", username: "bob", role: "member" },
    metadata: { title: "Member Joined", description: "Bob joined the group" },
  },
  {
    type: "member",
    timestamp: "2026-06-04T00:00:00.000Z",
    actor: { name: "Pastor John", username: "pastorjohn", role: "leader" },
    metadata: { title: "Member Removed", description: "removed Bob Jenkins" },
  },
  {
    type: "member",
    timestamp: "2026-06-05T00:00:00.000Z",
    actor: { name: "Pastor John", username: "pastorjohn", role: "leader" },
    metadata: { title: "Member Banned", description: "banned Bob Jenkins" },
  },
  {
    type: "assignment",
    timestamp: "2026-06-06T00:00:00.000Z",
    actor: { name: "Pastor John", username: "pastorjohn", role: "leader" },
    metadata: { title: "Assignment Assigned", description: "Genesis Quest assigned" },
  },
  {
    type: "announcement",
    timestamp: "2026-06-07T00:00:00.000Z",
    actor: { name: "Pastor John", username: "pastorjohn", role: "leader" },
    metadata: { title: "Announcement Posted", description: "Meeting details updated" },
  },
  {
    type: "report",
    timestamp: "2026-06-08T00:00:00.000Z",
    actor: { name: "Pastor John", username: "pastorjohn", role: "leader" },
    metadata: { title: "Report Logged", description: "Inappropriate comment reported" },
  },
  {
    type: "group_update" as any,
    timestamp: "2026-06-09T00:00:00.000Z",
    actor: { name: "Pastor John", username: "pastorjohn", role: "leader" },
    metadata: { title: "Group Settings Updated", description: "Name changed to Bible Explorers" },
  },
];

export const mockGroupMembers: AdminGroupMember[] = [
  {
    id: "mem-1",
    name: "Pastor John",
    username: "pastorjohn",
    role: "leader",
    status: "active",
    joinedAt: "2026-01-01T00:00:00.000Z",
    myBibleIQ: 500,
    assignmentsCompleted: 12,
  },
  {
    id: "mem-2",
    name: "Bob Jenkins",
    username: "bob",
    role: "member",
    status: "active",
    joinedAt: "2026-06-03T00:00:00.000Z",
    myBibleIQ: 250,
    assignmentsCompleted: 4,
  },
];

export const mockGroupAssignments: AdminGroupAssignment[] = [
  {
    id: "assign-1",
    title: "Genesis Quest",
    type: "Quest",
    status: "in_progress",
    dueDate: "2026-06-30T00:00:00.000Z",
    progress: { completed: 5, total: 15, percentage: 33 },
    avgScore: 85,
    createdAt: "2026-06-01T00:00:00.000Z",
  },
];

export const mockGroupLeaderboard: AdminGroupLeaderboardEntry[] = [
  {
    rank: 1,
    userId: "user-leader-1",
    name: "Pastor John",
    username: "pastorjohn",
    role: "leader",
    score: 500,
  },
  {
    rank: 2,
    userId: "mem-2",
    name: "Bob Jenkins",
    username: "bob",
    role: "member",
    score: 250,
  },
];
