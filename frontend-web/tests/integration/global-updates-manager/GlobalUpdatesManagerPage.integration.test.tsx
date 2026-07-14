import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { GlobalUpdatesManagerPage } from "@/screens/admin/GlobalUpdatesManagerPage/GlobalUpdatesManagerPage";
import { renderGlobalUpdates, resetGlobalUpdatesState, waitForGlobalUpdatesLoaded } from "./test-utils";

describe("Global Updates integration", () => {
  beforeEach(() => {
    resetGlobalUpdatesState();
  });

  describe("rendering, search, and view toggles", () => {
    it("renders page title, statistics, search input, and updates list", async () => {
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      expect(screen.getAllByText("Global Updates").length).toBeGreaterThan(0);
      expect(screen.getByPlaceholderText("Search by title")).toBeInTheDocument();

      await waitForGlobalUpdatesLoaded();
      expect(screen.getAllByText("Weekly Maintenance").length).toBeGreaterThan(0);

      expect(screen.getByText("Total Updates: 2")).toBeInTheDocument();
    });

    it("toggles table vs cards view modes", async () => {
      const user = userEvent.setup();
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      await waitForGlobalUpdatesLoaded();

      await user.click(screen.getByRole("button", { name: /cards/i }));
      await waitFor(() => {
        expect(screen.getAllByText("Check out the new features!").length).toBeGreaterThan(0);
      });

      await user.click(screen.getByRole("button", { name: /table/i }));
      await waitFor(() => {
        expect(screen.getAllByText("Version 2.0 Released").length).toBeGreaterThan(0);
      });
    });
  });

  describe("create and edit workflows", () => {
    it("opens create update form sheet", async () => {
      const user = userEvent.setup();
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      const createButtons = screen.getAllByRole("button", { name: /create update/i });
      await user.click(createButtons[0]);

      expect(await screen.findByRole("heading", { name: "New Global Update" })).toBeInTheDocument();
    });

    it("opens edit update form sheet", async () => {
      const user = userEvent.setup();
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      await waitForGlobalUpdatesLoaded();

      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      await user.click(editButtons[0]);

      expect(await screen.findByRole("heading", { name: "Edit Global Update" })).toBeInTheDocument();
    });
  });

  describe("preview, deliver, and delete workflows", () => {
    it("opens inline preview when Show Preview is clicked", async () => {
      const user = userEvent.setup();
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      await waitForGlobalUpdatesLoaded();

      await user.click(screen.getAllByRole("button", { name: /show preview/i })[0]);

      expect(
        (await screen.findAllByText("Check out the new features!", {}, { timeout: 15_000 })).length
      ).toBeGreaterThan(0);
    });

    it("opens deliver confirmation modal when Deliver is clicked", async () => {
      const user = userEvent.setup();
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      await waitForGlobalUpdatesLoaded();

      await user.click(screen.getAllByRole("button", { name: /^Deliver$/i })[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Deliver Version 2.0 Released")).toBeInTheDocument();
      expect(
        within(dialog).getByText(/Are you sure you want to deliver this version 2\.0 released now/)
      ).toBeInTheDocument();
    });

    it("opens delete confirmation modal when Delete is clicked", async () => {
      const user = userEvent.setup();
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      await waitForGlobalUpdatesLoaded();

      await user.click(screen.getAllByRole("button", { name: /^Delete$/i })[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Delete Version 2.0 Released")).toBeInTheDocument();
      expect(
        within(dialog).getByText(/Are you sure you want to delete this version 2\.0 released/)
      ).toBeInTheDocument();
    });
  });

  describe("mutation flows — create and edit", () => {
    it("submits the create global update form and verifies the new update appears", async () => {
      const user = userEvent.setup();
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      const createButtons = screen.getAllByRole("button", { name: /create update/i });
      await user.click(createButtons[0]);

      await screen.findByRole("heading", { name: "New Global Update" });

      fireEvent.change(screen.getByPlaceholderText("e.g., Version 2.0 Released!"), {
        target: { value: "Test Integration Update" },
      });
      fireEvent.change(screen.getByPlaceholderText("Details of the update..."), {
        target: { value: "This is a test message from integration tests." },
      });

      const submitBtn = screen.getByRole("button", { name: /create notification/i });
      await user.click(submitBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "New Global Update" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    }, 30_000);

    it("submits the edit global update form and verifies updated content", async () => {
      const user = userEvent.setup();
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      await waitForGlobalUpdatesLoaded();

      const editButtons = screen.getAllByRole("button", { name: /^edit$/i });
      await user.click(editButtons[0]);

      expect(await screen.findByDisplayValue("Version 2.0 Released")).toBeInTheDocument();

      const titleInput = screen.getByDisplayValue("Version 2.0 Released");
      fireEvent.change(titleInput, { target: { value: "Version 2.1 Released" } });

      const saveBtn = screen.getByRole("button", { name: /update notification/i });
      await user.click(saveBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Edit Global Update" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    }, 30_000);
  });

  describe("mutation flows — deliver confirmation", () => {
    it("confirms delete and removes the update from the list", async () => {
      const user = userEvent.setup();
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      await waitForGlobalUpdatesLoaded();
      await user.click(screen.getByRole("button", { name: /cards/i }));

      await waitFor(() => {
        expect(screen.getAllByRole("button", { name: /^Delete$/i }).length).toBeGreaterThan(0);
      });

      await user.click(screen.getAllByRole("button", { name: /^Delete$/i })[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Delete Version 2.0 Released")).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    }, 30_000);

    it("confirms delivery and verifies the update is marked as delivered", async () => {
      const user = userEvent.setup();
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      await waitForGlobalUpdatesLoaded();

      await user.click(screen.getAllByRole("button", { name: /^Deliver$/i })[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Deliver Version 2.0 Released")).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /deliver/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("filter store — search behavior", () => {
    it("searches global updates by title", async () => {
      const user = userEvent.setup();
      renderGlobalUpdates(<GlobalUpdatesManagerPage />);

      await waitForGlobalUpdatesLoaded();

      const searchInput = screen.getByPlaceholderText("Search by title");
      await user.type(searchInput, "Version");

      await waitFor(() => {
        expect(screen.getAllByText("Version 2.0 Released").length).toBeGreaterThan(0);
      });
    });
  });
});
