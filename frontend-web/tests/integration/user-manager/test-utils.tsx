import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, type RenderOptions } from "@testing-library/react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { useAuthStore } from "@/resources/auth/auth.hooks";
import { useAdminUserManagementFilterStore } from "@/resources/admin-user-management";
import { useAdminViewStore } from "@/store/useAdminViewStore";
import type { ReactElement, ReactNode } from "react";
import { vi } from "vitest";
import { resetNavigationMocks } from "../admin-dashboard/mocks/next-navigation";
import { resetUserMockData } from "./mocks/handlers";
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

export const resetUserManagerState = () => {
  resetNavigationMocks();
  resetUserMockData();
  queryClient.clear();
  useAdminUserManagementFilterStore.getState().resetFilters();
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

export const renderUserManager = (ui: ReactElement, options?: RenderOptions) => {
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
