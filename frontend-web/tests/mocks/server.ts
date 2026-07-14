import { setupServer } from "msw/node";
import { adminDashboardHandlers } from "../integration/admin-dashboard/mocks/handlers";
import { spiritFoodManagerHandlers } from "../integration/spirit-food-manager/mocks/handlers";
import { questManagerHandlers } from "../integration/quest-manager/mocks/handlers";
import { quizManagerHandlers } from "../integration/quiz-manager/mocks/handlers";
import { mediaManagerHandlers } from "../integration/media-manager/mocks/handlers";
import { userManagerHandlers } from "../integration/user-manager/mocks/handlers";
import { groupManagerHandlers } from "../integration/group-manager/mocks/handlers";
import { chatbotManagerHandlers } from "../integration/chatbot-manager/mocks/handlers";
import { globalUpdatesHandlers } from "../integration/global-updates-manager/mocks/handlers";
import { legalContentHandlers } from "../integration/legal-content-manager/mocks/handlers";

export const server = setupServer(
  ...adminDashboardHandlers,
  ...spiritFoodManagerHandlers,
  ...questManagerHandlers,
  ...quizManagerHandlers,
  ...mediaManagerHandlers,
  ...userManagerHandlers,
  ...groupManagerHandlers,
  ...chatbotManagerHandlers,
  ...globalUpdatesHandlers,
  ...legalContentHandlers
);
