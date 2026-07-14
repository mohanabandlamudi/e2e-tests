import { http, HttpResponse } from "msw";
import { endpoints } from "@/constants/endpoints";
import type { AdminQuestionSummary, AdminQuestionDetail } from "@/resources/admin-question/admin-question.types";
import type { AdminMediaSummary, AdminMediaDetail } from "@/resources/admin-media/admin-media.types";
import type { AdminFlashcardSummary, AdminFlashcardDetail } from "@/resources/admin-flashcard/admin-flashcard.types";
import type {
  AdminFlashcardGroupSummary,
  AdminFlashcardGroupDetail,
} from "@/resources/admin-flashcard-group/admin-flashcard-group.types";
import type { AdminBadgeSummary, AdminBadgeDetail } from "@/resources/admin-badge/admin-badge.types";
import type { AdminTagSummary } from "@/resources/admin-tag/admin-tag.types";
import {
  mockQuestions,
  mockQuestionDetail,
  mockMediaItems,
  mockMediaDetail,
  mockFlashcards,
  mockFlashcardDetail,
  mockFlashcardGroups,
  mockFlashcardGroupDetail,
  mockBadges,
  mockBadgeDetail,
  mockTags,
  mockTagCategories,
} from "../fixtures/mock-data";

const API_BASE = "http://localhost:3000";

const envelope = <T>(data: T) => ({ success: true, data });

const cloneMockData = () => ({
  questions: structuredClone(mockQuestions),
  questionDetails: structuredClone(mockQuestionDetail),
  mediaItems: structuredClone(mockMediaItems),
  mediaDetails: structuredClone(mockMediaDetail),
  flashcards: structuredClone(mockFlashcards),
  flashcardDetails: structuredClone(mockFlashcardDetail),
  flashcardGroups: structuredClone(mockFlashcardGroups),
  flashcardGroupDetails: structuredClone(mockFlashcardGroupDetail),
  badges: structuredClone(mockBadges),
  badgeDetails: structuredClone(mockBadgeDetail),
  tags: structuredClone(mockTags),
});

let {
  questions,
  questionDetails,
  mediaItems,
  mediaDetails,
  flashcards,
  flashcardDetails,
  flashcardGroups,
  flashcardGroupDetails,
  badges,
  badgeDetails,
  tags,
} = cloneMockData();

