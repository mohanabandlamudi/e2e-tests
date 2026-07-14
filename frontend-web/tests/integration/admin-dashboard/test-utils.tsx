import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, type RenderOptions } from "@testing-library/react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { useAdminDashboardStore } from "@/resources/admin-dashboard/admin-dashboard.hooks";
import type { ReactElement, ReactNode } from "react";
import { resetNavigationMocks, setDashboardTabParam } from "./mocks/next-navigation";

export { mockPush } from "./mocks/next-navigation";

export const resetDashboardState = () => {
  useAdminDashboardStore.setState({ timePeriod: "last_30_days" });
  resetNavigationMocks();
};

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
        staleTime: 0,
      },
    },
  });

type DashboardRenderOptions = RenderOptions & {
  tab?: string;
};

export const renderDashboard = (ui: ReactElement, options: DashboardRenderOptions = {}) => {
  const { tab, ...renderOptions } = options;

  if (tab) {
    setDashboardTabParam(tab);
  }

  const queryClient = createTestQueryClient();

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <SidebarProvider>{children}</SidebarProvider>
    </QueryClientProvider>
  );

  return {
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
    queryClient,
  };
};
