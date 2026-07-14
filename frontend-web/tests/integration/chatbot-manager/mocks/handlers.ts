import { http, HttpResponse } from "msw";
import { endpoints } from "@/constants/endpoints";
import {
  mockChatbotConfig,
  mockChatbotQuickActions,
  mockChatbotResponses,
  mockChatbotConversations,
  mockChatbotConversationDetail,
  mockChatbotConversationStats,
  mockChatbotTotalConversations,
  mockChatbotAvgResponseTime,
  mockChatbotMostAskedQuestions,
} from "../fixtures/mock-data";

const API_BASE = "http://localhost:3000";

const envelope = <T>(data: T) => ({ success: true, data });

let config = { ...mockChatbotConfig };
let quickActions = [...mockChatbotQuickActions];
let responses = [...mockChatbotResponses];

export const resetChatbotMockData = () => {
  config = { ...mockChatbotConfig };
  quickActions = [...mockChatbotQuickActions];
  responses = [...mockChatbotResponses];
};

export const chatbotManagerHandlers = [
  // --- CONFIG ---
  http.get(`${API_BASE}${endpoints.adminChatbot.getConfig}`, () => HttpResponse.json(envelope(config))),
  http.put(`${API_BASE}${endpoints.adminChatbot.updateConfig}`, async ({ request }) => {
    let body: Record<string, unknown>;

    try {
      const formData = await request.formData();
      body = {};
      formData.forEach((value, key) => {
        if (key === "showOnPages") {
          const existing = body.showOnPages;
          if (Array.isArray(existing)) {
            existing.push(String(value));
          } else if (existing) {
            body.showOnPages = [String(existing), String(value)];
          } else {
            body.showOnPages = [String(value)];
          }
        } else if (key === "enabled") {
          body[key] = value === "true";
        } else {
          body[key] = value instanceof Blob ? value : String(value);
        }
      });
    } catch {
      body = (await request.json()) as Record<string, unknown>;
    }

    config = { ...config, ...body, updatedAt: new Date().toISOString() };
    return HttpResponse.json(envelope({ config }));
  }),

  // --- QUICK ACTIONS ---
  http.get(`${API_BASE}${endpoints.adminChatbot.getQuickActions}`, () => HttpResponse.json(envelope({ quickActions }))),
  http.put(`${API_BASE}${endpoints.adminChatbot.getQuickActions}`, async ({ request }) => {
    const body = (await request.json()) as { quickActions?: typeof quickActions };
    if (body.quickActions) {
      quickActions = body.quickActions;
    }
    return HttpResponse.json(envelope({ quickActions }));
  }),
  http.put(`${API_BASE}${endpoints.adminChatbot.updateQuickAction(":id")}`, async ({ params, request }) => {
    const id = params.id as string;
    const body = (await request.json()) as Record<string, unknown>;
    const idx = quickActions.findIndex((qa) => qa.id === id);
    if (idx !== -1) {
      quickActions[idx] = { ...quickActions[idx], ...body, updatedAt: new Date().toISOString() };
      return HttpResponse.json(envelope(quickActions[idx]));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  // --- RESPONSES ---
  http.get(`${API_BASE}${endpoints.adminChatbot.getResponses}`, () =>
    HttpResponse.json(envelope({ items: responses, total: responses.length, page: 1, pageSize: 20 }))
  ),
  http.post(`${API_BASE}${endpoints.adminChatbot.createResponse}`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const newResponse = {
      id: `resp-${Date.now()}`,
      category: body.category,
      question: body.question,
      answer: body.answer,
      keywords: body.keywords || [],
      enabled: body.enabled ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    responses.push(newResponse as (typeof responses)[number]);
    return HttpResponse.json(envelope(newResponse));
  }),
  http.put(`${API_BASE}${endpoints.adminChatbot.updateResponse(":id")}`, async ({ params, request }) => {
    const id = params.id as string;
    const body = (await request.json()) as Record<string, unknown>;
    const idx = responses.findIndex((r) => r.id === id);
    if (idx !== -1) {
      responses[idx] = { ...responses[idx], ...body, updatedAt: new Date().toISOString() };
      return HttpResponse.json(envelope(responses[idx]));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.delete(`${API_BASE}${endpoints.adminChatbot.deleteResponse(":id")}`, ({ params }) => {
    const id = params.id as string;
    responses = responses.filter((r) => r.id !== id);
    return new HttpResponse(null, { status: 204 });
  }),

  // --- CONVERSATIONS ---
  http.get(`${API_BASE}${endpoints.adminChatbot.getConversations}`, () =>
    HttpResponse.json(
      envelope({
        items: mockChatbotConversations,
        total: mockChatbotConversations.length,
        page: 1,
        pageSize: 20,
      })
    )
  ),
  http.get(`${API_BASE}${endpoints.adminChatbot.getConversationDetails(":id")}`, () =>
    HttpResponse.json(envelope(mockChatbotConversationDetail))
  ),

  // --- ANALYTICS & STATS ---
  http.get(`${API_BASE}${endpoints.adminChatbot.getTotalConversations}`, () =>
    HttpResponse.json(envelope(mockChatbotTotalConversations))
  ),
  http.get(`${API_BASE}${endpoints.adminChatbot.getAvgResponseTime}`, () =>
    HttpResponse.json(envelope(mockChatbotAvgResponseTime))
  ),
  http.get(`${API_BASE}${endpoints.adminChatbot.getMostAskedQuestions}`, () =>
    HttpResponse.json(envelope(mockChatbotMostAskedQuestions))
  ),
  http.get(`${API_BASE}${endpoints.adminChatbot.getConversationStats}`, () =>
    HttpResponse.json(envelope(mockChatbotConversationStats))
  ),
];