export const resetMediaMockData = () => {
  ({
    questions,
    questionDetails,
    mediaItems,
    mediaDetails,
    flashcards,
    flashcardDetails,
    flashcardGroups,
    flashcardGroupDetails,
    badges,
    badgeDetails,
    tags,
  } = cloneMockData());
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

const filterByStatus = <T extends { status: string }>(items: T[], request: Request) => {
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  return status ? items.filter((item) => item.status === status) : items;
};

const mapQuestionStatusAction = (action: string): AdminQuestionSummary["status"] => {
  switch (action) {
    case "Publish":
      return "Published";
    case "Archive":
      return "Archived";
    default:
      return "Draft";
  }
};

const mapMediaStatusAction = (action: string): AdminMediaSummary["status"] => {
  switch (action) {
    case "Publish":
      return "Published";
    case "Archive":
      return "Archived";
    default:
      return "Draft";
  }
};

const mapFlashcardStatusAction = (action: string): AdminFlashcardSummary["status"] => {
  switch (action) {
    case "Publish":
      return "Published";
    case "Archive":
      return "Archived";
    default:
      return "Draft";
  }
};

const mapFlashcardGroupStatusAction = (action: string): AdminFlashcardGroupSummary["status"] => {
  switch (action) {
    case "Publish":
      return "Published";
    case "Archive":
      return "Archived";
    default:
      return "Draft";
  }
};

const mapBadgeStatusAction = (action: string): AdminBadgeSummary["status"] => {
  switch (action) {
    case "Publish":
      return "Published";
    case "Archive":
      return "Archived";
    default:
      return "Draft";
  }
};

/* ---- Error Override Handlers ---- */
export const errorQuestionCreateHandler = http.post(`${API_BASE}${endpoints.questionsAdmin.create}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorQuestionUpdateHandler = http.put(`${API_BASE}${endpoints.questionsAdmin.updateById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorQuestionUpdateStatusHandler = http.patch(
  `${API_BASE}${endpoints.questionsAdmin.updateStatusById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorQuestionDeleteHandler = http.delete(`${API_BASE}${endpoints.questionsAdmin.deleteById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorMediaCreateHandler = http.post(`${API_BASE}${endpoints.mediaAdmin.create}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorMediaUpdateHandler = http.put(`${API_BASE}${endpoints.mediaAdmin.updateById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorMediaUpdateStatusHandler = http.patch(
  `${API_BASE}${endpoints.mediaAdmin.updateStatusById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorMediaDeleteHandler = http.delete(`${API_BASE}${endpoints.mediaAdmin.deleteById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorFlashcardCreateHandler = http.post(`${API_BASE}${endpoints.flashcardAdmin.create}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorFlashcardUpdateHandler = http.put(`${API_BASE}${endpoints.flashcardAdmin.updateById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorFlashcardUpdateStatusHandler = http.patch(
  `${API_BASE}${endpoints.flashcardAdmin.updateStatusById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorFlashcardDeleteHandler = http.delete(`${API_BASE}${endpoints.flashcardAdmin.deleteById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorFlashcardGroupCreateHandler = http.post(`${API_BASE}${endpoints.flashcardGroupAdmin.create}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorFlashcardGroupUpdateHandler = http.put(
  `${API_BASE}${endpoints.flashcardGroupAdmin.updateById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorFlashcardGroupUpdateStatusHandler = http.patch(
  `${API_BASE}${endpoints.flashcardGroupAdmin.updateStatusById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorFlashcardGroupDeleteHandler = http.delete(
  `${API_BASE}${endpoints.flashcardGroupAdmin.deleteById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorBadgeCreateHandler = http.post(`${API_BASE}${endpoints.badgesAdmin.create}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorBadgeUpdateHandler = http.put(`${API_BASE}${endpoints.badgesAdmin.updateById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorBadgeUpdateStatusHandler = http.patch(
  `${API_BASE}${endpoints.badgesAdmin.changeStatusById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorBadgeDeleteHandler = http.delete(`${API_BASE}${endpoints.badgesAdmin.deleteById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorTagCreateHandler = http.post(`${API_BASE}${endpoints.tagsAdmin.create}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorTagUpdateHandler = http.put(`${API_BASE}${endpoints.tagsAdmin.updateById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorTagDeleteHandler = http.delete(`${API_BASE}${endpoints.tagsAdmin.deleteById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const mediaManagerHandlers = [
  // --- QUESTIONS ---
  http.get(`${API_BASE}${endpoints.questionsAdmin.getAll}`, ({ request }) =>
    HttpResponse.json(envelope(paginate(questions, request)))
  ),
  http.get(`${API_BASE}${endpoints.questionsAdmin.getStats}`, () =>
    HttpResponse.json(
      envelope([
        { type: "MCQ", count: 1 },
        { type: "TRUE_FALSE", count: 1 },
      ])
    )
  ),
  http.get(`${API_BASE}${endpoints.questionsAdmin.getStatsByStatus}`, () =>
    HttpResponse.json(
      envelope([
        { status: "Published", count: 1 },
        { status: "Draft", count: 1 },
      ])
    )
  ),
  http.get(`${API_BASE}${endpoints.questionsAdmin.getById(":id")}`, ({ params }) => {
    const detail = questionDetails[params.id as string];
    return detail ? HttpResponse.json(envelope(detail)) : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.post(`${API_BASE}${endpoints.questionsAdmin.create}`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const newQuestion: AdminQuestionSummary = {
      id: `question-${Date.now()}`,
      questionText: String(body.questionText ?? ""),
      type: body.type as AdminQuestionSummary["type"],
      status: "Draft",
      tags: (body.tags as string[]) ?? [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const newDetail: AdminQuestionDetail = {
      ...newQuestion,
      shuffle: false,
      mcq: body.type === "MCQ" ? { options: [], multiSelect: false } : null,
      trueFalse: body.type === "TRUE_FALSE" ? { isCorrect: true } : null,
      matching: null,
      fillBlank: null,
      oneWord: null,
      order: null,
    };
    questions.push(newQuestion);
    questionDetails[newQuestion.id] = newDetail;
    return HttpResponse.json(envelope(newDetail));
  }),
  http.put(`${API_BASE}${endpoints.questionsAdmin.updateById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<AdminQuestionDetail>;
    const id = params.id as string;
    if (questionDetails[id]) {
      questionDetails[id] = { ...questionDetails[id], ...body, updatedAt: new Date().toISOString() };
      const idx = questions.findIndex((q) => q.id === id);
      if (idx !== -1) {
        questions[idx] = {
          ...questions[idx],
          questionText: body.questionText ?? questions[idx].questionText,
          type: body.type ?? questions[idx].type,
          tags: body.tags ?? questions[idx].tags,
          updatedAt: new Date().toISOString(),
        };
      }
      return HttpResponse.json(envelope(questionDetails[id]));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.patch(`${API_BASE}${endpoints.questionsAdmin.updateStatusById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as { action: string };
    const id = params.id as string;
    const newStatus = mapQuestionStatusAction(body.action);
    if (questionDetails[id]) {
      questionDetails[id].status = newStatus;
      const idx = questions.findIndex((q) => q.id === id);
      if (idx !== -1) {
        questions[idx].status = newStatus;
      }
      return HttpResponse.json(envelope({ id, status: newStatus }));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.delete(`${API_BASE}${endpoints.questionsAdmin.deleteById(":id")}`, ({ params }) => {
    const id = params.id as string;
    questions = questions.filter((q) => q.id !== id);
    delete questionDetails[id];
    return new HttpResponse(null, { status: 204 });
  }),

  // --- MEDIA LIBRARY ---
  http.get(`${API_BASE}${endpoints.mediaAdmin.getAll}`, ({ request }) =>
    HttpResponse.json(envelope(paginate(filterByStatus(mediaItems, request), request)))
  ),
  http.get(`${API_BASE}${endpoints.mediaAdmin.getStats}`, () =>
    HttpResponse.json(
      envelope([
        { type: "IMAGE", count: 1 },
        { type: "AUDIO", count: 1 },
      ])
    )
  ),
  http.get(`${API_BASE}${endpoints.mediaAdmin.getById(":id")}`, ({ params }) => {
    const detail = mediaDetails[params.id as string];
    return detail ? HttpResponse.json(envelope(detail)) : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.post(`${API_BASE}${endpoints.mediaAdmin.create}`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const newMedia: AdminMediaSummary = {
      id: `media-${Date.now()}`,
      title: String(body.title ?? ""),
      type: body.type as AdminMediaSummary["type"],
      status: "Draft",
      url: "https://example.com/uploaded.jpg",
      sizeBytes: 1000,
      tags: (body.tags as string[]) ?? [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mediaItems.push(newMedia);
    mediaDetails[newMedia.id] = newMedia;
    return HttpResponse.json(envelope(newMedia));
  }),
  http.put(`${API_BASE}${endpoints.mediaAdmin.updateById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<AdminMediaDetail>;
    const id = params.id as string;
    if (mediaDetails[id]) {
      mediaDetails[id] = { ...mediaDetails[id], ...body, updatedAt: new Date().toISOString() };
      const idx = mediaItems.findIndex((m) => m.id === id);
      if (idx !== -1) {
        mediaItems[idx] = { ...mediaItems[idx], ...body, updatedAt: new Date().toISOString() };
      }
      return HttpResponse.json(envelope(mediaDetails[id]));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.patch(`${API_BASE}${endpoints.mediaAdmin.updateStatusById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as { action: string };
    const id = params.id as string;
    const newStatus = mapMediaStatusAction(body.action);
    if (mediaDetails[id]) {
      mediaDetails[id].status = newStatus;
      const idx = mediaItems.findIndex((m) => m.id === id);
      if (idx !== -1) {
        mediaItems[idx].status = newStatus;
      }
      return HttpResponse.json(envelope({ id, status: newStatus }));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.delete(`${API_BASE}${endpoints.mediaAdmin.deleteById(":id")}`, ({ params }) => {
    const id = params.id as string;
    mediaItems = mediaItems.filter((m) => m.id !== id);
    delete mediaDetails[id];
    return new HttpResponse(null, { status: 204 });
  }),

  // --- FLASH CARDS ---
  http.get(`${API_BASE}${endpoints.flashcardAdmin.getAll}`, ({ request }) =>
    HttpResponse.json(envelope(paginate(filterByStatus(flashcards, request), request)))
  ),
  http.get(`${API_BASE}${endpoints.flashcardAdmin.getStatsTotal}`, () =>
    HttpResponse.json(envelope(flashcards.length))
  ),
  http.get(`${API_BASE}${endpoints.flashcardAdmin.getStatsStatus}`, () =>
    HttpResponse.json(
      envelope([
        { status: "Published", count: 1 },
        { status: "Draft", count: 1 },
      ])
    )
  ),
  http.get(`${API_BASE}${endpoints.flashcardAdmin.getById(":id")}`, ({ params }) => {
    const detail = flashcardDetails[params.id as string];
    return detail ? HttpResponse.json(envelope(detail)) : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.post(`${API_BASE}${endpoints.flashcardAdmin.create}`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const newCard: AdminFlashcardSummary = {
      id: `card-${Date.now()}`,
      word: String(body.word ?? ""),
      definition: String(body.definition ?? ""),
      reference: body.reference ? String(body.reference) : undefined,
      status: "Draft",
      tags: (body.tags as string[]) ?? [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    flashcards.push(newCard);
    flashcardDetails[newCard.id] = newCard;
    return HttpResponse.json(envelope(newCard));
  }),
  http.put(`${API_BASE}${endpoints.flashcardAdmin.updateById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<AdminFlashcardDetail>;
    const id = params.id as string;
    if (flashcardDetails[id]) {
      flashcardDetails[id] = { ...flashcardDetails[id], ...body, updatedAt: new Date().toISOString() };
      const idx = flashcards.findIndex((f) => f.id === id);
      if (idx !== -1) {
        flashcards[idx] = { ...flashcards[idx], ...body, updatedAt: new Date().toISOString() };
      }
      return HttpResponse.json(envelope(flashcardDetails[id]));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.patch(`${API_BASE}${endpoints.flashcardAdmin.updateStatusById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as { action: string };
    const id = params.id as string;
    const newStatus = mapFlashcardStatusAction(body.action);
    if (flashcardDetails[id]) {
      flashcardDetails[id].status = newStatus;
      const idx = flashcards.findIndex((f) => f.id === id);
      if (idx !== -1) {
        flashcards[idx].status = newStatus;
      }
      return HttpResponse.json(envelope({ id, status: newStatus }));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.delete(`${API_BASE}${endpoints.flashcardAdmin.deleteById(":id")}`, ({ params }) => {
    const id = params.id as string;
    flashcards = flashcards.filter((f) => f.id !== id);
    delete flashcardDetails[id];
    return new HttpResponse(null, { status: 204 });
  }),

  // --- FLASHCARD GROUPS ---
  http.get(`${API_BASE}${endpoints.flashcardGroupAdmin.getAll}`, ({ request }) =>
    HttpResponse.json(envelope(paginate(filterByStatus(flashcardGroups, request), request)))
  ),
  http.get(`${API_BASE}${endpoints.flashcardGroupAdmin.getStatsTotal}`, () =>
    HttpResponse.json(envelope(flashcardGroups.length))
  ),
  http.get(`${API_BASE}${endpoints.flashcardGroupAdmin.getStatsStatus}`, () =>
    HttpResponse.json(
      envelope([
        { status: "Published", count: 1 },
        { status: "Draft", count: 1 },
      ])
    )
  ),
  http.get(`${API_BASE}${endpoints.flashcardGroupAdmin.getById(":id")}`, ({ params }) => {
    const detail = flashcardGroupDetails[params.id as string];
    return detail ? HttpResponse.json(envelope(detail)) : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.post(`${API_BASE}${endpoints.flashcardGroupAdmin.create}`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const newGroup: AdminFlashcardGroupSummary = {
      id: `fcg-${Date.now()}`,
      name: String(body.name ?? ""),
      description: body.description ? String(body.description) : undefined,
      status: "Draft",
      tags: (body.tags as string[]) ?? [],
      flashcardCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    flashcardGroups.push(newGroup);
    flashcardGroupDetails[newGroup.id] = { ...newGroup, flashcards: [] };
    return HttpResponse.json(envelope(flashcardGroupDetails[newGroup.id]));
  }),
  http.put(`${API_BASE}${endpoints.flashcardGroupAdmin.updateById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<AdminFlashcardGroupDetail>;
    const id = params.id as string;
    if (flashcardGroupDetails[id]) {
      flashcardGroupDetails[id] = { ...flashcardGroupDetails[id], ...body, updatedAt: new Date().toISOString() };
      const idx = flashcardGroups.findIndex((g) => g.id === id);
      if (idx !== -1) {
        flashcardGroups[idx] = { ...flashcardGroups[idx], ...body, updatedAt: new Date().toISOString() };
      }
      return HttpResponse.json(envelope(flashcardGroupDetails[id]));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.patch(`${API_BASE}${endpoints.flashcardGroupAdmin.updateStatusById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as { action: string };
    const id = params.id as string;
    const newStatus = mapFlashcardGroupStatusAction(body.action);
    if (flashcardGroupDetails[id]) {
      flashcardGroupDetails[id].status = newStatus;
      const idx = flashcardGroups.findIndex((g) => g.id === id);
      if (idx !== -1) {
        flashcardGroups[idx].status = newStatus;
      }
      return HttpResponse.json(envelope({ id, status: newStatus }));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.delete(`${API_BASE}${endpoints.flashcardGroupAdmin.deleteById(":id")}`, ({ params }) => {
    const id = params.id as string;
    flashcardGroups = flashcardGroups.filter((g) => g.id !== id);
    delete flashcardGroupDetails[id];
    return new HttpResponse(null, { status: 204 });
  }),

  // --- BADGES ---
  http.get(`${API_BASE}${endpoints.badgesAdmin.getAll}`, ({ request }) =>
    HttpResponse.json(envelope(paginate(filterByStatus(badges, request), request)))
  ),
  http.get(`${API_BASE}${endpoints.badgesAdmin.getStats}`, () =>
    HttpResponse.json(
      envelope([
        { status: "Published", count: 1 },
        { status: "Draft", count: 1 },
      ])
    )
  ),
  http.get(`${API_BASE}${endpoints.badgesAdmin.getById(":id")}`, ({ params }) => {
    const detail = badgeDetails[params.id as string];
    return detail ? HttpResponse.json(envelope(detail)) : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.post(`${API_BASE}${endpoints.badgesAdmin.create}`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const newBadge: AdminBadgeSummary = {
      id: `badge-${Date.now()}`,
      name: String(body.name ?? ""),
      description: String(body.description ?? ""),
      rarity: body.rarity as AdminBadgeSummary["rarity"],
      category: body.category as AdminBadgeSummary["category"],
      assignmentType: (body.assignmentType as AdminBadgeSummary["assignmentType"]) ?? "Manual",
      status: "Draft",
      iconUrl: "https://example.com/badge.png",
      tags: (body.tags as string[]) ?? [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    badges.push(newBadge);
    badgeDetails[newBadge.id] = {
      ...newBadge,
      triggerConfig: badgeDetails["badge-1"]?.triggerConfig ?? {
        triggerType: "CountBased",
        metric: { type: "TotalQuizzes" },
        operator: "GreaterThanOrEqual",
        threshold: 1,
      },
    };
    return HttpResponse.json(envelope(badgeDetails[newBadge.id]));
  }),
  http.put(`${API_BASE}${endpoints.badgesAdmin.updateById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<AdminBadgeDetail>;
    const id = params.id as string;
    if (badgeDetails[id]) {
      badgeDetails[id] = { ...badgeDetails[id], ...body, updatedAt: new Date().toISOString() };
      const idx = badges.findIndex((b) => b.id === id);
      if (idx !== -1) {
        badges[idx] = { ...badges[idx], ...body, updatedAt: new Date().toISOString() };
      }
      return HttpResponse.json(envelope(badgeDetails[id]));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.patch(`${API_BASE}${endpoints.badgesAdmin.changeStatusById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as { action: string };
    const id = params.id as string;
    const newStatus = mapBadgeStatusAction(body.action);
    if (badgeDetails[id]) {
      badgeDetails[id].status = newStatus;
      const idx = badges.findIndex((b) => b.id === id);
      if (idx !== -1) {
        badges[idx].status = newStatus;
      }
      return HttpResponse.json(envelope({ id, status: newStatus }));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.delete(`${API_BASE}${endpoints.badgesAdmin.deleteById(":id")}`, ({ params }) => {
    const id = params.id as string;
    badges = badges.filter((b) => b.id !== id);
    delete badgeDetails[id];
    return new HttpResponse(null, { status: 204 });
  }),

  // --- TAGS ---
  http.get(`${API_BASE}${endpoints.tagsAdmin.getAll}`, ({ request }) =>
    HttpResponse.json(envelope(paginate(tags, request)))
  ),
  http.get(`${API_BASE}${endpoints.tagsAdmin.getStats}`, () =>
    HttpResponse.json(
      envelope({
        totalTags: tags.length,
        totalCategories: mockTagCategories.length,
        totalUsage: tags.reduce((sum, tag) => sum + tag.usageCount, 0),
        averageUsage: tags.length ? tags.reduce((sum, tag) => sum + tag.usageCount, 0) / tags.length : 0,
      })
    )
  ),
  http.get(`${API_BASE}${endpoints.tagsAdmin.categories.getAll}`, () => HttpResponse.json(envelope(mockTagCategories))),
  http.post(`${API_BASE}${endpoints.tagsAdmin.create}`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const category = mockTagCategories.find((item) => item.id === body.categoryId) ?? mockTagCategories[0];
    const newTag: AdminTagSummary = {
      id: `tag-${Date.now()}`,
      name: String(body.name ?? ""),
      categoryId: category.id,
      categoryName: category.name,
      categoryColor: category.color,
      description: body.description ? String(body.description) : null,
      usageCount: 0,
      createdAt: new Date().toISOString(),
      createdBy: "admin",
    };
    tags.push(newTag);
    return HttpResponse.json(envelope(newTag));
  }),
  http.put(`${API_BASE}${endpoints.tagsAdmin.updateById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const id = params.id as string;
    const idx = tags.findIndex((t) => t.id === id);
    if (idx !== -1) {
      const category = body.categoryId ? mockTagCategories.find((item) => item.id === body.categoryId) : undefined;
      tags[idx] = {
        ...tags[idx],
        name: body.name ? String(body.name) : tags[idx].name,
        categoryId: category?.id ?? tags[idx].categoryId,
        categoryName: category?.name ?? tags[idx].categoryName,
        categoryColor: category?.color ?? tags[idx].categoryColor,
        description: body.description !== undefined ? String(body.description) : tags[idx].description,
      };
      return HttpResponse.json(envelope(tags[idx]));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.delete(`${API_BASE}${endpoints.tagsAdmin.deleteById(":id")}`, ({ params }) => {
    const id = params.id as string;
    tags = tags.filter((t) => t.id !== id);
    return new HttpResponse(null, { status: 204 });
  }),
];
