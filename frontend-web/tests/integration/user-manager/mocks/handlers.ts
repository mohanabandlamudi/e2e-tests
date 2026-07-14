import { http, HttpResponse } from "msw";
import { endpoints } from "@/constants/endpoints";
import {
  mockUsers,
  mockUserProfiles,
  mockUserStats,
  mockUserActivity,
  mockUserSpiritFood,
  mockUserSettings,
  mockUserFeedback,
  mockUserBadges,
  mockUserSavedVerses,
  mockUserRoles,
  mockTimezones,
} from "../fixtures/mock-data";

const API_BASE = "http://localhost:3000";

const envelope = <T>(data: T) => ({ success: true, data });

let users = [...mockUsers];
let userProfiles = { ...mockUserProfiles };

export const resetUserMockData = () => {
  users = [...mockUsers];
  userProfiles = { ...mockUserProfiles };
};

export const userManagerHandlers = [
  // --- USER LIST & STATS ---
  http.get(`${API_BASE}${endpoints.userManagementAdmin.getAll}`, () =>
    HttpResponse.json(envelope({ items: users, total: users.length, page: 1, pageSize: 20 }))
  ),
  http.get(`${API_BASE}${endpoints.userManagementAdmin.getStats}`, () => HttpResponse.json(envelope(mockUserStats))),

  // --- USER PROFILE & SUB-TABS ---
  http.get(`${API_BASE}${endpoints.userManagementAdmin.getProfile(":userId")}`, ({ params }) => {
    const profile = userProfiles[params.userId as string];
    return profile
      ? HttpResponse.json(envelope(profile))
      : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.get(`${API_BASE}${endpoints.userManagementAdmin.getActivity(":userId")}`, () =>
    HttpResponse.json(envelope(mockUserActivity))
  ),
  http.get(`${API_BASE}${endpoints.userManagementAdmin.getBadges(":userId")}`, () =>
    HttpResponse.json(envelope(mockUserBadges))
  ),
  http.get(`${API_BASE}${endpoints.userManagementAdmin.getSettings(":userId")}`, () =>
    HttpResponse.json(envelope(mockUserSettings))
  ),
  http.patch(`${API_BASE}${endpoints.userManagementAdmin.updateSettings(":userId")}`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(envelope({ success: true, settings: body }));
  }),
  http.get(`${API_BASE}${endpoints.userManagementAdmin.getSpiritFood(":userId")}`, () =>
    HttpResponse.json(envelope(mockUserSpiritFood))
  ),
  http.patch(`${API_BASE}${endpoints.userManagementAdmin.updateSpiritFood(":userId")}`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(envelope({ success: true, preferences: body }));
  }),
  http.get(`${API_BASE}${endpoints.userManagementAdmin.getSavedVerses(":userId")}`, () =>
    HttpResponse.json(envelope(mockUserSavedVerses))
  ),
  http.get(`${API_BASE}${endpoints.userManagementAdmin.getFeedback(":userId")}`, () =>
    HttpResponse.json(envelope({ items: mockUserFeedback, total: mockUserFeedback.length, page: 1, pageSize: 20 }))
  ),

  // --- ENTITLEMENTS / ROLES ---
  http.get(`${API_BASE}${endpoints.entitlementAdmin.roles.getAll}`, () =>
    HttpResponse.json(
      envelope({
        items: [
          { id: "role-admin", name: "admin", description: "Admin", isActive: true },
          { id: "role-user", name: "user", description: "User", isActive: true },
        ],
        total: 2,
      })
    )
  ),
  http.get(`${API_BASE}${endpoints.entitlementAdmin.userRoles.getAll}`, () =>
    HttpResponse.json(envelope(mockUserRoles))
  ),

  // --- TIMEZONES (Spirit Food tab) ---
  http.get(`${API_BASE}${endpoints.spiritFoodUser.getTimezones}`, () => HttpResponse.json(envelope(mockTimezones))),

  // --- MUTATIONS: SUSPEND / ACTIVATE / DELETE ---
  http.patch(`${API_BASE}${endpoints.userManagementAdmin.suspend(":userId")}`, async ({ params }) => {
    const id = params.userId as string;
    if (userProfiles[id]) {
      userProfiles[id].profile.status = "suspended";
      const idx = users.findIndex((u) => u.id === id);
      if (idx !== -1) users[idx].status = "suspended";
      return HttpResponse.json(
        envelope({
          id,
          status: "suspended",
          suspendedAt: new Date().toISOString(),
          suspendedBy: "admin",
          reason: "Policy violation",
        })
      );
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.patch(`${API_BASE}${endpoints.userManagementAdmin.activate(":userId")}`, async ({ params }) => {
    const id = params.userId as string;
    if (userProfiles[id]) {
      userProfiles[id].profile.status = "active";
      const idx = users.findIndex((u) => u.id === id);
      if (idx !== -1) users[idx].status = "active";
      return HttpResponse.json(
        envelope({
          id,
          status: "active",
          activatedAt: new Date().toISOString(),
          activatedBy: "admin",
        })
      );
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.delete(`${API_BASE}${endpoints.userManagementAdmin.delete(":userId")}`, ({ params }) => {
    const id = params.userId as string;
    users = users.filter((u) => u.id !== id);
    delete userProfiles[id];
    return new HttpResponse(null, { status: 204 });
  }),
];
