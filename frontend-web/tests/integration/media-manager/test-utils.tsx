import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, type RenderOptions } from "@testing-library/react";
import { afterEach } from "vitest";
import { SidebarProvider } from "@/components/ui/sidebar";
import { useAuthStore } from "@/resources/auth/auth.hooks";
import { useAdminQuestionFilterStore } from "@/resources/admin-question";
import { useAdminMediaFilterStore } from "@/resources/admin-media";
import { useAdminFlashcardFilterStore } from "@/resources/admin-flashcard";
import { useAdminBadgeFilterStore } from "@/resources/admin-badge";
import { useAdminTagFilterStore } from "@/resources/admin-tag";
import { useAdminViewStore } from "@/store/useAdminViewStore";
import type { ReactElement, ReactNode } from "react";
import { vi } from "vitest";
import { server } from "../../mocks/server";
import { resetNavigationMocks, setSearchParams } from "../admin-dashboard/mocks/next-navigation";
import { mediaManagerHandlers, resetMediaMockData } from "./mocks/handlers";
import { queryClient } from "@/config/queryClient";

vi.mock("@/lib/toast", () => ({
  default: {
    show: vi.fn(),
  },
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

afterEach(() => {
  cleanup();
});

let activeTestQueryClient: QueryClient | null = null;

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
        staleTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });

export const resetMediaManagerState = () => {
  activeTestQueryClient?.clear();
  activeTestQueryClient = null;
  server.resetHandlers();
  server.use(...mediaManagerHandlers);
  resetNavigationMocks();
  resetMediaMockData();
  queryClient.clear();
  useAdminQuestionFilterStore.getState().resetFilters();
  useAdminMediaFilterStore.getState().resetFilters();
  useAdminFlashcardFilterStore.getState().resetFilters();
  useAdminBadgeFilterStore.getState().resetFilters();
  useAdminTagFilterStore.getState().resetFilters();
  useAdminViewStore.setState({ viewMode: "table" });
  useAuthStore.setState({
    user: {
      id: "admin-user-1",
      username: "admin",
      name: "Admin User",
      email: "admin@example.com",
      isGuest: false,
      role: "admin",
      roles: ["admin"],
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    isAuthenticated: true,
    isLoading: false,
    deviceToken: null,
  });
};

export const setMediaManagerTab = (tab: string, subtab?: string) => {
  if (tab === "questions" && !subtab) {
    resetNavigationMocks();
    return;
  }

  const params: Record<string, string> = {};
  if (tab !== "questions") {
    params.tab = tab;
  }
  if (subtab) {
    params.subtab = subtab;
  }
  setSearchParams(params);
};

export const renderMediaManager = (ui: ReactElement, options?: RenderOptions) => {
  const testQueryClient = createTestQueryClient();
  activeTestQueryClient = testQueryClient;

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={testQueryClient}>
      <SidebarProvider>{children}</SidebarProvider>
    </QueryClientProvider>
  );

  return {
    ...render(ui, { wrapper: Wrapper, ...options }),
    queryClient: testQueryClient,
  };
};
