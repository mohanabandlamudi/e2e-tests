import { http, HttpResponse } from "msw";
import { endpoints } from "@/constants/endpoints";
import {
  mockGroups,
  mockGroupDetails,
  mockGroupStats,
  mockGroupReports,
  mockGroupAnnouncements,
  mockGroupActivityLog,
  mockGroupMembers,
  mockGroupAssignments,
  mockGroupLeaderboard,
} from "../fixtures/mock-data";

const API_BASE = "http://localhost:3000";

const envelope = <T>(data: T) => ({ success: true, data });

let groups = [...mockGroups];
let groupDetails = { ...mockGroupDetails };

export const resetGroupMockData = () => {
  groups = [...mockGroups];
  groupDetails = { ...mockGroupDetails };
};

export const groupManagerHandlers = [
  // --- GROUP LIST & STATS ---
  http.get(`${API_BASE}${endpoints.groupManagementAdmin.getAll}`, () =>
    HttpResponse.json(envelope({ items: groups, total: groups.length, page: 1, pageSize: 20 }))
  ),
  http.get(`${API_BASE}${endpoints.groupManagementAdmin.getStats}`, () => HttpResponse.json(envelope(mockGroupStats))),

  // --- GROUP DETAILS & SUB-TABS ---
  http.get(`${API_BASE}${endpoints.groupManagementAdmin.getById(":groupId")}`, ({ params }) => {
    const detail = groupDetails[params.groupId as string];
    return detail ? HttpResponse.json(envelope(detail)) : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.get(`${API_BASE}${endpoints.groupManagementAdmin.getReports(":groupId")}`, () =>
    HttpResponse.json(envelope({ items: mockGroupReports, total: mockGroupReports.length, page: 1, pageSize: 20 }))
  ),
  http.get(`${API_BASE}${endpoints.groupManagementAdmin.getAnnouncements(":groupId")}`, () =>
    HttpResponse.json(
      envelope({ items: mockGroupAnnouncements, total: mockGroupAnnouncements.length, page: 1, pageSize: 20 })
    )
  ),
  http.get(`${API_BASE}${endpoints.groupManagementAdmin.getActivityLog(":groupId")}`, () =>
    HttpResponse.json(
      envelope({ items: mockGroupActivityLog, total: mockGroupActivityLog.length, page: 1, pageSize: 20 })
    )
  ),
  http.get(`${API_BASE}${endpoints.groupManagementAdmin.getMembers(":groupId")}`, () =>
    HttpResponse.json(envelope({ items: mockGroupMembers, total: mockGroupMembers.length, page: 1, pageSize: 20 }))
  ),
  http.get(`${API_BASE}${endpoints.groupManagementAdmin.getAssignments(":groupId")}`, () =>
    HttpResponse.json(
      envelope({ items: mockGroupAssignments, total: mockGroupAssignments.length, page: 1, pageSize: 20 })
    )
  ),
  http.get(`${API_BASE}${endpoints.groupManagementAdmin.getLeaderboard(":groupId")}`, () =>
    HttpResponse.json(
      envelope({
        items: mockGroupLeaderboard,
        total: mockGroupLeaderboard.length,
        page: 1,
        pageSize: 20,
      })
    )
  ),

  // --- ACTIONS ---
  http.post(`${API_BASE}${endpoints.groupManagementAdmin.dismissReport(":groupId", ":reportId")}`, () =>
    HttpResponse.json(envelope({ success: true }))
  ),
  http.post(`${API_BASE}${endpoints.groupManagementAdmin.warnLeader(":groupId")}`, () =>
    HttpResponse.json(envelope({ success: true }))
  ),
  http.delete(`${API_BASE}${endpoints.groupManagementAdmin.rejectAnnouncement(":groupId", ":announcementId")}`, () =>
    HttpResponse.json(envelope({ success: true }))
  ),
  http.delete(`${API_BASE}${endpoints.groupManagementAdmin.removeMember(":groupId", ":memberId")}`, () =>
    HttpResponse.json(envelope({ success: true }))
  ),
  http.delete(`${API_BASE}${endpoints.groupManagementAdmin.banMember(":groupId", ":memberId")}`, () =>
    HttpResponse.json(envelope({ success: true }))
  ),
  http.get(`${API_BASE}${endpoints.groupManagementAdmin.getAnnouncementReports(":groupId", ":announcementId")}`, () =>
    HttpResponse.json(
      envelope({
        items: [
          {
            id: "ann-rep-1",
            reason: "Spam",
            reportedBy: { id: "user-alice", name: "Alice", username: "alice" },
            reportedAt: "2026-06-01T00:00:00.000Z",
          },
        ],
        total: 1,
        page: 1,
        pageSize: 20,
      })
    )
  ),
  http.put(`${API_BASE}${endpoints.groupManagementAdmin.changeRole(":groupId", ":userId")}`, () =>
    HttpResponse.json(envelope({ success: true }))
  ),
  http.post(`${API_BASE}${endpoints.groupManagementAdmin.banGroup(":groupId")}`, ({ params }) => {
    const id = params.groupId as string;
    if (groupDetails[id]) {
      groupDetails[id].status = "suspended";
      const idx = groups.findIndex((g) => g.id === id);
      if (idx !== -1) groups[idx].status = "suspended";
    }
    return HttpResponse.json(envelope({ success: true }));
  }),
  http.post(`${API_BASE}${endpoints.groupManagementAdmin.unbanGroup(":groupId")}`, ({ params }) => {
    const id = params.groupId as string;
    if (groupDetails[id]) {
      groupDetails[id].status = "active";
      const idx = groups.findIndex((g) => g.id === id);
      if (idx !== -1) groups[idx].status = "active";
    }
    return HttpResponse.json(envelope({ success: true }));
  }),
  http.put(`${API_BASE}${endpoints.groupManagementAdmin.updateSettings(":groupId")}`, async ({ request }) => {
    const body = (await request.json()) as any;
    return HttpResponse.json(envelope({ success: true, settings: body }));
  }),
  http.delete(`${API_BASE}${endpoints.groupManagementAdmin.deleteGroup(":groupId")}`, ({ params }) => {
    const id = params.groupId as string;
    groups = groups.filter((g) => g.id !== id);
    delete groupDetails[id];
    return new HttpResponse(null, { status: 204 });
  }),
];
