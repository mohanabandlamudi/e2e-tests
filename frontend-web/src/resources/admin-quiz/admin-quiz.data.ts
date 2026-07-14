import type { CreateAdminQuizInput, AdminQuizFilterStore, AdminQuizListInput } from "./admin-quiz.types";

/* ---- Default Form Values ---- */
export const defaultCreateQuizFormValues: CreateAdminQuizInput = {
  title: "",
  description: "",
  difficulty: "EASY",
  tags: [],
  timeLimitType: "None",
  timeLimitValue: undefined,
  randomization: "None",
  subsetCount: undefined,
  questions: [],
  isSwordDrillEnabled: false,
  swordDrillConfig: undefined,
  completionBadgeId: undefined,
  enableForSample: false,
  randomSubsetConfig: {
    easyQuestionCount: 0,
    mediumQuestionCount: 0,
    hardQuestionCount: 0,
    easyQuestionPoints: 5,
    mediumQuestionPoints: 10,
    hardQuestionPoints: 15,
  },
};

/* ---- Default Filter Values ---- */
export const defaultAdminQuizFilters: Pick<AdminQuizFilterStore, "page" | "pageSize" | "sort"> &
  Omit<AdminQuizListInput, "page" | "pageSize" | "sort"> = {
  status: undefined,
  difficulty: undefined,
  tags: undefined,
  isSwordDrillEnabled: undefined,
  enableForSample: undefined,
  q: undefined,
  page: 1,
  pageSize: 20,
  sort: "-createdAt",
};
