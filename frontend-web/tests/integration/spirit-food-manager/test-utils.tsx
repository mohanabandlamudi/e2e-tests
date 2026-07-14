import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, type RenderOptions } from "@testing-library/react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { useAuthStore } from "@/resources/auth/auth.hooks";
import { useAdminSpiritFoodFilterStore } from "@/resources/admin-spirit-food";
import { useAdminViewStore } from "@/store/useAdminViewStore";
import type { ReactElement, ReactNode } from "react";
import { vi } from "vitest";
import { resetNavigationMocks } from "../admin-dashboard/mocks/next-navigation";
import { resetSpiritFoodMockEntries } from "./mocks/handlers";
import { MOCK_ADMIN_USER_ID } from "./fixtures/mock-data";
import { queryClient } from "@/config/queryClient";
import { server } from "../../mocks/server";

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

export const resetSpiritFoodManagerState = () => {
  server.resetHandlers();
  resetNavigationMocks();
  resetSpiritFoodMockEntries();
  queryClient.clear();
  useAdminSpiritFoodFilterStore.getState().resetFilters();
  useAdminViewStore.setState({ viewMode: "table" });
  useAuthStore.setState({
    user: {
      id: MOCK_ADMIN_USER_ID,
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

export const renderSpiritFoodManager = (ui: ReactElement, options?: RenderOptions) => {
  const queryClient = createTestQueryClient();

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <SidebarProvider>{children}</SidebarProvider>
    </QueryClientProvider>
  );

  return {
    ...render(ui, { wrapper: Wrapper, ...options }),
    queryClient,
  };
};
