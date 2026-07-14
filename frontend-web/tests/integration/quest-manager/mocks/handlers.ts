import { http, HttpResponse } from "msw";
import { endpoints } from "@/constants/endpoints";
import type {
  AdminQuestDetail,
  AdminQuestStatus,
  AdminQuestSummary,
  StageDetail,
  StageSummary,
} from "@/resources/admin-quest/admin-quest.types";
import {
  mockQuestDetails,
  mockQuestStatusStats,
  mockQuestSummaries,
  mockStageDetails,
  mockStageSummaries,
} from "../fixtures/mock-data";

const API_BASE = "http://localhost:3000";

const envelope = <T>(data: T) => ({ success: true, data });

let quests: AdminQuestSummary[] = [...mockQuestSummaries];
let questDetails: Record<string, AdminQuestDetail> = { ...mockQuestDetails };
let stageSummaries: Record<string, StageSummary[]> = JSON.parse(JSON.stringify(mockStageSummaries));
let stageDetails: Record<string, StageDetail> = { ...mockStageDetails };

const recomputeStatusStats = () => {
  const counts: Record<AdminQuestStatus, number> = {
    Draft: 0,
    Published: 0,
    Archived: 0,
    Scheduled: 0,
  };

  quests.forEach((quest) => {
    counts[quest.status] += 1;
  });

  return (Object.keys(counts) as AdminQuestStatus[]).map((status) => ({
    status,
    count: counts[status],
  }));
};

export const resetQuestMockData = () => {
  quests = [...mockQuestSummaries];
  questDetails = { ...mockQuestDetails };
  stageSummaries = JSON.parse(JSON.stringify(mockStageSummaries));
  stageDetails = { ...mockStageDetails };
};

const filterQuests = (request: Request) => {
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q")?.toLowerCase();
  const sort = url.searchParams.get("sort") ?? "-createdAt";

  let filtered = quests.filter((quest) => {
    const matchesStatus = !status || quest.status === status;
    const matchesSearch =
      !q ||
      quest.title.toLowerCase().includes(q) ||
      quest.description.toLowerCase().includes(q) ||
      quest.tags.some((tag) => tag.toLowerCase().includes(q));

    return matchesStatus && matchesSearch;
  });

  filtered = [...filtered].sort((a, b) => {
    switch (sort) {
      case "createdAt":
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case "-createdAt":
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case "title":
        return a.title.localeCompare(b.title);
      case "-title":
        return b.title.localeCompare(a.title);
      default:
        return 0;
    }
  });

  return filtered;
};

