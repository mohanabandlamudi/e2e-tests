import { http, HttpResponse } from "msw";
import { endpoints } from "@/constants/endpoints";
import type {
  AdminQuizDetail,
  AdminQuizStatus,
  AdminQuizSummary,
  QuizDifficulty,
} from "@/resources/admin-quiz/admin-quiz.types";
import { MOCK_QUESTION_ID, mockQuizDetails, mockQuizStatusStats, mockQuizSummaries } from "../fixtures/mock-data";

const API_BASE = "http://localhost:3000";

const envelope = <T>(data: T) => ({ success: true, data });

let quizzes: AdminQuizSummary[] = [...mockQuizSummaries];
let quizDetails: Record<string, AdminQuizDetail> = { ...mockQuizDetails };

const recomputeStatusStats = () => {
  const counts: Record<AdminQuizStatus, number> = {
    Draft: 0,
    Published: 0,
    Archived: 0,
    Scheduled: 0,
  };

  quizzes.forEach((quiz) => {
    counts[quiz.status] += 1;
  });

  return (Object.keys(counts) as AdminQuizStatus[]).map((status) => ({
    status,
    count: counts[status],
  }));
};

export const resetQuizMockData = () => {
  quizzes = [...mockQuizSummaries];
  quizDetails = { ...mockQuizDetails };
};

