import type { AdminSpiritFoodSummary } from "@/resources/admin-spirit-food/admin-spirit-food.types";

export const MOCK_ADMIN_USER_ID = "admin-user-1";
export const MOCK_CHECKER_USER_ID = "checker-user-1";

const baseTimestamps = {
  createdAt: "2026-06-01T08:00:00.000Z",
  updatedAt: "2026-06-01T08:00:00.000Z",
  approvedAt: null,
  canceledAt: null,
  deliveredAt: null,
  deletedAt: null,
  approvalComment: null,
};

export const mockSpiritFoodEntries: AdminSpiritFoodSummary[] = [
  {
    id: "sf-1",
    revisionId: 1,
    status: "InProgress",
    scheduledDate: "06-15-2026",
    verseReference: "John 3:16",
    bibleVersion: "NIV",
    concatenatedText: "For God so loved the world that he gave his one and only Son.",
    reflectionText: "God's love is unconditional.",
    makerUserId: MOCK_ADMIN_USER_ID,
    checkerUserId: null,
    makerUserName: "Admin User",
    checkerUserName: null,
    ...baseTimestamps,
  },
  {
    id: "sf-2",
    revisionId: 1,
    status: "InReview",
    scheduledDate: "06-20-2026",
    verseReference: "Psalm 23:1",
    bibleVersion: "ESV",
    concatenatedText: "The Lord is my shepherd; I shall not want.",
    reflectionText: "Trust in God's guidance.",
    makerUserId: "other-maker-1",
    checkerUserId: MOCK_ADMIN_USER_ID,
    makerUserName: "Jane Maker",
    checkerUserName: "Admin User",
    ...baseTimestamps,
  },
  {
    id: "sf-3",
    revisionId: 1,
    status: "Scheduled",
    scheduledDate: "07-01-2026",
    verseReference: "Romans 8:28",
    bibleVersion: "KJV",
    concatenatedText: "And we know that all things work together for good.",
    reflectionText: null,
    makerUserId: MOCK_ADMIN_USER_ID,
    checkerUserId: MOCK_CHECKER_USER_ID,
    makerUserName: "Admin User",
    checkerUserName: "Checker User",
    approvedAt: "2026-06-02T10:00:00.000Z",
    createdAt: "2026-06-01T08:00:00.000Z",
    updatedAt: "2026-06-02T10:00:00.000Z",
    canceledAt: null,
    deliveredAt: null,
    deletedAt: null,
    approvalComment: "Approved for scheduling",
  },
  {
    id: "sf-4",
    revisionId: 1,
    status: "PendingDelete",
    scheduledDate: "05-10-2026",
    verseReference: "Genesis 1:1",
    bibleVersion: "NIV",
    concatenatedText: "In the beginning God created the heavens and the earth.",
    reflectionText: "The foundation of faith.",
    makerUserId: "other-maker-2",
    checkerUserId: MOCK_ADMIN_USER_ID,
    makerUserName: "Bob Maker",
    checkerUserName: "Admin User",
    ...baseTimestamps,
  },
];

export const mockBibleVersions = {
  versions: [
    { code: "NIV", name: "New International Version", bibleId: "niv" },
    { code: "ESV", name: "English Standard Version", bibleId: "esv" },
    { code: "KJV", name: "King James Version", bibleId: "kjv" },
  ],
};

export const mockImportPreview = {
  uploadId: "upload-1",
  total: 2,
  valid: 2,
  invalid: 0,
};

export const mockImportReport = {
  uploadId: "upload-1",
  total: 2,
  valid: 2,
  invalid: 0,
  rows: [
    {
      rowNumber: 1,
      valid: true,
      errors: [],
      data: {
        scheduledDate: "08-01-2026",
        verseReference: "Matthew 5:3",
        bibleVersion: "NIV",
        verseText: "Blessed are the poor in spirit.",
        reflectionText: "Humility matters.",
      },
    },
    {
      rowNumber: 2,
      valid: true,
      errors: [],
      data: {
        scheduledDate: "08-02-2026",
        verseReference: "Matthew 5:4",
        bibleVersion: "NIV",
        verseText: "Blessed are those who mourn.",
        reflectionText: "Comfort in grief.",
      },
    },
  ],
};
