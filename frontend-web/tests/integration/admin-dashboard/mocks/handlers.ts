import { http, HttpResponse } from "msw";
import { endpoints } from "@/constants/endpoints";
import type { TimePeriod } from "@/resources/admin-dashboard/admin-dashboard.types";
import {
  createUserActivitySummary,
  mockRegistrationsAndGrowth,
  mockTopScorers,
  mockUsersByLocation,
  mockMostActiveGroups,
  mockMostPopularQuizzes,
  mockMostPopularQuests,
  mockHighAbandonRateQuests,
  mockFeedbackSummary,
  mockFeedbackCategoryBreakdown,
  mockRecentFeedback,
  emptyMostActiveGroups,
} from "../fixtures/mock-data";

const API_BASE = "http://localhost:3000";

const envelope = <T>(data: T) => ({ success: true, data });

export const adminDashboardHandlers = [
  http.get(`${API_BASE}${endpoints.adminAnalytics.userActivity.summary}`, ({ request }) => {
    const timePeriod = (new URL(request.url).searchParams.get("timePeriod") ?? "last_30_days") as TimePeriod;
    return HttpResponse.json(envelope(createUserActivitySummary(timePeriod)));
  }),

  http.get(`${API_BASE}${endpoints.adminAnalytics.userActivity.registrationsAndGrowth}`, () =>
    HttpResponse.json(envelope(mockRegistrationsAndGrowth))
  ),

  http.get(`${API_BASE}${endpoints.adminAnalytics.userActivity.topScorers}`, () =>
    HttpResponse.json(envelope(mockTopScorers))
  ),

  http.get(`${API_BASE}${endpoints.adminAnalytics.userActivity.usersByLocation}`, () =>
    HttpResponse.json(envelope(mockUsersByLocation))
  ),

  http.get(`${API_BASE}${endpoints.adminAnalytics.groupEngagement.mostActiveGroups}`, () =>
    HttpResponse.json(envelope(mockMostActiveGroups))
  ),

  http.get(`${API_BASE}${endpoints.adminAnalytics.contentPerformance.mostPopularQuizzes}`, () =>
    HttpResponse.json(envelope(mockMostPopularQuizzes))
  ),

  http.get(`${API_BASE}${endpoints.adminAnalytics.contentPerformance.mostPopularQuests}`, () =>
    HttpResponse.json(envelope(mockMostPopularQuests))
  ),

  http.get(`${API_BASE}${endpoints.adminAnalytics.contentPerformance.highAbandonRate}`, () =>
    HttpResponse.json(envelope(mockHighAbandonRateQuests))
  ),

  http.get(`${API_BASE}${endpoints.adminAnalytics.feedback.summary}`, () =>
    HttpResponse.json(envelope(mockFeedbackSummary))
  ),

  http.get(`${API_BASE}${endpoints.adminAnalytics.feedback.categoryBreakdown}`, () =>
    HttpResponse.json(envelope(mockFeedbackCategoryBreakdown))
  ),

  http.get(`${API_BASE}${endpoints.adminAnalytics.feedback.recent}`, () =>
    HttpResponse.json(envelope(mockRecentFeedback))
  ),
];

export const emptyGroupEngagementHandler = http.get(
  `${API_BASE}${endpoints.adminAnalytics.groupEngagement.mostActiveGroups}`,
  () => HttpResponse.json(envelope(emptyMostActiveGroups))
);