const filterQuizzes = (request: Request) => {
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const difficulty = url.searchParams.get("difficulty") as QuizDifficulty | null;
  const q = url.searchParams.get("q")?.toLowerCase();
  const sort = url.searchParams.get("sort") ?? "-createdAt";
  const isSwordDrillEnabled = url.searchParams.get("isSwordDrillEnabled");
  const enableForSample = url.searchParams.get("enableForSample");

  let filtered = quizzes.filter((quiz) => {
    const matchesStatus = !status || quiz.status === status;
    const matchesDifficulty = !difficulty || quiz.difficulty === difficulty;
    const matchesSearch =
      !q ||
      quiz.title.toLowerCase().includes(q) ||
      quiz.description.toLowerCase().includes(q) ||
      quiz.tags.some((tag) => tag.toLowerCase().includes(q));
    const matchesSwordDrill =
      isSwordDrillEnabled === null || quiz.isSwordDrillEnabled === (isSwordDrillEnabled === "true");
    const matchesSample = enableForSample === null || quiz.enableForSample === (enableForSample === "true");

    return matchesStatus && matchesDifficulty && matchesSearch && matchesSwordDrill && matchesSample;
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

const updateQuiz = (id: string, updater: (quiz: AdminQuizSummary) => AdminQuizSummary) => {
  const index = quizzes.findIndex((quiz) => quiz.id === id);
  if (index === -1) return null;

  quizzes[index] = updater(quizzes[index]);
  if (quizDetails[id]) {
    quizDetails[id] = {
      ...quizDetails[id],
      ...quizzes[index],
      status: quizzes[index].status,
      publishAt: quizzes[index].publishAt,
      publishedAt: quizzes[index].publishedAt,
      updatedAt: new Date().toISOString(),
    };
  }
  return quizzes[index];
};

export const emptyQuizListHandler = http.get(`${API_BASE}${endpoints.quizzesAdmin.getAll}`, () =>
  HttpResponse.json(envelope({ items: [], total: 0, page: 1, pageSize: 20 }))
);

/* ---- Error Override Handlers ---- */
export const errorQuizCreateHandler = http.post(`${API_BASE}${endpoints.quizzesAdmin.create}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorQuizUpdateHandler = http.put(`${API_BASE}${endpoints.quizzesAdmin.updateById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorQuizUpdateStatusHandler = http.patch(
  `${API_BASE}${endpoints.quizzesAdmin.updateStatusById(":id")}`,
  () => HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const errorQuizDeleteHandler = http.delete(`${API_BASE}${endpoints.quizzesAdmin.deleteById(":id")}`, () =>
  HttpResponse.json({ message: "Server error" }, { status: 500 })
);

export const quizManagerHandlers = [
  http.get(`${API_BASE}${endpoints.quizzesAdmin.getAll}`, ({ request }) => {
    const filtered = filterQuizzes(request);
    return HttpResponse.json(envelope(paginate(filtered, request)));
  }),

  http.get(`${API_BASE}${endpoints.quizzesAdmin.getStatsByStatus}`, () =>
    HttpResponse.json(envelope(recomputeStatusStats()))
  ),

  http.get(`${API_BASE}${endpoints.quizzesAdmin.getById(":id")}`, ({ params }) => {
    const detail = quizDetails[params.id as string];
    return detail ? HttpResponse.json(envelope(detail)) : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  http.post(`${API_BASE}${endpoints.quizzesAdmin.create}`, async ({ request }) => {
    const body = (await request.json()) as AdminQuizDetail;
    const newQuiz: AdminQuizSummary = {
      id: `quiz-${quizzes.length + 1}`,
      title: body.title,
      description: body.description,
      status: "Draft",
      difficulty: body.difficulty,
      totalQuestions: body.questions?.length ?? 0,
      totalPoints: body.questions?.reduce((sum, q) => sum + q.points, 0) ?? 0,
      tags: body.tags ?? [],
      isSwordDrillEnabled: body.isSwordDrillEnabled ?? false,
      enableForSample: body.enableForSample ?? false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    quizzes = [newQuiz, ...quizzes];
    quizDetails[newQuiz.id] = {
      ...body,
      id: newQuiz.id,
      status: "Draft",
      totalQuestions: newQuiz.totalQuestions,
      totalPoints: newQuiz.totalPoints,
      createdAt: newQuiz.createdAt,
      updatedAt: newQuiz.updatedAt,
    };

    return HttpResponse.json(envelope(quizDetails[newQuiz.id]));
  }),

  http.put(`${API_BASE}${endpoints.quizzesAdmin.updateById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<AdminQuizDetail>;
    const updated = updateQuiz(params.id as string, (quiz) => ({
      ...quiz,
      title: body.title ?? quiz.title,
      description: body.description ?? quiz.description,
      difficulty: body.difficulty ?? quiz.difficulty,
      tags: body.tags ?? quiz.tags,
      totalQuestions: body.questions?.length ?? quiz.totalQuestions,
      totalPoints: body.questions?.reduce((sum, q) => sum + q.points, 0) ?? quiz.totalPoints,
      isSwordDrillEnabled: body.isSwordDrillEnabled ?? quiz.isSwordDrillEnabled,
      enableForSample: body.enableForSample ?? quiz.enableForSample,
      updatedAt: new Date().toISOString(),
    }));

    if (!updated || !quizDetails[params.id as string]) {
      return HttpResponse.json({ message: "Not found" }, { status: 404 });
    }

    quizDetails[params.id as string] = {
      ...quizDetails[params.id as string],
      ...body,
      updatedAt: new Date().toISOString(),
    };

    return HttpResponse.json(envelope(quizDetails[params.id as string]));
  }),

  http.patch(`${API_BASE}${endpoints.quizzesAdmin.updateStatusById(":id")}`, async ({ params, request }) => {
    const body = (await request.json()) as { action: string; publishAt?: string };
    const id = params.id as string;

    const updated = updateQuiz(id, (quiz) => {
      switch (body.action) {
        case "Publish":
          return {
            ...quiz,
            status: "Published" as const,
            publishedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        case "Archive":
          return {
            ...quiz,
            status: "Archived" as const,
            updatedAt: new Date().toISOString(),
          };
        case "Schedule":
          return {
            ...quiz,
            status: "Draft" as const,
            publishAt: body.publishAt,
            updatedAt: new Date().toISOString(),
          };
        case "Clone": {
          const cloneId = `quiz-clone-${Date.now()}`;
          const clone: AdminQuizSummary = {
            ...quiz,
            id: cloneId,
            title: `${quiz.title} (Copy)`,
            status: "Draft",
            publishAt: undefined,
            publishedAt: undefined,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          quizzes = [clone, ...quizzes];
          quizDetails[cloneId] = {
            ...quizDetails[quiz.id],
            ...clone,
          };
          return quiz;
        }
        default:
          return quiz;
      }
    });

    if (!updated) {
      return HttpResponse.json({ message: "Not found" }, { status: 404 });
    }

    return HttpResponse.json(envelope({ id, status: updated.status, publishAt: updated.publishAt }));
  }),

  http.delete(`${API_BASE}${endpoints.quizzesAdmin.deleteById(":id")}`, ({ params }) => {
    const id = params.id as string;
    quizzes = quizzes.filter((quiz) => quiz.id !== id);
    delete quizDetails[id];
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API_BASE}${endpoints.questionsAdmin.getAll}`, () =>
    HttpResponse.json(
      envelope({
        items: [
          {
            id: MOCK_QUESTION_ID,
            questionText: "Who built the ark?",
            type: "MCQ",
            status: "Published",
            difficulty: "EASY",
            tags: ["genesis"],
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        total: 1,
        page: 1,
        pageSize: 20,
      })
    )
  ),

  http.get(`${API_BASE}${endpoints.badgesAdmin.getAll}`, () =>
    HttpResponse.json(
      envelope({
        items: [
          {
            id: "badge-1",
            name: "Quiz Master",
            status: "Published",
            rarity: "Common",
            category: "Achievement",
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        total: 1,
        page: 1,
        pageSize: 20,
      })
    )
  ),

  http.get(`${API_BASE}${endpoints.tagsAdmin.getAll}`, () =>
    HttpResponse.json(
      envelope({
        items: [
          { id: "tag-1", name: "basics", usageCount: 1 },
          { id: "tag-2", name: "beginner", usageCount: 1 },
        ],
        total: 2,
        page: 1,
        pageSize: 20,
      })
    )
  ),
];
