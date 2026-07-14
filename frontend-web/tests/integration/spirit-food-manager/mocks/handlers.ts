import { http, HttpResponse } from "msw";
import { endpoints } from "@/constants/endpoints";
import type { AdminSpiritFoodSummary } from "@/resources/admin-spirit-food/admin-spirit-food.types";
import {
  mockSpiritFoodEntries,
  mockBibleVersions,
  mockImportPreview,
  mockImportReport,
  MOCK_ADMIN_USER_ID,
} from "../fixtures/mock-data";

const API_BASE = "http://localhost:3000";

const envelope = <T>(data: T) => ({ success: true, data });

let entries: AdminSpiritFoodSummary[] = [...mockSpiritFoodEntries];

export const resetSpiritFoodMockEntries = () => {
  entries = [...mockSpiritFoodEntries];
};

const filterEntries = (request: Request) => {
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q")?.toLowerCase();

  return entries.filter((entry) => {
    const matchesStatus = !status || entry.status === status;
    const matchesSearch =
      !q ||
      entry.verseReference.toLowerCase().includes(q) ||
      entry.bibleVersion.toLowerCase().includes(q) ||
      entry.makerUserName?.toLowerCase().includes(q) ||
      entry.checkerUserName?.toLowerCase().includes(q) ||
      entry.concatenatedText.toLowerCase().includes(q);

    return matchesStatus && matchesSearch;
  });
};

const paginate = (items: AdminSpiritFoodSummary[], request: Request) => {
  const url = new URL(request.url);
  const page = Number(url.searchParams.get("page") ?? 1);
  const pageSize = Number(url.searchParams.get("pageSize") ?? 20);
  const start = (page - 1) * pageSize;

  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
    page,
    pageSize,
  };
};

const updateEntry = (id: string, updater: (entry: AdminSpiritFoodSummary) => AdminSpiritFoodSummary) => {
  const index = entries.findIndex((entry) => entry.id === id);
  if (index === -1) return null;

  entries[index] = updater(entries[index]);
  return entries[index];
};

export const emptySpiritFoodListHandler = http.get(`${API_BASE}${endpoints.spiritFoodAdmin.getAll}`, () =>
  HttpResponse.json(envelope({ items: [], total: 0, page: 1, pageSize: 20 }))
);

