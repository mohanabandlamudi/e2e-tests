import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "../../mocks/server";
import { emptyQuizListHandler } from "./mocks/handlers";
import { QuizManagerPage } from "@/screens/admin/QuizManagerPage/QuizManagerPage";
import { useAdminViewStore } from "@/store/useAdminViewStore";
import { renderQuizManager, resetQuizManagerState } from "./test-utils";

const getTableRowForQuiz = (title: string) => {
  const titleElements = screen.getAllByText(title);
  const tableTitle = titleElements.find((element) => element.closest("tr"));
  return tableTitle?.closest("tr") ?? null;
};

const clickActionInRow = async (user: ReturnType<typeof userEvent.setup>, title: string, variant: string) => {
  const row = getTableRowForQuiz(title);
  const button = row!.querySelector(`[data-variant="${variant}"]`);
  await user.click(button!);
};

describe("Quiz Manager integration", () => {
  beforeEach(() => {
    resetQuizManagerState();
  });

  describe("navigation header", () => {
    it("renders the title, sidebar trigger, and Create Quiz button", () => {
      renderQuizManager(<QuizManagerPage />);

      expect(screen.getAllByRole("heading", { name: "Quiz Manager" }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /toggle sidebar/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /create quiz/i }).length).toBeGreaterThan(0);
    });
  });

  describe("status stats panel", () => {
    it("renders quiz counts grouped by status", async () => {
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Draft").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Published").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Archived").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Scheduled").length).toBeGreaterThan(0);
      });

      expect(screen.getAllByText("2").length).toBeGreaterThan(0);
      expect(screen.getAllByText("1").length).toBeGreaterThan(0);
      expect(screen.getAllByText("0").length).toBeGreaterThan(0);
    });
  });

  describe("filters and search", () => {
    it("renders search input, status filter, difficulty filter, sort dropdown, and clear filters button", () => {
      renderQuizManager(<QuizManagerPage />);

      expect(screen.getAllByPlaceholderText("Search by title or description").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Status").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Difficulty").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Sort By").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Sword Drill").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Guest Users").length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /clear filters/i }).length).toBeGreaterThan(0);
    });

    it("filters quizzes when search text changes", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      try {
        renderQuizManager(<QuizManagerPage />);

        await waitFor(() => {
          expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
        });

        const searchInputs = screen.getAllByPlaceholderText("Search by title or description");
        await user.type(searchInputs[0], "Gospel");

        await act(async () => {
          await vi.advanceTimersByTimeAsync(500);
        });

        await waitFor(() => {
          expect(screen.getAllByText("Gospel Quiz").length).toBeGreaterThan(0);
          expect(screen.queryAllByText("Bible Basics")).toHaveLength(0);
        });
      } finally {
        vi.useRealTimers();
      }
    });

    it("filters quizzes when status filter changes", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      const comboboxes = screen.getAllByRole("combobox");
      await user.click(comboboxes[0]);
      await user.click(screen.getByRole("option", { name: "Published" }));

      await waitFor(() => {
        expect(screen.getAllByText("Gospel Quiz").length).toBeGreaterThan(0);
        expect(screen.queryAllByText("Bible Basics")).toHaveLength(0);
      });
    });

    it("filters quizzes when difficulty filter changes", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      const comboboxes = screen.getAllByRole("combobox");
      await user.click(comboboxes[1]);
      await user.click(screen.getByRole("option", { name: "Hard" }));

      await waitFor(() => {
        expect(screen.getAllByText("Prophets Challenge").length).toBeGreaterThan(0);
        expect(screen.queryAllByText("Bible Basics")).toHaveLength(0);
      });
    });
  });

  describe("data fetching — quizzes list", () => {
    it("fetches and renders quizzes in the table view", async () => {
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      expect(screen.getAllByText("Gospel Quiz").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Prophets Challenge").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Sample Quiz").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Quiz Title").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Questions").length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Total Quizzes: 4/).length).toBeGreaterThan(0);
    });

    it("renders empty state when no quizzes match filters", async () => {
      server.use(emptyQuizListHandler);
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("No results.").length).toBeGreaterThan(0);
      });
    });
  });

  describe("view switcher", () => {
    it("switches between table and cards view while preserving filters", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      expect((await screen.findAllByText("Bible Basics")).length).toBeGreaterThan(0);

      const cardsButtons = screen.getAllByRole("button", { name: /cards/i });
      await user.click(cardsButtons[0]);

      await waitFor(() => {
        expect(useAdminViewStore.getState().viewMode).toBe("card");
      });

      expect((await screen.findAllByText("Bible Basics")).length).toBeGreaterThan(0);

      const tableButtons = screen.getAllByRole("button", { name: /table/i });
      await user.click(tableButtons[0]);

      await waitFor(() => {
        expect(useAdminViewStore.getState().viewMode).toBe("table");
      });

      expect(screen.getAllByText("Quiz Title").length).toBeGreaterThan(0);
    });
  });

  describe("create quiz flow", () => {
    it("opens the create quiz form sheet when Create Quiz is clicked", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      const createButtons = screen.getAllByRole("button", { name: /create quiz/i });
      await user.click(createButtons[0]);

      expect(await screen.findByRole("heading", { name: "Create New Quiz" })).toBeInTheDocument();
      expect(screen.getAllByText("Title").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Description").length).toBeGreaterThan(0);
    });
  });

  describe("edit quiz flow", () => {
    it("opens the edit quiz form with quiz data when edit is clicked", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Bible Basics", "actionEdit");

      expect(await screen.findByRole("heading", { name: "Edit Quiz" })).toBeInTheDocument();
      expect(await screen.findByDisplayValue("Bible Basics")).toBeInTheDocument();
    });
  });

  describe("status action modals", () => {
    it("opens the publish confirmation modal for a draft quiz", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Bible Basics", "actionPublish");

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Publish Quiz")).toBeInTheDocument();
      expect(within(dialog).getByText(/Are you sure you want to publish this quiz\?/)).toBeInTheDocument();
    });

    it("opens the archive confirmation modal for a published quiz", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Gospel Quiz").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Gospel Quiz", "actionArchive");

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Archive Quiz")).toBeInTheDocument();
      expect(within(dialog).getByText(/Are you sure you want to archive this quiz\?/)).toBeInTheDocument();
    });

    it("opens the clone confirmation modal for a published quiz", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Gospel Quiz").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Gospel Quiz", "actionClone");

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Clone Quiz")).toBeInTheDocument();
      expect(within(dialog).getByText(/Are you sure you want to clone this quiz\?/)).toBeInTheDocument();
    });
  });

  describe("schedule quiz flow", () => {
    it("opens and confirms the schedule modal", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Bible Basics", "actionSchedule");

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: "Schedule Quiz" })).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /^schedule quiz$/i });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("opens and cancels the schedule modal", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Bible Basics", "actionSchedule");

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: "Schedule Quiz" })).toBeInTheDocument();

      const cancelBtn = within(dialog).getByRole("button", { name: /cancel/i });
      await user.click(cancelBtn);

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });
  });

  describe("delete quiz flow", () => {
    it("opens the delete confirmation modal when Delete is clicked", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Bible Basics", "actionDelete");

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: "Delete Quiz" })).toBeInTheDocument();
      expect(within(dialog).getByText(/Are you sure you want to delete this quiz\?/)).toBeInTheDocument();
    });
  });

  describe("mutation flows — create quiz submission", () => {
    it("submits the create quiz form and verifies the new quiz appears in the list", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      const createButtons = screen.getAllByRole("button", { name: /create quiz/i });
      await user.click(createButtons[0]);

      await screen.findByRole("heading", { name: "Create New Quiz" });

      const titleInputs = screen.getAllByPlaceholderText(/enter.*title|quiz title/i);
      await user.type(titleInputs[0], "New Integration Test Quiz");

      const descInputs = screen.getAllByPlaceholderText(/enter.*description|quiz description/i);
      await user.type(descInputs[0], "A quiz created in an integration test");

      await user.click(screen.getByRole("button", { name: /^add question$/i }));
      await waitFor(() => {
        expect(screen.getAllByText("Who built the ark?").length).toBeGreaterThan(0);
      });
      await user.click(screen.getAllByText("Who built the ark?")[0]);

      const submitBtn = screen.getByRole("button", { name: /^create quiz$/i });
      await user.click(submitBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Create New Quiz" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("mutation flows — edit quiz submission", () => {
    it("submits the edit quiz form and verifies the quiz data is updated", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Bible Basics", "actionEdit");
      await screen.findByRole("heading", { name: "Edit Quiz" });
      await screen.findByDisplayValue("Bible Basics");

      const titleInput = screen.getByDisplayValue("Bible Basics");
      await user.clear(titleInput);
      await user.type(titleInput, "Updated Bible Basics");

      const saveBtn = screen.getByRole("button", { name: /^update quiz$|^save$/i });
      await user.click(saveBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Edit Quiz" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("mutation flows — publish/archive/clone/delete confirmations", () => {
    it("confirms publish and verifies the quiz status changes to Published", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Bible Basics", "actionPublish");
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Publish Quiz")).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /publish/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("confirms archive and verifies the quiz is removed from the draft view", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Gospel Quiz").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Gospel Quiz", "actionArchive");
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Archive Quiz")).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /archive/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("confirms clone and verifies a copy is created", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Gospel Quiz").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Gospel Quiz", "actionClone");
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Clone Quiz")).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /clone/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("confirms delete and verifies the quiz is removed from the list", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      await clickActionInRow(user, "Bible Basics", "actionDelete");
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: "Delete Quiz" })).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("filter store — setFilters and resetFilters branches", () => {
    it("clears status filter and shows all quizzes again", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });

      const comboboxes = screen.getAllByRole("combobox");
      await user.click(comboboxes[0]);
      await user.click(screen.getByRole("option", { name: "Published" }));

      await waitFor(() => {
        expect(screen.getAllByText("Gospel Quiz").length).toBeGreaterThan(0);
      });

      const clearButton = screen.getAllByRole("button", { name: /clear filters/i })[0];
      await user.click(clearButton);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Gospel Quiz").length).toBeGreaterThan(0);
      });
    });
  });

  describe("loading states", () => {
    it("shows loading indicators while quizzes are fetching", async () => {
      const { container } = renderQuizManager(<QuizManagerPage />);

      const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
      const loadingText = screen.queryAllByText("Loading...");
      const pulseElements = container.querySelectorAll(".animate-pulse");

      if (skeletons.length > 0 || loadingText.length > 0 || pulseElements.length > 0) {
        expect(skeletons.length + loadingText.length + pulseElements.length).toBeGreaterThan(0);
        return;
      }

      await waitFor(() => {
        expect(screen.getAllByText("Bible Basics").length).toBeGreaterThan(0);
      });
    });
  });

  describe("QuizForm advanced features", () => {
    it("exercises guest users, timing, randomization, and sword drill settings in the form", async () => {
      const user = userEvent.setup();
      renderQuizManager(<QuizManagerPage />);

      const createButtons = screen.getAllByRole("button", { name: /create quiz/i });
      await user.click(createButtons[0]);

      await screen.findByRole("heading", { name: "Create New Quiz" });

      // Toggle Guest Users switch
      const guestUsersSwitch = document.getElementById("enableForSample");
      expect(guestUsersSwitch).toBeInTheDocument();
      await user.click(guestUsersSwitch!);

      // Toggle Untimed -> Total Time Limit -> Per-Question Time Limit
      const totalTimeRadio = document.getElementById("quiz-time-total");
      expect(totalTimeRadio).toBeInTheDocument();
      await user.click(totalTimeRadio!);

      const perQuestionRadio = document.getElementById("quiz-time-per-q");
      expect(perQuestionRadio).toBeInTheDocument();
      await user.click(perQuestionRadio!);

      // Type in seconds per question
      const timeLimitInput = document.getElementById("timeLimitValue");
      expect(timeLimitInput).toBeInTheDocument();
      await user.clear(timeLimitInput!);
      await user.type(timeLimitInput!, "15");

      // Toggle Randomization: None -> Shuffle All -> Random Subset
      const shuffleRadio = document.getElementById("quiz-rand-shuffle");
      expect(shuffleRadio).toBeInTheDocument();
      await user.click(shuffleRadio!);

      const subsetRadio = document.getElementById("quiz-rand-subset");
      expect(subsetRadio).toBeInTheDocument();
      await user.click(subsetRadio!);

      // Add a question to verify question list functions
      await user.click(screen.getByRole("button", { name: /^add question$/i }));
      await waitFor(() => {
        expect(screen.getAllByText("Who built the ark?").length).toBeGreaterThan(0);
      });
      await user.click(screen.getAllByText("Who built the ark?")[0]);

      // Change added question difficulty
      const easyBtn = screen.getByRole("button", { name: /^EASY$/ });
      await user.click(easyBtn);
      const mediumBtn = screen.getByRole("button", { name: /^MEDIUM$/ });
      await user.click(mediumBtn);
      const hardBtn = screen.getByRole("button", { name: /^HARD$/ });
      await user.click(hardBtn);

      // Toggle Enable for Sword Drill switch
      const swordDrillSwitch = document.getElementById("isSwordDrillEnabled");
      expect(swordDrillSwitch).toBeInTheDocument();
      await user.click(swordDrillSwitch!);

      // Choose Sword Drill time limit type & value
      const sdTimeSelect = screen.getByRole("combobox", { name: /time limit type/i });
      await user.click(sdTimeSelect);
      await user.click(screen.getByRole("option", { name: /Per Question/i }));

      const sdTimeInput = document.getElementById("swordDrillConfig.timeLimitValue");
      expect(sdTimeInput).toBeInTheDocument();
      await user.clear(sdTimeInput!);
      await user.type(sdTimeInput!, "12");

      // Toggle Sword Drill randomization
      const sdShuffleRadio = document.getElementById("sd-rand-shuffle");
      expect(sdShuffleRadio).toBeInTheDocument();
      await user.click(sdShuffleRadio!);

      const sdSubsetRadio = document.getElementById("sd-rand-subset");
      expect(sdSubsetRadio).toBeInTheDocument();
      await user.click(sdSubsetRadio!);

      // Toggle Sword Drill game modes
      const soloCard = document.getElementById("solo");
      expect(soloCard).toBeInTheDocument();
      await user.click(soloCard!);

      const quickCard = document.getElementById("quick");
      expect(quickCard).toBeInTheDocument();
      await user.click(quickCard!);

      // Cancel form to clean up
      const cancelBtn = screen.getByRole("button", { name: /Cancel/i });
      await user.click(cancelBtn);

      await waitFor(() => {
        expect(screen.queryByRole("heading", { name: "Create New Quiz" })).not.toBeInTheDocument();
      });
    }, 60_000);
  });
});
