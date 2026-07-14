import { vi } from "vitest";

export const mockPush = vi.fn();
export let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useSearchParams: () => mockSearchParams,
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

export const resetNavigationMocks = () => {
  mockSearchParams = new URLSearchParams();
  mockPush.mockReset();
};

export const setDashboardTabParam = (tab: string) => {
  mockSearchParams = new URLSearchParams({ tab });
};

export const setSearchParams = (params: Record<string, string>) => {
  mockSearchParams = new URLSearchParams(params);
};
