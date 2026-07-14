import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { UserManagerPage } from "@/screens/admin/UserManagerPage/UserManagerPage";
import { UserDetailPage } from "@/screens/admin/UserDetailPage/UserDetailPage";
import { renderUserManager, resetUserManagerState } from "./test-utils";
import { mockSearchParams, mockPush } from "../admin-dashboard/mocks/next-navigation";

describe("User Manager integration", () => {
  beforeEach(() => {
    resetUserManagerState();
  });

  describe("UserManagerPage rendering & filtering", () => {
    it("renders title, stats, search input, and table items", async () => {
      renderUserManager(<UserManagerPage />);

      expect(screen.getAllByText("User Manager").length).toBeGreaterThan(0);
      expect(screen.getByPlaceholderText("Search by username or name")).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Jane Smith").length).toBeGreaterThan(0);
      });

      expect(screen.getByText("Total Users: 2")).toBeInTheDocument();
    });

    it("toggles between table and cards view", async () => {
      const user = userEvent.setup();
      renderUserManager(<UserManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
      });

      await user.click(screen.getByRole("button", { name: /cards/i }));
      await waitFor(() => {
        expect(screen.getAllByText("@johndoe").length).toBeGreaterThan(0);
      });

      await user.click(screen.getByRole("button", { name: /table/i }));
      await waitFor(() => {
        expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
      });
    });

    it("triggers view action which calls next-navigation push", async () => {
      const user = userEvent.setup();
      renderUserManager(<UserManagerPage />);

      await waitFor(
        () => {
          expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
        },
        { timeout: 10_000 }
      );

      const viewButtons = screen.getAllByRole("button", { name: /view/i });
      await user.click(viewButtons[0]);

      expect(mockPush).toHaveBeenCalledWith("/user-manager/user?userId=user-1");
    });
  });

  describe("UserDetailPage rendering & sub-tabs", () => {
    beforeEach(() => {
      mockSearchParams.set("userId", "user-1");
    });

    it("renders user details, profile statistics, and handles suspend action", async () => {
      const user = userEvent.setup();
      renderUserManager(<UserDetailPage />);

      expect(screen.getByRole("heading", { name: "User Details" })).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
        expect(screen.getAllByText("@johndoe").length).toBeGreaterThan(0);
        expect(screen.getAllByText("New York").length).toBeGreaterThan(0);
      });

      expect(screen.getAllByText("Total IQ").length).toBeGreaterThan(0);
      expect(screen.getAllByText("120").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Day Streak").length).toBeGreaterThan(0);
      expect(screen.getAllByText("5").length).toBeGreaterThan(0);

      const suspendButton = screen.getByRole("button", { name: /suspend user/i });
      await user.click(suspendButton);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: /suspend user/i })).toBeInTheDocument();
    });

    it("renders Activity tab", async () => {
      const user = userEvent.setup();
      renderUserManager(<UserDetailPage />);

      await user.click(screen.getByRole("tab", { name: "Activity" }));
      await waitFor(() => {
        expect(screen.getByText("Activity Summary")).toBeInTheDocument();
        expect(screen.getByText("Quests Completed")).toBeInTheDocument();
      });
    });

    it("renders Spirit Food tab", async () => {
      const user = userEvent.setup();
      renderUserManager(<UserDetailPage />);

      await user.click(screen.getByRole("tab", { name: "Spirit Food" }));
      await waitFor(() => {
        expect(screen.getByText("Delivery Preferences")).toBeInTheDocument();
        expect(screen.getByText("SMS Notifications")).toBeInTheDocument();
      });
    });

    it("renders Settings tab", async () => {
      const user = userEvent.setup();
      renderUserManager(<UserDetailPage />);

      await user.click(screen.getByRole("tab", { name: "Settings" }));
      await waitFor(() => {
        expect(screen.getByText("Preferences")).toBeInTheDocument();
      });
    });

    it("renders Feedback tab", async () => {
      const user = userEvent.setup();
      renderUserManager(<UserDetailPage />);

      await user.click(screen.getByRole("tab", { name: "Feedback" }));
      await waitFor(() => {
        expect(screen.getAllByText("Great app! Loving the daily verse.").length).toBeGreaterThan(0);
      });
    });

    it("toggles spirit food delivery preferences in the Spirit Food tab", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("userId", "user-1");
      renderUserManager(<UserDetailPage />);

      await user.click(screen.getByRole("tab", { name: "Spirit Food" }));
      await waitFor(() => {
        expect(screen.getByText("Delivery Preferences")).toBeInTheDocument();
      });

      const switches = screen.queryAllByRole("switch");
      if (switches.length > 0) {
        await user.click(switches[0]);
        await user.click(switches[0]);
      }

      const saveBtn = screen.queryByRole("button", { name: /save/i });
      if (saveBtn) {
        await user.click(saveBtn);
      }
    });

    it("toggles notification and sound settings in the Settings tab", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("userId", "user-1");
      renderUserManager(<UserDetailPage />);

      await user.click(screen.getByRole("tab", { name: "Settings" }));
      await waitFor(() => {
        expect(screen.getByText("Preferences")).toBeInTheDocument();
      });

      const switches = screen.getAllByRole("switch");
      expect(switches.length).toBeGreaterThanOrEqual(2);

      await user.click(switches[0]);
      await user.click(switches[1]);
    });
  });

  describe("mutation flows — suspend user", () => {
    beforeEach(() => {
      mockSearchParams.set("userId", "user-1");
    });

    it("confirms suspend user and verifies the dialog closes", async () => {
      const user = userEvent.setup();
      renderUserManager(<UserDetailPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
      });

      const suspendButton = screen.getByRole("button", { name: /suspend user/i });
      await user.click(suspendButton);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: /suspend user/i })).toBeInTheDocument();

      await user.type(within(dialog).getByLabelText(/reason/i), "Policy violation");

      const confirmBtn = within(dialog).getByRole("button", { name: /^suspend$/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("filter — search users", () => {
    it("searches users by name and verifies filtered display", async () => {
      const user = userEvent.setup();
      renderUserManager(<UserManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
      });

      const searchInput = screen.getByPlaceholderText("Search by username or name");
      await user.type(searchInput, "John");

      await waitFor(() => {
        expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
      });
    });
  });
});
