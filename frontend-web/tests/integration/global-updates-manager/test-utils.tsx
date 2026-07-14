import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within, type RenderOptions } from "@testing-library/react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { useAuthStore } from "@/resources/auth/auth.hooks";
import { useGlobalUpdateFilterStore } from "@/resources/admin-global-updates";
import { useAdminViewStore } from "@/store/useAdminViewStore";
import { queryClient } from "@/config/queryClient";
import type { ReactElement, ReactNode } from "react";
import { expect, vi } from "vitest";
import { server } from "../../mocks/server";
import { resetNavigationMocks } from "../admin-dashboard/mocks/next-navigation";
import { globalUpdatesHandlers, resetGlobalUpdatesMockData } from "./mocks/handlers";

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

/** Wait for the mocked updates list to render (coverage runs can be slow). */
export const waitForGlobalUpdatesLoaded = async () => {
  const items = await screen.findAllByText("Version 2.0 Released", {}, { timeout: 15_000 });
  expect(items.length).toBeGreaterThan(0);
};

/** Find a card list item by title (avoids ambiguity with table rows and stats). */
export const getGlobalUpdateCardByTitle = (title: string) => {
  const titleElements = screen.getAllByText(title);
  const cardTitle = titleElements.find((element) => {
    const card = element.closest(".rounded-xl");
    if (!card) return false;
    return within(card as HTMLElement).queryByRole("button", { name: /^edit$/i }) !== null;
  });
  return cardTitle?.closest(".rounded-xl") ?? null;
};

export const resetGlobalUpdatesState = () => {
  server.use(...globalUpdatesHandlers);
  resetNavigationMocks();
  resetGlobalUpdatesMockData();
  queryClient.clear();
  useGlobalUpdateFilterStore.getState().resetFilters();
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

export const renderGlobalUpdates = (ui: ReactElement, options?: RenderOptions) => {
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