const paginate = <T>(items: T[], request: Request) => {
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

const updateQuest = (id: string, updater: (quest: AdminQuestSummary) => AdminQuestSummary) => {
  const index = quests.findIndex((quest) => quest.id === id);
  if (index === -1) return null;

  quests[index] = updater(quests[index]);
  if (questDetails[id]) {
    questDetails[id] = {
      ...questDetails[id],
      ...quests[index],
      status: quests[index].status,
      publishAt: quests[index].publishAt,
      publishedAt: quests[index].publishedAt,
      archivedAt: quests[index].archivedAt,
      updatedAt: new Date().toISOString(),
    };
  }
  return quests[index];
};

export const emptyQuestListHandler = http.get(`${API_BASE}${endpoints.questsAdmin.getAll}`, () =>
  HttpResponse.json(envelope({ items: [], total: 0, page: 1, pageSize: 20 }))
);

/* ---- Error Override Handlers ---- */
export const errorQuestCreateHandler = http.post(`${API_BASE}${endpoints.questsAdmin.create}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorQuestUpdateHandler = http.put(`${API_BASE}${endpoints.questsAdmin.updateById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorQuestUpdateStatusHandler = http.patch(
  `${API_BASE}${endpoints.questsAdmin.updateStatusById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorQuestDeleteHandler = http.delete(`${API_BASE}${endpoints.questsAdmin.deleteById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const questManagerHandlers = [
  http.get(`${API_BASE}${endpoints.questsAdmin.getAll}`, ({ request }) => {
    const filtered = filterQuests(request);
    return HttpResponse.json(envelope(paginate(filtered, request)));
  }),

  http.get(`${API_BASE}${endpoints.questsAdmin.getStatsByStatus}`, () =>
    HttpResponse.json(envelope(recomputeStatusStats()))
  ),

  http.get(`${API_BASE}${endpoints.questsAdmin.getById(":id")}`, ({ params }) => {
    const detail = questDetails[params.id as string];
    return detail ? HttpResponse.json(envelope(detail)) : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  http.post(`${API_BASE}${endpoints.questsAdmin.create}`, async ({ request }) => {
    const body = (await request.json()) as AdminQuestDetail;
    const newQuest: AdminQuestSummary = {
      id: `quest-${quests.length + 1}`,
      title: body.title,
      description: body.description,
      status: "Draft",
      totalStages: 0,
      tags: body.tags ?? [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    quests = [newQuest, ...quests];
    questDetails[newQuest.id] = {
      ...body,
      id: newQuest.id,
      status: "Draft",
      createdAt: newQuest.createdAt,
      updatedAt: newQuest.updatedAt,
    };

    return HttpResponse.json(envelope(questDetails[newQuest.id]));
  }),

  http.put(`${API_BASE}${endpoints.questsAdmin.updateById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<AdminQuestDetail>;
    const updated = updateQuest(params.id as string, (quest) => ({
      ...quest,
      title: body.title ?? quest.title,
      description: body.description ?? quest.description,
      tags: body.tags ?? quest.tags,
      updatedAt: new Date().toISOString(),
    }));

    if (!updated || !questDetails[params.id as string]) {
      return HttpResponse.json({ message: "Not found" }, { status: 404 });
    }

    questDetails[params.id as string] = {
      ...questDetails[params.id as string],
      ...body,
      updatedAt: new Date().toISOString(),
    };

    return HttpResponse.json(envelope(questDetails[params.id as string]));
  }),

  http.patch(`${API_BASE}${endpoints.questsAdmin.updateStatusById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as { action: string; publishAt?: string };
    const id = params.id as string;

    const updated = updateQuest(id, (quest) => {
      switch (body.action) {
        case "Publish":
          return {
            ...quest,
            status: "Published" as const,
            publishedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        case "Archive":
          return {
            ...quest,
            status: "Archived" as const,
            archivedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        case "Schedule":
          return {
            ...quest,
            status: "Draft" as const,
            publishAt: body.publishAt,
            updatedAt: new Date().toISOString(),
          };
        case "Clone": {
          const cloneId = `quest-clone-${Date.now()}`;
          const clone: AdminQuestSummary = {
            ...quest,
            id: cloneId,
            title: `${quest.title} (Copy)`,
            status: "Draft",
            publishAt: undefined,
            publishedAt: undefined,
            archivedAt: undefined,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          quests = [clone, ...quests];
          questDetails[cloneId] = {
            ...questDetails[quest.id],
            ...clone,
          };
          return quest;
        }
        default:
          return quest;
      }
    });

    if (!updated) {
      return HttpResponse.json({ message: "Not found" }, { status: 404 });
    }

    return HttpResponse.json(envelope({ id, status: updated.status }));
  }),

  http.delete(`${API_BASE}${endpoints.questsAdmin.deleteById(":id")}`, ({ params }) => {
    const id = params.id as string;
    quests = quests.filter((quest) => quest.id !== id);
    delete questDetails[id];
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API_BASE}${endpoints.questsAdmin.stages.getAll(":questId")}`, ({ params, request }) => {
    const questId = params.questId as string;
    const items = stageSummaries[questId] ?? [];
    return HttpResponse.json(envelope(paginate(items, request)));
  }),

  http.get(`${API_BASE}${endpoints.questsAdmin.stages.getById(":questId", ":stageId")}`, ({ params }) => {
    const key = `${params.questId}:${params.stageId}`;
    const detail = stageDetails[key];
    return detail ? HttpResponse.json(envelope(detail)) : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  http.post(`${API_BASE}${endpoints.questsAdmin.stages.create(":questId")}`, async ({ params, request }) => {
    const questId = params.questId as string;
    const body = (await request.json()) as StageDetail;
    const stageId = `stage-${Date.now()}`;
    const summary: StageSummary = {
      id: stageId,
      order: body.order ?? (stageSummaries[questId]?.length ?? 0) + 1,
      title: body.title,
      description: body.description,
      tags: body.tags ?? [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    stageSummaries[questId] = [...(stageSummaries[questId] ?? []), summary];
    stageDetails[`${questId}:${stageId}`] = {
      ...body,
      id: stageId,
      questId,
      createdAt: summary.createdAt,
      updatedAt: summary.updatedAt,
    };

    updateQuest(questId, (quest) => ({
      ...quest,
      totalStages: (stageSummaries[questId] ?? []).length,
    }));

    return HttpResponse.json(envelope(stageDetails[`${questId}:${stageId}`]));
  }),

  http.put(
    `${API_BASE}${endpoints.questsAdmin.stages.updateById(":questId", ":stageId")}`,
    async ({ params, request }) => {
      const questId = params.questId as string;
      const stageId = params.stageId as string;
      const body = (await request.json()) as Partial<StageDetail>;
      const key = `${questId}:${stageId}`;

      if (!stageDetails[key]) {
        return HttpResponse.json({ message: "Not found" }, { status: 404 });
      }

      stageDetails[key] = {
        ...stageDetails[key],
        ...body,
        updatedAt: new Date().toISOString(),
      };

      stageSummaries[questId] = (stageSummaries[questId] ?? []).map((stage) =>
        stage.id === stageId
          ? {
              ...stage,
              title: body.title ?? stage.title,
              description: body.description ?? stage.description,
              tags: body.tags ?? stage.tags,
              updatedAt: new Date().toISOString(),
            }
          : stage
      );

      return HttpResponse.json(envelope(stageDetails[key]));
    }
  ),

  http.delete(`${API_BASE}${endpoints.questsAdmin.stages.deleteById(":questId", ":stageId")}`, ({ params }) => {
    const questId = params.questId as string;
    const stageId = params.stageId as string;

    stageSummaries[questId] = (stageSummaries[questId] ?? []).filter((stage) => stage.id !== stageId);
    delete stageDetails[`${questId}:${stageId}`];

    updateQuest(questId, (quest) => ({
      ...quest,
      totalStages: (stageSummaries[questId] ?? []).length,
    }));

    return new HttpResponse(null, { status: 204 });
  }),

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

  http.get(`${API_BASE}${endpoints.tagsAdmin.getAll}`, () =>
    HttpResponse.json(
      envelope({
        items: [
          { id: "tag-1", name: "faith", usageCount: 1 },
          { id: "tag-2", name: "beginner", usageCount: 1 },
        ],
        total: 2,
        page: 1,
        pageSize: 20,
      })
    )
  ),
];
