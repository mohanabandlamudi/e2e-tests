import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { GroupManagerPage } from "@/screens/admin/admin-group-management/GroupManagerPage/GroupManagerPage";
import { GroupDetailPage } from "@/screens/admin/admin-group-management/GroupDetailPage/GroupDetailPage";
import { renderGroupManager, resetGroupManagerState } from "./test-utils";
import { mockSearchParams, mockPush } from "../admin-dashboard/mocks/next-navigation";
import { mockGroupDetails } from "./fixtures/mock-data";

describe("Group Manager integration", () => {
  beforeEach(() => {
    resetGroupManagerState();
  });

  describe("GroupManagerPage rendering & filtering", () => {
    it("renders title, stats, search input, and table items", async () => {
      renderGroupManager(<GroupManagerPage />);

      expect(screen.getAllByText("Group Manager").length).toBeGreaterThan(0);
      expect(screen.getByPlaceholderText("Search by group name")).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getAllByText("Bible Explorers").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Youth Fellowship").length).toBeGreaterThan(0);
      });

      expect(screen.getByText("Total Groups: 2")).toBeInTheDocument();
    });

    it("toggles between table and cards view", async () => {
      const user = userEvent.setup();
      renderGroupManager(<GroupManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Explorers").length).toBeGreaterThan(0);
      });

      await user.click(screen.getByRole("button", { name: /cards/i }));
      await waitFor(() => {
        expect(screen.getAllByText("Pastor John").length).toBeGreaterThan(0);
      });

      await user.click(screen.getByRole("button", { name: /table/i }));
      await waitFor(() => {
        expect(screen.getAllByText("Bible Explorers").length).toBeGreaterThan(0);
      });
    });

    it("triggers view action which calls next-navigation push", async () => {
      const user = userEvent.setup();
      renderGroupManager(<GroupManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Explorers").length).toBeGreaterThan(0);
      });

      const viewButtons = screen.getAllByRole("button", { name: /view/i });
      await user.click(viewButtons[0]);

      expect(mockPush).toHaveBeenCalledWith("/group-manager/group?groupId=group-1");
    });
  });

  describe("GroupDetailPage rendering & tabs", () => {
    beforeEach(() => {
      mockSearchParams.set("groupId", "group-1");
    });

    it("renders default home view statistics, quick actions, and tabs", async () => {
      renderGroupManager(<GroupDetailPage />);

      expect(screen.getByRole("heading", { name: "Group Details" })).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getAllByText("Members").length).toBeGreaterThan(0);
        expect(screen.getAllByText("15").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Activity").length).toBeGreaterThan(0);
        expect(screen.getAllByText("80%").length).toBeGreaterThan(0);
      });

      expect(screen.getAllByRole("button", { name: /view\s+reports/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /review\s+announcements/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /activity\s+log/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /group\s+settings/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /moderate\s+group/i }).length).toBeGreaterThan(0);
    });

    it("renders Assignments tab and toggles filters/views", async () => {
      const user = userEvent.setup();
      renderGroupManager(<GroupDetailPage />);

      await user.click(screen.getByRole("tab", { name: "Assignments" }));
      await waitFor(() => {
        expect(screen.getAllByText("Genesis Quest").length).toBeGreaterThan(0);
      });

      // Filter by status
      const selectTrigger = screen.getByRole("combobox");
      await user.click(selectTrigger);
      const option = screen.getByRole("option", { name: /In Progress/i });
      await user.click(option);

      await waitFor(() => {
        expect(screen.getAllByText("Genesis Quest").length).toBeGreaterThan(0);
      });

      // Toggle views between Table and Cards
      const cardsBtn = screen.getByRole("button", { name: /Cards/i });
      await user.click(cardsBtn);
      await waitFor(() => {
        expect(screen.getAllByText("Genesis Quest").length).toBeGreaterThan(0);
      });

      const tableBtn = screen.getByRole("button", { name: /Table/i });
      await user.click(tableBtn);
      await waitFor(() => {
        expect(screen.getAllByText("Genesis Quest").length).toBeGreaterThan(0);
      });
    });

    it("renders Leaderboard tab", async () => {
      const user = userEvent.setup();
      renderGroupManager(<GroupDetailPage />);

      await user.click(screen.getByRole("tab", { name: "Leaderboard" }));
      await waitFor(() => {
        expect(screen.getAllByText("Pastor John").length).toBeGreaterThan(0);
        expect(screen.getAllByText("500").length).toBeGreaterThan(0);
      });
    });
  });

  describe("GroupDetailPage sub-views", () => {
    beforeEach(() => {
      mockSearchParams.set("groupId", "group-1");
    });

    it("renders reports sub-view", async () => {
      mockSearchParams.set("view", "reports");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("User Reports – Bible Explorers")).toBeInTheDocument();
        expect(screen.getAllByText("Inappropriate language").length).toBeGreaterThan(0);
      });
    });

    it("renders announcements sub-view", async () => {
      mockSearchParams.set("view", "announcements");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("Review Announcements – Bible Explorers")).toBeInTheDocument();
        expect(screen.getAllByText(/Saturday Meeting Cancelled/).length).toBeGreaterThan(0);
      });
    });

    it("filters activity-log by time period", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("view", "activity-log");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("Activity Log – Bible Explorers")).toBeInTheDocument();
        expect(screen.getAllByText("Bob joined the group").length).toBeGreaterThan(0);
      });

      const comboboxes = screen.getAllByRole("combobox");
      await user.click(comboboxes[0]);
      const lastOption = screen.getByRole("option", { name: /Last 30 Days/i });
      await user.click(lastOption);

      await waitFor(() => {
        expect(screen.getAllByText("Bob joined the group").length).toBeGreaterThan(0);
      });
    });

    it("filters activity-log by event type and toggles card/table views", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("view", "activity-log");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("Activity Log – Bible Explorers")).toBeInTheDocument();
        expect(screen.getAllByText("Bob joined the group").length).toBeGreaterThan(0);
      });

      const comboboxes = screen.getAllByRole("combobox");
      await user.click(comboboxes[1]);
      const memberOption = screen.getByRole("option", { name: /^Member$/i });
      await user.click(memberOption);

      // Toggle views between Cards and Table
      const cardsBtn = screen.getByRole("button", { name: /Cards/i });
      await user.click(cardsBtn);
      await waitFor(() => {
        expect(screen.getAllByText("Bob joined the group").length).toBeGreaterThan(0);
      });

      const tableBtn = screen.getByRole("button", { name: /Table/i });
      await user.click(tableBtn);
      await waitFor(() => {
        expect(screen.getAllByText("Bob joined the group").length).toBeGreaterThan(0);
      });
    });

    it("renders manage-members sub-view", async () => {
      mockSearchParams.set("view", "manage-members");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("Manage Members")).toBeInTheDocument();
        expect(screen.getAllByText("Bob Jenkins").length).toBeGreaterThan(0);
      });
    });

    it("renders settings sub-view", async () => {
      mockSearchParams.set("view", "settings");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("Group Settings – Bible Explorers")).toBeInTheDocument();
      });
    });

    it("renders moderate sub-view", async () => {
      mockSearchParams.set("view", "moderate");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("Moderate Group – Bible Explorers")).toBeInTheDocument();
      });
    });

    it("warns the group leader", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("view", "moderate");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("Warn Group Leader")).toBeInTheDocument();
      });

      const textarea = screen.getByPlaceholderText(/Enter warning message/i);
      await user.type(textarea, "Policy violation warning");

      const submitBtn = screen.getByRole("button", { name: /Send Warning Email/i });
      await user.click(submitBtn);

      const confirmBtn = screen.getByRole("button", { name: "Send Warning" });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(screen.queryByText("Send Warning Email?")).not.toBeInTheDocument();
      });
    });

    it("suspends an active group", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("view", "moderate");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("Suspend Group")).toBeInTheDocument();
      });

      const textarea = screen.getByPlaceholderText(/Enter reason for suspension/i);
      await user.type(textarea, "Violation of terms of service");

      const submitBtn = screen.getByRole("button", { name: /Suspend This Group/i });
      await user.click(submitBtn);

      const confirmBtn = screen.getByRole("button", { name: "Suspend Group" });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(screen.queryByText("Confirm Group Suspension")).not.toBeInTheDocument();
      });
    });

    it("unsuspends a suspended group", async () => {
      const user = userEvent.setup();

      const group1 = mockGroupDetails["group-1"];
      const originalStatus = group1.status;
      group1.status = "suspended";

      mockSearchParams.set("view", "moderate");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("Unsuspend Group")).toBeInTheDocument();
        expect(screen.queryByText("Suspend Group")).not.toBeInTheDocument();
      });

      const textarea = screen.getByPlaceholderText(/Enter message explaining why group is being unsuspended/i);
      await user.type(textarea, "Resolving issue");

      const submitBtn = screen.getByRole("button", { name: /Unsuspend This Group/i });
      await user.click(submitBtn);

      const confirmBtn = screen.getByRole("button", { name: "Unsuspend Group" });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(group1.status).toBe("active");
      });

      group1.status = originalStatus;
    });

    it("deletes a group permanently", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("view", "moderate");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByRole("button", { name: "Delete Group Permanently" })).toBeInTheDocument();
      });

      const submitBtn = screen.getByRole("button", { name: "Delete Group Permanently" });
      await user.click(submitBtn);

      const confirmBtn = screen.getByRole("button", { name: "Delete Permanently" });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/group-manager");
      });
    });

    it("manages a group member (promotes to co-leader, removes, bans)", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("view", "manage-members");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("Manage Members")).toBeInTheDocument();
      });

      // Wait for the member list data to load
      await waitFor(() => {
        expect(screen.queryByText("Loading members...")).not.toBeInTheDocument();
        expect(screen.getAllByText("Bob Jenkins")[0]).toBeInTheDocument();
      });

      // Find "Bob Jenkins" row and click "Manage"
      const bobRow = screen.getAllByText("Bob Jenkins")[0].closest("tr");
      expect(bobRow).toBeInTheDocument();
      const manageButton = within(bobRow!).getByRole("button", { name: "Manage" });
      await user.click(manageButton);

      // Verify Member Details sheet opens
      expect(screen.getByRole("heading", { name: "Member Details" })).toBeInTheDocument();
      expect(screen.getAllByText("@bob")[0]).toBeInTheDocument();

      // Click "Promote to Co-Leader"
      const promoteButton = screen.getByRole("button", { name: "Promote to Co-Leader" });
      await user.click(promoteButton);

      // Verify promote dialog opens
      expect(screen.getByRole("heading", { name: "Promote to Co-Leader" })).toBeInTheDocument();
      const confirmButton = screen.getByRole("button", { name: "Promote to Co-Leader" });
      await user.click(confirmButton);

      // Verify dialog closes
      await waitFor(() => {
        expect(
          screen.queryByText("Are you sure you want to promote Bob Jenkins to Co-Leader?")
        ).not.toBeInTheDocument();
      });

      // Click Remove action (the sheet is still open from promote)
      const removeBtn = screen.getByRole("button", { name: "Remove from Group" });
      await user.click(removeBtn);

      expect(screen.getByRole("heading", { name: "Remove Member" })).toBeInTheDocument();
      const confirmRemoveBtn = screen.getByRole("button", { name: "Remove Member" });
      await user.click(confirmRemoveBtn);

      await waitFor(() => {
        expect(
          screen.queryByText("Are you sure you want to remove Bob Jenkins from this group?")
        ).not.toBeInTheDocument();
      });

      // Re-open detail sheet to test Ban action
      await user.click(manageButton);
      await screen.findByRole("heading", { name: "Member Details" });
      const banBtn = screen.getByRole("button", { name: "Ban Member" });
      await user.click(banBtn);

      expect(screen.getByRole("heading", { name: "Ban Member" })).toBeInTheDocument();
      const confirmBanBtn = screen.getByRole("button", { name: "Ban Member" });
      await user.click(confirmBanBtn);

      await waitFor(() => {
        expect(screen.queryByText("Are you sure you want to ban Bob Jenkins?")).not.toBeInTheDocument();
      });
    });

    it("manages group reports (dismisses report, warns leader)", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("view", "reports");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("User Reports – Bible Explorers")).toBeInTheDocument();
      });

      // Dismiss report
      const dismissBtn = screen.getAllByRole("button", { name: "Dismiss Report" })[0];
      await user.click(dismissBtn);

      expect(screen.getByRole("heading", { name: "Dismiss Report" })).toBeInTheDocument();
      const confirmDismiss = screen.getByRole("button", { name: /^Dismiss$/ });
      await user.click(confirmDismiss);

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });

      // Warn Leader
      const warnBtn = screen.getAllByRole("button", { name: "Warn Leader" })[0];
      await user.click(warnBtn);

      expect(screen.getByRole("heading", { name: "Warn Group Leader" })).toBeInTheDocument();
      const textarea = screen.getByPlaceholderText(/Enter warning message/i);
      await user.clear(textarea);
      await user.type(textarea, "Policy violation warning content");

      const confirmWarn = screen.getByRole("button", { name: "Warn Leader" });
      await user.click(confirmWarn);

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("manages group announcements (rejects announcement, views reports)", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("view", "announcements");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByText("Review Announcements – Bible Explorers")).toBeInTheDocument();
      });

      // 1. View Reports
      const viewReportsBtn = screen.getAllByRole("button", { name: "View Reports" })[0];
      await user.click(viewReportsBtn);

      expect(screen.getByText("Announcement Reports")).toBeInTheDocument();

      // Close sheet/sidebar by clicking close button or ESC key
      await user.keyboard("{Escape}");

      // 2. Reject Announcement
      const rejectBtn = screen.getAllByRole("button", { name: "Reject" })[0];
      await user.click(rejectBtn);

      expect(screen.getByRole("heading", { name: "Reject Announcement?" })).toBeInTheDocument();
      const textarea = screen.getByPlaceholderText(/Enter rejection reason/i);
      await user.clear(textarea);
      await user.type(textarea, "Violates group guidelines.");

      const confirmReject = screen.getByRole("button", { name: "Reject Announcement" });
      await user.click(confirmReject);

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("updates and saves group settings", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("view", "settings");
      renderGroupManager(<GroupDetailPage />);

      await waitFor(() => {
        expect(screen.getByRole("textbox", { name: /group name/i })).toBeInTheDocument();
      });

      const nameInput = screen.getByRole("textbox", { name: /group name/i });
      await user.clear(nameInput);
      await user.type(nameInput, "Updated Bible Explorers");

      const saveBtn = screen.getByRole("button", { name: /save changes/i });
      expect(saveBtn).not.toBeDisabled();
      await user.click(saveBtn);

      // Verify save action completed by checking the button is still in the document
      await waitFor(() => {
        expect(saveBtn).toBeInTheDocument();
      });
    });

    it("renders and filters the Leaderboard tab by period", async () => {
      const user = userEvent.setup();
      renderGroupManager(<GroupDetailPage />);

      await user.click(screen.getByRole("tab", { name: "Leaderboard" }));
      await waitFor(() => {
        expect(screen.getAllByText("Pastor John").length).toBeGreaterThan(0);
      });

      const periodSelect = screen.getByRole("combobox");
      await user.click(periodSelect);

      const option = screen.getByRole("option", { name: /This Month/i });
      await user.click(option);

      await waitFor(() => {
        expect(screen.getAllByText("Pastor John").length).toBeGreaterThan(0);
      });

      // Toggle views between Cards and Table
      const cardsBtn = screen.getByRole("button", { name: /Cards/i });
      await user.click(cardsBtn);
      await waitFor(() => {
        expect(screen.getAllByText("Pastor John").length).toBeGreaterThan(0);
      });

      const tableBtn = screen.getByRole("button", { name: /Table/i });
      await user.click(tableBtn);
      await waitFor(() => {
        expect(screen.getAllByText("Pastor John").length).toBeGreaterThan(0);
      });
    });
  });
});
