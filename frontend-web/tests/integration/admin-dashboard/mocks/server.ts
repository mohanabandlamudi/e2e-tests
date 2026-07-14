import { setupServer } from "msw/node";
import { adminDashboardHandlers } from "./handlers";

export const server = setupServer(...adminDashboardHandlers);
