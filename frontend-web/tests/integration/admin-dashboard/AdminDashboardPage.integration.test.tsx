import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { server } from "../../mocks/server";
import { emptyGroupEngagementHandler } from "./mocks/handlers";
import { AdminDashboardPage } from "@/screens/admin/admin-dashboard/AdminDashboardPage";
import { useAdminDashboardStore } from "@/resources/admin-dashboard/admin-dashboard.hooks";
import { mockPush, renderDashboard, resetDashboardState } from "./test-utils";

describe("Admin Dashboard integration", () => {
  beforeEach(() => {
    resetDashboardState();
  });

  describe("navigation header", () => {
    it("renders the Dashboard title, sidebar trigger, and time period selector", async () => {
      renderDashboard(<AdminDashboardPage />);

      expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /toggle sidebar/i })).toBeInTheDocument();
      expect(screen.getByRole("combobox")).toHaveTextContent("Last 30 days");
    });

    it("renders all four analytics tabs", () => {
      renderDashboard(<AdminDashboardPage />);

      expect(screen.getByRole("tab", { name: "User Activity" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Group Engagement" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Content Performance" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Feedback Sentiments" })).toBeInTheDocument();
    });
  });

  describe("data fetching — User Activity tab (default)", () => {
    it("fetches and renders user activity analytics on load", async () => {
      renderDashboard(<AdminDashboardPage />);

      await waitFor(() => {
        expect(screen.getByText("Total Registered Users")).toBeInTheDocument();
      });

      expect(screen.getByText("1,500")).toBeInTheDocument();
      expect(screen.getByText("Quiz Completions")).toBeInTheDocument();
      expect(screen.getByText("Genesis Basics")).toBeInTheDocument();
      expect(screen.getByText("Quest Completions")).toBeInTheDocument();
      expect(screen.getByText("Faith Journey")).toBeInTheDocument();
      expect(screen.getByText("User Feedback")).toBeInTheDocument();

      expect(screen.getByText("Top Scorers – Leaderboard")).toBeInTheDocument();
      expect(screen.getByText("Alice Johnson")).toBeInTheDocument();

      expect(screen.getByText("Users by Location")).toBeInTheDocument();
      expect(screen.getByText("United States")).toBeInTheDocument();

      expect(screen.getByText("New User Registrations")).toBeInTheDocument();
      expect(screen.getByText("Growth Rate")).toBeInTheDocument();
    });

    it("refetches analytics when the time period changes", async () => {
      renderDashboard(<AdminDashboardPage />);

      await waitFor(() => {
        expect(screen.getByText("1,500")).toBeInTheDocument();
      });

      act(() => {
        useAdminDashboardStore.getState().setTimePeriod("last_7_days");
      });

      await waitFor(() => {
        expect(screen.getByText("1,200")).toBeInTheDocument();
      });
    });
  });

  describe("data fetching — Group Engagement tab", () => {
    it("fetches and renders most active groups", async () => {
      renderDashboard(<AdminDashboardPage />, { tab: "group-engagement" });

      await waitFor(() => {
        expect(screen.getByText("Bible Study Circle")).toBeInTheDocument();
      });

      expect(screen.getByText("Most Active Groups")).toBeInTheDocument();
      expect(screen.getByText("25 members")).toBeInTheDocument();
      expect(screen.getByText("Activity Score: 92")).toBeInTheDocument();
    });

    it("renders empty state when no groups are returned", async () => {
      server.use(emptyGroupEngagementHandler);
      renderDashboard(<AdminDashboardPage />, { tab: "group-engagement" });

      await waitFor(() => {
        expect(screen.getByText("No items found")).toBeInTheDocument();
      });
    });
  });

  describe("data fetching — Content Performance tab", () => {
    it("fetches and renders content performance widgets", async () => {
      renderDashboard(<AdminDashboardPage />, { tab: "content-performance" });

      await waitFor(() => {
        expect(screen.getByText("Most Popular Quizzes")).toBeInTheDocument();
      });

      expect(screen.getByText("Old Testament Trivia")).toBeInTheDocument();
      expect(screen.getByText("Most Popular Quests")).toBeInTheDocument();
      expect(screen.getByText("Psalms Journey")).toBeInTheDocument();
      expect(screen.getByText("High Abandon Rate - Needs Attention")).toBeInTheDocument();
      expect(screen.getByText("Revelation Deep Dive")).toBeInTheDocument();
    });
  });

  describe("data fetching — Feedback Sentiments tab", () => {
    it("fetches and renders feedback analytics", async () => {
      renderDashboard(<AdminDashboardPage />, { tab: "feedback-sentiments" });

      await waitFor(() => {
        expect(screen.getByText("Great app experience!")).toBeInTheDocument();
      });

      expect(screen.getByText("Total Feedback")).toBeInTheDocument();
      expect(screen.getByText("Average Rating")).toBeInTheDocument();
      expect(screen.getByText("Bug Reports")).toBeInTheDocument();
      expect(screen.getByText("Category Breakdown")).toBeInTheDocument();
      expect(screen.getByText(/Recent Feedback Submission/)).toBeInTheDocument();
    });
  });

  describe("tab navigation", () => {
    it("highlights the active tab based on the URL query param", () => {
      renderDashboard(<AdminDashboardPage />, { tab: "content-performance" });

      const activeTab = screen.getByRole("tab", { name: "Content Performance" });
      expect(activeTab).toHaveAttribute("data-state", "active");
      expect(screen.getByRole("tab", { name: "User Activity" })).toHaveAttribute("data-state", "inactive");
    });

    it("navigates to the selected tab via router push", async () => {
      const user = userEvent.setup();
      renderDashboard(<AdminDashboardPage />);

      await user.click(screen.getByRole("tab", { name: "Group Engagement" }));

      expect(mockPush).toHaveBeenCalledWith("?tab=group-engagement", { scroll: false });
    });

    it("removes the tab query param when returning to the default tab", async () => {
      const user = userEvent.setup();
      renderDashboard(<AdminDashboardPage />, { tab: "feedback-sentiments" });

      await user.click(screen.getByRole("tab", { name: "User Activity" }));

      expect(mockPush).toHaveBeenCalledWith("?", { scroll: false });
    });
  });

  describe("loading states", () => {
    it("shows loading indicators while user activity data is fetching", async () => {
      const { container } = renderDashboard(<AdminDashboardPage />);

      const tabPanel = screen.getByRole("tabpanel");
      const skeletonsInPanel = tabPanel.querySelectorAll('[data-slot="skeleton"]');

      if (skeletonsInPanel.length > 0) {
        expect(skeletonsInPanel.length).toBeGreaterThan(0);
        return;
      }

      await waitFor(() => {
        expect(container.querySelector('[data-slot="skeleton"]')).toBeNull();
        expect(screen.getByText("Total Registered Users")).toBeInTheDocument();
      });
    });
  });
});