/* ---- Error Override Handlers ---- */
export const errorCreateHandler = http.post(`${API_BASE}${endpoints.spiritFoodAdmin.create}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorUpdateHandler = http.put(`${API_BASE}${endpoints.spiritFoodAdmin.updateById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorSubmitHandler = http.post(`${API_BASE}${endpoints.spiritFoodAdmin.submitById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorApproveHandler = http.post(`${API_BASE}${endpoints.spiritFoodAdmin.approveById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorCancelHandler = http.post(`${API_BASE}${endpoints.spiritFoodAdmin.cancelById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorRequestDeleteHandler = http.post(
  `${API_BASE}${endpoints.spiritFoodAdmin.requestDeleteById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorApproveDeleteHandler = http.post(
  `${API_BASE}${endpoints.spiritFoodAdmin.approveDeleteById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorCancelDeleteHandler = http.post(
  `${API_BASE}${endpoints.spiritFoodAdmin.cancelDeleteById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const spiritFoodManagerHandlers = [
  http.get(`${API_BASE}${endpoints.spiritFoodAdmin.getAll}`, ({ request }) => {
    const filtered = filterEntries(request);
    return HttpResponse.json(envelope(paginate(filtered, request)));
  }),

  http.get(`${API_BASE}${endpoints.spiritFoodAdmin.getStats}`, () =>
    HttpResponse.json(
      envelope({ total: entries.length, inProgress: 1, inReview: 1, scheduled: 1, delivered: 0, pendingDelete: 1 })
    )
  ),

  http.get(`${API_BASE}${endpoints.spiritFoodAdmin.getById(":id")}`, ({ params }) => {
    const entry = entries.find((e) => e.id === params.id);
    return entry ? HttpResponse.json(envelope(entry)) : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  http.get(`${API_BASE}${endpoints.config.getAvailableBibleVersions}`, () => HttpResponse.json(mockBibleVersions)),

  http.get(`${API_BASE}${endpoints.bibleSearch.searchBible}`, () =>
    HttpResponse.json({
      results: [
        {
          chunkId: "chunk-1",
          reference: "John 3:16",
          content: "For God so loved the world that he gave his one and only Son.",
          bookId: "john",
          chapterNumber: "3",
          verseCount: 1,
        },
      ],
    })
  ),

  http.post(`${API_BASE}${endpoints.spiritFoodAdmin.create}`, async ({ request }) => {
    const body = (await request.json()) as {
      scheduledDate: string;
      verseReference: string;
      bibleVersion: string;
      verseText: string;
      reflectionText?: string;
    };

    const newEntry: AdminSpiritFoodSummary = {
      id: `sf-${entries.length + 1}`,
      revisionId: 1,
      status: "InProgress",
      scheduledDate: body.scheduledDate,
      verseReference: body.verseReference,
      bibleVersion: body.bibleVersion,
      concatenatedText: body.verseText,
      reflectionText: body.reflectionText ?? null,
      makerUserId: MOCK_ADMIN_USER_ID,
      checkerUserId: null,
      makerUserName: "Admin User",
      checkerUserName: null,
      approvalComment: null,
      approvedAt: null,
      canceledAt: null,
      deliveredAt: null,
      deletedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    entries = [newEntry, ...entries];
    return HttpResponse.json(envelope(newEntry));
  }),

  http.post(`${API_BASE}${endpoints.spiritFoodAdmin.submitAndCreate}`, async ({ request }) => {
    const body = (await request.json()) as {
      scheduledDate: string;
      verseReference: string;
      bibleVersion: string;
      verseText: string;
      reflectionText?: string;
    };

    const newEntry: AdminSpiritFoodSummary = {
      id: `sf-${entries.length + 1}`,
      revisionId: 1,
      status: "InReview",
      scheduledDate: body.scheduledDate,
      verseReference: body.verseReference,
      bibleVersion: body.bibleVersion,
      concatenatedText: body.verseText,
      reflectionText: body.reflectionText ?? null,
      makerUserId: MOCK_ADMIN_USER_ID,
      checkerUserId: null,
      makerUserName: "Admin User",
      checkerUserName: null,
      approvalComment: null,
      approvedAt: null,
      canceledAt: null,
      deliveredAt: null,
      deletedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    entries = [newEntry, ...entries];
    return HttpResponse.json(envelope(newEntry));
  }),

  http.put(`${API_BASE}${endpoints.spiritFoodAdmin.updateById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<AdminSpiritFoodSummary>;
    const updated = updateEntry(params.id as string, (entry) => ({
      ...entry,
      ...body,
      updatedAt: new Date().toISOString(),
    }));

    if (!updated) {
      return HttpResponse.json({ message: "Not found" }, { status: 404 });
    }

    return HttpResponse.json(envelope(updated));
  }),

  http.post(`${API_BASE}${endpoints.spiritFoodAdmin.submitById(":id")}`, ({ params }) => {
    const updated = updateEntry(params.id as string, (entry) => ({
      ...entry,
      status: "InReview" as const,
      updatedAt: new Date().toISOString(),
    }));

    return updated
      ? HttpResponse.json(envelope(updated))
      : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  http.post(`${API_BASE}${endpoints.spiritFoodAdmin.approveById(":id")}`, async ({ params, request }) => {
    await request.json();
    const updated = updateEntry(params.id as string, (entry) => ({
      ...entry,
      status: "Scheduled" as const,
      approvedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    return updated
      ? HttpResponse.json(envelope(updated))
      : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  http.post(`${API_BASE}${endpoints.spiritFoodAdmin.cancelById(":id")}`, async ({ params, request }) => {
    await request.json();
    const updated = updateEntry(params.id as string, (entry) => ({
      ...entry,
      status: "InProgress" as const,
      updatedAt: new Date().toISOString(),
    }));

    return updated
      ? HttpResponse.json(envelope(updated))
      : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  http.post(`${API_BASE}${endpoints.spiritFoodAdmin.requestDeleteById(":id")}`, async ({ params, request }) => {
    await request.json();
    const updated = updateEntry(params.id as string, (entry) => ({
      ...entry,
      status: "PendingDelete" as const,
      updatedAt: new Date().toISOString(),
    }));

    return updated
      ? HttpResponse.json(envelope(updated))
      : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  http.post(`${API_BASE}${endpoints.spiritFoodAdmin.approveDeleteById(":id")}`, async ({ params, request }) => {
    await request.json();
    const updated = updateEntry(params.id as string, (entry) => ({
      ...entry,
      status: "Deleted" as const,
      deletedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    return updated
      ? HttpResponse.json(envelope(updated))
      : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  http.post(`${API_BASE}${endpoints.spiritFoodAdmin.cancelDeleteById(":id")}`, async ({ params, request }) => {
    await request.json();
    const updated = updateEntry(params.id as string, (entry) => ({
      ...entry,
      status: "InProgress" as const,
      updatedAt: new Date().toISOString(),
    }));

    return updated
      ? HttpResponse.json(envelope(updated))
      : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  http.delete(`${API_BASE}${endpoints.spiritFoodAdmin.forceDeleteById(":id")}`, ({ params }) => {
    const id = params.id as string;
    const index = entries.findIndex((entry) => entry.id === id);
    if (index === -1) {
      return HttpResponse.json({ message: "Not found" }, { status: 404 });
    }
    entries = entries.filter((entry) => entry.id !== id);
    return HttpResponse.json(envelope({ success: true }));
  }),

  http.post(`${API_BASE}${endpoints.spiritFoodAdmin.getImportPreview}`, () => HttpResponse.json(mockImportPreview)),

  http.post(`${API_BASE}${endpoints.spiritFoodAdmin.commitImport}`, () =>
    HttpResponse.json({
      uploadId: mockImportPreview.uploadId,
      total: 2,
      success: 2,
      failed: 0,
    })
  ),

  http.get(`${API_BASE}${endpoints.spiritFoodAdmin.getImportReport}`, () => HttpResponse.json(mockImportReport)),
];
