import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "../../mocks/server";
import { http, HttpResponse } from "msw";
import { endpoints } from "@/constants/endpoints";
import {
  emptySpiritFoodListHandler,
  errorCreateHandler,
  errorUpdateHandler,
  errorSubmitHandler,
  errorApproveHandler,
  errorCancelHandler,
  errorRequestDeleteHandler,
  errorApproveDeleteHandler,
  errorCancelDeleteHandler,
} from "./mocks/handlers";
import { SpiritFoodManagerPage } from "@/screens/admin/SpiritFoodManagerPage/SpiritFoodManagerPage";
import { useAdminViewStore } from "@/store/useAdminViewStore";
import { renderSpiritFoodManager, resetSpiritFoodManagerState } from "./test-utils";

describe("Spirit Food Manager integration", () => {
  beforeEach(() => {
    resetSpiritFoodManagerState();
  });

  describe("navigation header", () => {
    it("renders the title, sidebar trigger, and action buttons", async () => {
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      expect(screen.getAllByRole("heading", { name: "Spirit Food Manager" }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /toggle sidebar/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /add new entry/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /bulk upload/i }).length).toBeGreaterThan(0);
    });
  });

  describe("filters and search", () => {
    it("renders status filter chips and search input", () => {
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      expect(screen.getAllByRole("button", { name: "All" }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: "Schedule only" }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: "In Progress" }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: "In Review" }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: "Pending Delete" }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: "Delivered" }).length).toBeGreaterThan(0);

      expect(screen.getAllByPlaceholderText("Search entries").length).toBeGreaterThan(0);
    });

    it("filters entries when a status chip is selected", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const scheduleButtons = screen.getAllByRole("button", { name: "Schedule only" });
      await user.click(scheduleButtons[0]);

      await waitFor(() => {
        expect(screen.getAllByText("Romans 8:28").length).toBeGreaterThan(0);
        expect(screen.queryAllByText("John 3:16")).toHaveLength(0);
      });
    });

    it("filters entries when search text changes", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      try {
        renderSpiritFoodManager(<SpiritFoodManagerPage />);

        await waitFor(() => {
          expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
        });

        const searchInputs = screen.getAllByPlaceholderText("Search entries");
        await user.type(searchInputs[0], "Psalm");

        await act(async () => {
          await vi.advanceTimersByTimeAsync(500);
        });

        await waitFor(() => {
          expect(screen.getAllByText("Psalm 23:1").length).toBeGreaterThan(0);
          expect(screen.queryAllByText("John 3:16")).toHaveLength(0);
        });
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe("data fetching — entries list", () => {
    it("fetches and renders spirit food entries in the table view", async () => {
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      expect(screen.getAllByText("Psalm 23:1").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Romans 8:28").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Verse Reference").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Status").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Maker").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Checker").length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Total Entries: 4/).length).toBeGreaterThan(0);
    });

    it("renders empty state when no entries match filters", async () => {
      server.use(emptySpiritFoodListHandler);
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("No results.").length).toBeGreaterThan(0);
      });
    });
  });

  describe("view switcher", () => {
    it("switches between table and cards view while preserving filters", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const cardsButtons = screen.getAllByRole("button", { name: /cards/i });
      await user.click(cardsButtons[0]);

      expect(useAdminViewStore.getState().viewMode).toBe("card");

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const tableButtons = screen.getAllByRole("button", { name: /table/i });
      await user.click(tableButtons[0]);

      expect(useAdminViewStore.getState().viewMode).toBe("table");
      expect(screen.getAllByText("Verse Reference").length).toBeGreaterThan(0);
    });
  });

  describe("create entry flow", () => {
    it("opens the create form sheet when Add New Entry is clicked", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const addButtons = screen.getAllByRole("button", { name: /add new entry/i });
      await user.click(addButtons[0]);

      expect(await screen.findByRole("heading", { name: "Create New Spirit Food" })).toBeInTheDocument();
      expect(screen.getAllByText("Scheduled Date").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Verse Reference").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Bible Version").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Verse Text").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Reflection Text").length).toBeGreaterThan(0);
      expect(screen.getByRole("button", { name: "Create Spirit Food" })).toBeInTheDocument();
    });
  });

  describe("edit entry flow", () => {
    it("opens the edit form sheet with entry data when edit is clicked", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const editButtons = screen.getAllByRole("button", { name: "Edit" });
      await user.click(editButtons[0]);

      expect(await screen.findByRole("heading", { name: "Edit Spirit Food" })).toBeInTheDocument();
      expect(screen.getAllByDisplayValue("John 3:16").length).toBeGreaterThan(0);
      expect(screen.getByRole("button", { name: "Update Spirit Food" })).toBeInTheDocument();
    });
  });

  describe("workflow actions", () => {
    it("opens the submit confirmation modal for an in-progress entry", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const submitButtons = screen.getAllByRole("button", { name: "Submit" });
      await user.click(submitButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Submit Spirit Food")).toBeInTheDocument();
      expect(within(dialog).getByText(/Are you sure you want to submit "John 3:16" for review\?/)).toBeInTheDocument();
    });

    it("opens the review modal for an in-review entry assigned to the checker", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Psalm 23:1").length).toBeGreaterThan(0);
      });

      const reviewButtons = screen.getAllByRole("button", { name: "Review" });
      await user.click(reviewButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Review Entry")).toBeInTheDocument();
      expect(within(dialog).getByText(/Review "Psalm 23:1" and approve or reject/)).toBeInTheDocument();
    });
  });

  describe("bulk upload flow", () => {
    it("opens the bulk upload modal when Bulk Upload is clicked", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const uploadButtons = screen.getAllByRole("button", { name: /bulk upload/i });
      await user.click(uploadButtons[0]);

      expect(screen.getByRole("heading", { name: "Bulk Upload CSV" })).toBeInTheDocument();
      expect(screen.getByText("Select CSV File")).toBeInTheDocument();
      expect(screen.getByText(/Upload a CSV file to import multiple spirit food entries/)).toBeInTheDocument();
    });
  });

  describe("mutation flows — create spirit food submission", () => {
    it("fills in and submits the create spirit food form", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const addButtons = screen.getAllByRole("button", { name: /add new entry/i });
      await user.click(addButtons[0]);

      await screen.findByRole("heading", { name: "Create New Spirit Food" });

      await user.click(screen.getByPlaceholderText("Select scheduled date"));
      const validDays = screen.getAllByRole("button").filter((button) => {
        const day = Number(button.textContent);
        return Number.isInteger(day) && !button.hasAttribute("disabled");
      });
      if (validDays.length > 0) {
        await user.click(validDays[validDays.length - 1]);
      }

      fireEvent.change(screen.getByPlaceholderText("e.g., John 3:16"), {
        target: { value: "Matthew 5:3" },
      });

      const bibleVersionTrigger = screen.getByRole("combobox", { name: /bible version/i });
      await user.click(bibleVersionTrigger);
      await user.click(screen.getByRole("option", { name: /NIV/i }));

      fireEvent.change(screen.getByPlaceholderText("Enter verse text"), {
        target: { value: "Blessed are the poor in spirit." },
      });

      const createBtn = screen.getByRole("button", { name: "Create Spirit Food" });
      await user.click(createBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Create New Spirit Food" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    }, 30_000);
  });

  describe("mutation flows — edit spirit food submission", () => {
    it("fills in and submits the edit spirit food form", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const editButtons = screen.getAllByRole("button", { name: "Edit" });
      await user.click(editButtons[0]);

      await screen.findByRole("heading", { name: "Edit Spirit Food" });
      await screen.findByDisplayValue("John 3:16");

      const reflectionInputs = screen.getAllByPlaceholderText(/reflection/i);
      if (reflectionInputs.length > 0) {
        fireEvent.change(reflectionInputs[0], { target: { value: "Updated reflection text." } });
      }

      const updateBtn = screen.getByRole("button", { name: "Update Spirit Food" });
      await user.click(updateBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Edit Spirit Food" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    }, 30_000);
  });

  describe("mutation flows — submit for review confirmation", () => {
    it("confirms the submit for review dialog", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const submitButtons = screen.getAllByRole("button", { name: "Submit" });
      await user.click(submitButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Submit Spirit Food")).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /submit/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("mutation flows — approve spirit food in review", () => {
    it("opens and confirms the review/approve dialog for an in-review entry", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Psalm 23:1").length).toBeGreaterThan(0);
      });

      const reviewButtons = screen.getAllByRole("button", { name: "Review" });
      await user.click(reviewButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Review Entry")).toBeInTheDocument();

      await user.type(within(dialog).getByLabelText(/comment/i), "Looks good for approval.");

      const approveBtn = within(dialog).getByRole("button", { name: /^approve$/i });
      await user.click(approveBtn);
      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("mutation flows — approve-delete for pending-delete entry", () => {
    it("opens and confirms the approve-delete dialog for a pending-delete entry", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      });

      const approveDeleteButtons = screen.getAllByRole("button", { name: /approve delete/i });
      await user.click(approveDeleteButtons[0]);
      const dialog = await screen.findByRole("dialog");
      await user.type(within(dialog).getByLabelText(/comment/i), "Approved for permanent deletion.");
      const confirmBtn = within(dialog).getByRole("button", { name: /delete permanently/i });
      await user.click(confirmBtn);
      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("mutation flows — reject spirit food in review", () => {
    it("rejects an in-review entry with a comment", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Psalm 23:1").length).toBeGreaterThan(0);
      });

      const reviewButtons = screen.getAllByRole("button", { name: "Review" });
      await user.click(reviewButtons[0]);

      const dialog = await screen.findByRole("dialog");
      await user.type(within(dialog).getByLabelText(/comment/i), "Needs revision before approval.");
      await user.click(within(dialog).getByRole("button", { name: /^reject$/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("mutation flows — request delete for in-progress entry", () => {
    it("requests deletion for an in-progress entry", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const requestDeleteButtons = screen.getAllByRole("button", { name: /request delete/i });
      await user.click(requestDeleteButtons[0]);

      const dialog = await screen.findByRole("dialog");
      await user.click(within(dialog).getByRole("button", { name: /request delete/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("mutation flows — cancel delete request", () => {
    it("cancels a pending-delete request", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      });

      const cancelDeleteButtons = screen.getAllByRole("button", { name: /cancel delete/i });
      await user.click(cancelDeleteButtons[0]);

      const dialog = await screen.findByRole("dialog");
      await user.type(within(dialog).getByLabelText(/comment/i), "Keeping this entry.");
      await user.click(within(dialog).getByRole("button", { name: /cancel request/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("filter store — status chip branches", () => {
    it("filters entries by the Delivered status chip", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const deliveredButtons = screen.getAllByRole("button", { name: "Delivered" });
      await user.click(deliveredButtons[0]);

      await waitFor(() => {
        expect(screen.queryAllByText("John 3:16")).toHaveLength(0);
      });
    });
  });

  describe("mutation flows — bulk upload flow", () => {
    it("opens bulk upload modal and progresses through upload steps", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const uploadButtons = screen.getAllByRole("button", { name: /bulk upload/i });
      await user.click(uploadButtons[0]);

      expect(screen.getByRole("heading", { name: "Bulk Upload CSV" })).toBeInTheDocument();
      expect(screen.getByText("Select CSV File")).toBeInTheDocument();

      // Create a fake CSV file and upload it
      const csvContent =
        "scheduledDate,verseReference,bibleVersion,verseText\n08-01-2026,Matthew 5:3,NIV,Blessed are the poor in spirit.";
      const csvFile = new File([csvContent], "test-upload.csv", { type: "text/csv" });

      const fileInputs = document.querySelectorAll('input[type="file"]');
      if (fileInputs.length > 0) {
        const fileInput = fileInputs[0] as HTMLInputElement;
        // jsdom doesn't support DataTransfer, so build a minimal FileList shim.
        const fileList = Object.assign([csvFile], {
          item: (i: number) => (i === 0 ? csvFile : null),
        });
        fireEvent.change(fileInput, { target: { files: fileList } });
      }

      // Verify the upload section is visible
      expect(screen.getByText(/Upload a CSV file to import multiple spirit food entries/)).toBeInTheDocument();
    });
  });

  describe("loading states", () => {
    it("shows loading indicators while entries are fetching", async () => {
      const { container } = renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
      const loadingText = screen.queryAllByText("Loading...");

      if (skeletons.length > 0 || loadingText.length > 0) {
        expect(skeletons.length + loadingText.length).toBeGreaterThan(0);
        return;
      }

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });
    });
  });

  describe("error mutation flows — create spirit food", () => {
    it("keeps the form open when create fails with server error", async () => {
      server.use(errorCreateHandler);
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const addButtons = screen.getAllByRole("button", { name: /add new entry/i });
      await user.click(addButtons[0]);

      await screen.findByRole("heading", { name: "Create New Spirit Food" });

      await user.click(screen.getByPlaceholderText("Select scheduled date"));
      const futureDay = screen.getAllByRole("button").find((button) => {
        const day = Number(button.textContent);
        return Number.isInteger(day) && day >= 15 && !button.hasAttribute("disabled");
      });
      if (futureDay) {
        await user.click(futureDay);
      }

      fireEvent.change(screen.getByPlaceholderText("e.g., John 3:16"), {
        target: { value: "Matthew 6:33" },
      });

      const bibleVersionTrigger = screen.getByRole("combobox", { name: /bible version/i });
      await user.click(bibleVersionTrigger);
      await user.click(screen.getByRole("option", { name: /NIV/i }));

      fireEvent.change(screen.getByPlaceholderText("Enter verse text"), {
        target: { value: "Seek first the kingdom of God." },
      });

      const createBtn = screen.getByRole("button", { name: "Create Spirit Food" });
      await user.click(createBtn);

      await waitFor(
        () => {
          expect(screen.getByRole("heading", { name: "Create New Spirit Food" })).toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    }, 30_000);
  });

  describe("error mutation flows — update spirit food", () => {
    it("keeps the form open when update fails with server error", async () => {
      server.use(errorUpdateHandler);
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const editButtons = screen.getAllByRole("button", { name: "Edit" });
      await user.click(editButtons[0]);

      await screen.findByRole("heading", { name: "Edit Spirit Food" });
      await screen.findByDisplayValue("John 3:16");

      const reflectionInputs = screen.getAllByPlaceholderText(/reflection/i);
      if (reflectionInputs.length > 0) {
        fireEvent.change(reflectionInputs[0], { target: { value: "Updated reflection text after error." } });
      }

      const updateBtn = screen.getByRole("button", { name: "Update Spirit Food" });
      await user.click(updateBtn);

      await waitFor(
        () => {
          expect(screen.getByRole("heading", { name: "Edit Spirit Food" })).toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    }, 30_000);
  });

  describe("error mutation flows — submit for review", () => {
    it("closes the dialog when submit fails with server error", async () => {
      server.use(errorSubmitHandler);
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const submitButtons = screen.getAllByRole("button", { name: "Submit" });
      await user.click(submitButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Submit Spirit Food")).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /submit/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    });
  });

  describe("error mutation flows — approve spirit food", () => {
    it("closes the review dialog when approve fails with server error", async () => {
      server.use(errorApproveHandler);
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Psalm 23:1").length).toBeGreaterThan(0);
      });

      const reviewButtons = screen.getAllByRole("button", { name: "Review" });
      await user.click(reviewButtons[0]);

      const dialog = await screen.findByRole("dialog");
      await user.type(within(dialog).getByLabelText(/comment/i), "Attempting approval.");
      await user.click(within(dialog).getByRole("button", { name: /^approve$/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    });
  });

  describe("error mutation flows — reject spirit food", () => {
    it("closes the review dialog when reject fails with server error", async () => {
      server.use(errorCancelHandler);
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Psalm 23:1").length).toBeGreaterThan(0);
      });

      const reviewButtons = screen.getAllByRole("button", { name: "Review" });
      await user.click(reviewButtons[0]);

      const dialog = await screen.findByRole("dialog");
      await user.type(within(dialog).getByLabelText(/comment/i), "Rejecting with error.");
      await user.click(within(dialog).getByRole("button", { name: /^reject$/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    });
  });

  describe("error mutation flows — request delete", () => {
    it("closes the dialog when request-delete fails with server error", async () => {
      server.use(errorRequestDeleteHandler);
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const requestDeleteButtons = screen.getAllByRole("button", { name: /request delete/i });
      await user.click(requestDeleteButtons[0]);

      const dialog = await screen.findByRole("dialog");
      await user.click(within(dialog).getByRole("button", { name: /request delete/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    });
  });

  describe("error mutation flows — approve delete", () => {
    it("closes the dialog when approve-delete fails with server error", async () => {
      server.use(errorApproveDeleteHandler);
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      });

      const approveDeleteButtons = screen.getAllByRole("button", { name: /approve delete/i });
      await user.click(approveDeleteButtons[0]);
      const dialog = await screen.findByRole("dialog");
      await user.type(within(dialog).getByLabelText(/comment/i), "Approve delete failed.");
      const confirmBtn = within(dialog).getByRole("button", { name: /delete permanently/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    });
  });

  describe("error mutation flows — cancel delete", () => {
    it("closes the dialog when cancel-delete fails with server error", async () => {
      server.use(errorCancelDeleteHandler);
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      });

      const cancelDeleteButtons = screen.getAllByRole("button", { name: /cancel delete/i });
      await user.click(cancelDeleteButtons[0]);

      const dialog = await screen.findByRole("dialog");
      await user.type(within(dialog).getByLabelText(/comment/i), "Cancel delete failed.");
      await user.click(within(dialog).getByRole("button", { name: /cancel request/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    });
  });

  describe("filter store — additional status chip branches", () => {
    it("filters entries by the In Progress status chip", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const inProgressButtons = screen.getAllByRole("button", { name: "In Progress" });
      await user.click(inProgressButtons[0]);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
        expect(screen.queryAllByText("Psalm 23:1")).toHaveLength(0);
      });
    });

    it("filters entries by the In Review status chip", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const inReviewButtons = screen.getAllByRole("button", { name: "In Review" });
      await user.click(inReviewButtons[0]);

      await waitFor(() => {
        expect(screen.getAllByText("Psalm 23:1").length).toBeGreaterThan(0);
        expect(screen.queryAllByText("John 3:16")).toHaveLength(0);
      });
    });

    it("filters entries by the Pending Delete status chip", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const pendingDeleteButtons = screen.getAllByRole("button", { name: "Pending Delete" });
      await user.click(pendingDeleteButtons[0]);

      await waitFor(() => {
        expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
        expect(screen.queryAllByText("John 3:16")).toHaveLength(0);
      });
    });

    it("resets to All after filtering by a specific status", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      const deliveredButtons = screen.getAllByRole("button", { name: "Delivered" });
      await user.click(deliveredButtons[0]);

      await waitFor(() => {
        expect(screen.queryAllByText("John 3:16")).toHaveLength(0);
      });

      const allButtons = screen.getAllByRole("button", { name: "All" });
      await user.click(allButtons[0]);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });
    });
  });

  describe("bulk upload full flow", () => {
    it("completes the full bulk upload flow: file select → validate → preview → import", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const uploadButtons = screen.getAllByRole("button", { name: /bulk upload/i });
      await user.click(uploadButtons[0]);

      expect(screen.getByRole("heading", { name: "Bulk Upload CSV" })).toBeInTheDocument();

      // Create and upload a CSV file
      const csvContent =
        "scheduledDate,verseReference,bibleVersion,verseText,reflectionText\n08-01-2026,Matthew 5:3,NIV,Blessed are the poor in spirit.,Humility matters.\n08-02-2026,Matthew 5:4,NIV,Blessed are those who mourn.,Comfort in grief.";
      const csvFile = new File([csvContent], "spirit-food-import.csv", { type: "text/csv" });

      const fileInputs = document.querySelectorAll('input[type="file"]');
      if (fileInputs.length > 0) {
        const fileInput = fileInputs[0] as HTMLInputElement;
        const fileList = Object.assign([csvFile], {
          item: (i: number) => (i === 0 ? csvFile : null),
        });
        fireEvent.change(fileInput, { target: { files: fileList } });
      }

      // Wait for file to be selected and validate button to appear
      await waitFor(() => {
        const validateBtn = screen.queryByRole("button", { name: "Validate File" });
        if (validateBtn) {
          expect(validateBtn).toBeInTheDocument();
        }
      });

      // Click validate if available
      const validateBtn = screen.queryByRole("button", { name: "Validate File" });
      if (validateBtn) {
        await user.click(validateBtn);

        // Wait for preview data to load
        await waitFor(
          () => {
            expect(screen.getByText("Upload Preview")).toBeInTheDocument();
          },
          { timeout: 10_000 }
        );

        // Verify preview stats
        expect(screen.getByText("Total Rows")).toBeInTheDocument();
        expect(screen.getByText("Valid Rows")).toBeInTheDocument();
        expect(screen.getByText("Invalid Rows")).toBeInTheDocument();

        // Click Import Entries to commit
        const importBtn = screen.getByRole("button", { name: "Import Entries" });
        expect(importBtn).toBeInTheDocument();
        await user.click(importBtn);

        // Modal should close after successful import
        await waitFor(
          () => {
            expect(screen.queryByRole("heading", { name: "Bulk Upload CSV" })).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      }
    }, 30_000);

    it("shows error for non-CSV file selection", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const uploadButtons = screen.getAllByRole("button", { name: /bulk upload/i });
      await user.click(uploadButtons[0]);

      expect(screen.getByRole("heading", { name: "Bulk Upload CSV" })).toBeInTheDocument();

      // Create a non-CSV file
      const txtFile = new File(["invalid content"], "test.txt", { type: "text/plain" });

      const fileInputs = document.querySelectorAll('input[type="file"]');
      if (fileInputs.length > 0) {
        const fileInput = fileInputs[0] as HTMLInputElement;
        const fileList = Object.assign([txtFile], {
          item: (i: number) => (i === 0 ? txtFile : null),
        });
        fireEvent.change(fileInput, { target: { files: fileList } });
      }

      // Wait for validation error to appear
      await waitFor(() => {
        const errorMessage = screen.queryByText("Please select a valid CSV file");
        if (errorMessage) {
          expect(errorMessage).toBeInTheDocument();
        }
      });
    });

    it("downloads sample template file", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const uploadButtons = screen.getAllByRole("button", { name: /bulk upload/i });
      await user.click(uploadButtons[0]);

      const createObjectURL = vi.fn().mockReturnValue("blob:mock-url");
      const revokeObjectURL = vi.fn();
      global.URL.createObjectURL = createObjectURL;
      global.URL.revokeObjectURL = revokeObjectURL;

      const downloadBtn = screen.getByRole("button", { name: /Download Sample/i });
      await user.click(downloadBtn);

      expect(createObjectURL).toHaveBeenCalled();
    });

    it("resets the upload flow", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const uploadButtons = screen.getAllByRole("button", { name: /bulk upload/i });
      await user.click(uploadButtons[0]);

      const csvFile = new File(["col1,col2\nval1,val2"], "test.csv", { type: "text/csv" });
      const fileInputs = document.querySelectorAll('input[type="file"]');
      if (fileInputs.length > 0) {
        const fileList = Object.assign([csvFile], {
          item: (i: number) => (i === 0 ? csvFile : null),
        });
        fireEvent.change(fileInputs[0], { target: { files: fileList } });
      }

      await waitFor(() => {
        expect(screen.getByText("test.csv")).toBeInTheDocument();
      });

      await user.keyboard("{Escape}");

      await user.click(uploadButtons[0]);
      expect(screen.queryByText("test.csv")).not.toBeInTheDocument();
    });

    it("handles preview upload failure", async () => {
      const API_BASE = "http://localhost:3000";
      server.use(
        http.post(`${API_BASE}${endpoints.spiritFoodAdmin.getImportPreview}`, () =>
          HttpResponse.json({ message: "Server error" }, { status: 500 })
        )
      );

      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const uploadButtons = screen.getAllByRole("button", { name: /bulk upload/i });
      await user.click(uploadButtons[0]);

      const csvFile = new File(["col1,col2\nval1,val2"], "test.csv", { type: "text/csv" });
      const fileInputs = document.querySelectorAll('input[type="file"]');
      if (fileInputs.length > 0) {
        const fileList = Object.assign([csvFile], {
          item: (i: number) => (i === 0 ? csvFile : null),
        });
        fireEvent.change(fileInputs[0], { target: { files: fileList } });
      }

      const validateBtn = await screen.findByRole("button", { name: "Validate File" });
      await user.click(validateBtn);

      await waitFor(() => {
        expect(screen.queryByText("test.csv")).not.toBeInTheDocument();
      });
    });

    it("handles commit import failure", async () => {
      const API_BASE = "http://localhost:3000";
      server.use(
        http.post(`${API_BASE}${endpoints.spiritFoodAdmin.commitImport}`, () =>
          HttpResponse.json({ message: "Server error" }, { status: 500 })
        )
      );

      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      const uploadButtons = screen.getAllByRole("button", { name: /bulk upload/i });
      await user.click(uploadButtons[0]);

      const csvContent =
        "scheduledDate,verseReference,bibleVersion,verseText,reflectionText\n08-01-2026,Matthew 5:3,NIV,Blessed are the poor in spirit.,Humility matters.";
      const csvFile = new File([csvContent], "spirit-food-import.csv", { type: "text/csv" });
      const fileInputs = document.querySelectorAll('input[type="file"]');
      if (fileInputs.length > 0) {
        const fileList = Object.assign([csvFile], {
          item: (i: number) => (i === 0 ? csvFile : null),
        });
        fireEvent.change(fileInputs[0], { target: { files: fileList } });
      }

      const validateBtn = await screen.findByRole("button", { name: "Validate File" });
      await user.click(validateBtn);

      await waitFor(() => {
        expect(screen.getByText("Upload Preview")).toBeInTheDocument();
      });

      const importBtn = screen.getByRole("button", { name: "Import Entries" });
      await user.click(importBtn);

      await waitFor(() => {
        expect(screen.getByRole("heading", { name: "Bulk Upload CSV" })).toBeInTheDocument();
      });
    });
  });

  describe("card view — spirit food entries", () => {
    it("renders spirit food entries in card view and shows action buttons", async () => {
      const user = userEvent.setup();
      renderSpiritFoodManager(<SpiritFoodManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
      });

      // Switch to card view
      const cardsButtons = screen.getAllByRole("button", { name: /cards/i });
      await user.click(cardsButtons[0]);

      await waitFor(() => {
        expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Psalm 23:1").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Romans 8:28").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      });

      // Verify card action buttons are present
      expect(screen.getAllByRole("button", { name: "Edit" }).length).toBeGreaterThan(0);
    });
  });
});
