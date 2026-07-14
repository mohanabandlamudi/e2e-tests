import { http, HttpResponse } from "msw";
import { endpoints } from "@/constants/endpoints";
import { mockGlobalUpdates, mockGlobalUpdateDetails, mockGlobalUpdateStats } from "../fixtures/mock-data";

const API_BASE = "http://localhost:3000";

const envelope = <T>(data: T) => ({ success: true, data });

let updates = [...mockGlobalUpdates];
let updateDetails = { ...mockGlobalUpdateDetails };

export const resetGlobalUpdatesMockData = () => {
  updates = [...mockGlobalUpdates];
  updateDetails = { ...mockGlobalUpdateDetails };
};

export const globalUpdatesHandlers = [
  // --- LIST & STATS ---
  http.get(`${API_BASE}${endpoints.globalUpdatesAdmin.getAll}`, () =>
    HttpResponse.json(envelope({ items: updates, total: updates.length, page: 1, pageSize: 20 }))
  ),
  http.get(`${API_BASE}${endpoints.globalUpdatesAdmin.getStats}`, () =>
    HttpResponse.json(envelope(mockGlobalUpdateStats))
  ),

  // --- DETAIL ---
  http.get(`${API_BASE}${endpoints.globalUpdatesAdmin.getById(":id")}`, ({ params }) => {
    const detail = updateDetails[params.id as string];
    return detail
      ? HttpResponse.json(envelope({ update: detail }))
      : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  // --- CRUD & ACTIONS ---
  http.post(`${API_BASE}${endpoints.globalUpdatesAdmin.create}`, async ({ request }) => {
    const body = (await request.json()) as any;
    const newUpdate = {
      id: `update-${Date.now()}`,
      title: body.title,
      message: body.message,
      type: body.type,
      status: "Draft" as const,
      targetType: body.targetType || "AllUsers",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    updates.push(newUpdate);
    updateDetails[newUpdate.id] = { ...newUpdate, createdBy: "admin-user-1" };
    return HttpResponse.json(envelope({ update: updateDetails[newUpdate.id] }));
  }),
  http.put(`${API_BASE}${endpoints.globalUpdatesAdmin.updateById(":id")}`, async ({ params, request }) => {
    const id = params.id as string;
    const body = (await request.json()) as any;
    if (updateDetails[id]) {
      updateDetails[id] = { ...updateDetails[id], ...body, updatedAt: new Date().toISOString() };
      const idx = updates.findIndex((u) => u.id === id);
      if (idx !== -1) {
        updates[idx] = { ...updates[idx], ...body, updatedAt: new Date().toISOString() };
      }
      return HttpResponse.json(envelope({ update: updateDetails[id] }));
    }
    return HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),
  http.delete(`${API_BASE}${endpoints.globalUpdatesAdmin.deleteById(":id")}`, ({ params }) => {
    const id = params.id as string;
    updates = updates.filter((u) => u.id !== id);
    delete updateDetails[id];
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(`${API_BASE}${endpoints.globalUpdatesAdmin.deliver(":id")}`, ({ params }) => {
    const id = params.id as string;
    if (updateDetails[id]) {
      updateDetails[id].status = "Delivered";
      updateDetails[id].deliveredAt = new Date().toISOString();
      const idx = updates.findIndex((u) => u.id === id);
      if (idx !== -1) {
        updates[idx].status = "Delivered";
        (updates[idx] as any).deliveredAt = new Date().toISOString();
      }
    }
    return HttpResponse.json(envelope({ targetUserCount: 100, totalBatches: 5 }));
  }),
];
