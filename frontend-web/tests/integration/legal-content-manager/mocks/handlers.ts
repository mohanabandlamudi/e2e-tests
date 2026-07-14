import { http, HttpResponse } from "msw";
import { endpoints } from "@/constants/endpoints";
import { mockLegalDocs } from "../fixtures/mock-data";

const API_BASE = "http://localhost:3000";

const envelope = <T>(data: T) => ({ success: true, data });

let docs = { ...mockLegalDocs };

export const resetLegalDocsMockData = () => {
  docs = { ...mockLegalDocs };
};

export const legalContentHandlers = [
  http.get(`${API_BASE}${endpoints.appContentAdmin.detail(":type" as any)}`, ({ params }) => {
    const type = params.type as string;
    const doc = docs[type];
    return doc ? HttpResponse.json(envelope(doc)) : HttpResponse.json({ message: "Not found" }, { status: 404 });
  }),

  http.put(`${API_BASE}${endpoints.appContentAdmin.upsert(":type" as any)}`, async ({ params, request }) => {
    const type = params.type as string;
    const body = (await request.json()) as any;
    docs[type] = {
      title: body.title || type,
      content: body.content,
      updatedAt: new Date().toISOString(),
    };
    return HttpResponse.json(envelope(docs[type]));
  }),
];
