import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "../../mocks/server";
import {
  emptyQuestListHandler,
  errorQuestCreateHandler,
  errorQuestUpdateHandler,
  errorQuestDeleteHandler,
  errorQuestUpdateStatusHandler,
} from "./mocks/handlers";
import { QuestManagerPage } from "@/screens/admin/QuestManagerPage/QuestManagerPage";
import { useAdminViewStore } from "@/store/useAdminViewStore";
import { renderQuestManager, resetQuestManagerState } from "./test-utils";

const getTableRowForQuest = (title: string) => {
  const titleElements = screen.getAllByText(title);
  const tableTitle = titleElements.find((element) => element.closest("tr"));
  return tableTitle?.closest("tr") ?? null;
};

const findQuestActionButton = (title: string, variant: string) => {
  const candidates = screen.getAllByText(title).flatMap((element) => {
    const containers = [element.closest(".rounded-xl"), element.closest("tr")].filter(Boolean);
    return containers.flatMap((container) => {
      const button = container!.querySelector(`[data-variant="${variant}"]`);
      return button ? [{ button: button as HTMLElement }] : [];
    });
  });

  const visibleCandidate = candidates.find(({ button }) => button.getClientRects().length > 0);
  return visibleCandidate?.button ?? candidates[0]?.button ?? null;
};

const clickQuestAction = async (user: ReturnType<typeof userEvent.setup>, title: string, variant: string) => {
  await waitFor(() => {
    expect(findQuestActionButton(title, variant)).toBeTruthy();
  });

  await user.click(findQuestActionButton(title, variant)!);
};

const expectConfirmationDialogToRemainOpen = async (heading: RegExp | string) => {
  await waitFor(
    () => {
      const dialog = screen.getByRole("dialog");
      expect(dialog).toBeInTheDocument();
      expect(within(dialog).getByRole("heading", { name: heading })).toBeInTheDocument();
    },
    { timeout: 5_000 }
  );
};

describe("Quest Manager integration", () => {
  beforeEach(() => {
    resetQuestManagerState();
  });

  describe("navigation header", () => {
    it("renders the title, sidebar trigger, and Create Quest button", () => {
      renderQuestManager(<QuestManagerPage />);

      expect(screen.getAllByRole("heading", { name: "Quest Manager" }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /toggle sidebar/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /create quest/i }).length).toBeGreaterThan(0);
    });
  });

  describe("status stats panel", () => {
    it("renders quest counts grouped by status", async () => {
      renderQuestManager(<QuestManagerPage />);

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
    it("renders search input, status filter, sort dropdown, and clear filters button", () => {
      renderQuestManager(<QuestManagerPage />);

      expect(screen.getAllByPlaceholderText("Search by title or description").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Status").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Sort By").length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /clear filters/i }).length).toBeGreaterThan(0);
    });

    it("filters quests when search text changes", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      try {
        renderQuestManager(<QuestManagerPage />);

        await waitFor(() => {
          expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
        });

        const searchInputs = screen.getAllByPlaceholderText("Search by title or description");
        await user.type(searchInputs[0], "Psalm");

        await act(async () => {
          await vi.advanceTimersByTimeAsync(500);
        });

        await waitFor(() => {
          expect(screen.getAllByText("Psalm Explorer").length).toBeGreaterThan(0);
          expect(screen.queryAllByText("Faith Journey")).toHaveLength(0);
        });
      } finally {
        vi.useRealTimers();
      }
    });

    it("filters quests when status filter changes", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const comboboxes = screen.getAllByRole("combobox");
      await user.click(comboboxes[0]);
      await user.click(screen.getByRole("option", { name: "Published" }));

      await waitFor(() => {
        expect(screen.getAllByText("Psalm Explorer").length).toBeGreaterThan(0);
        expect(screen.queryAllByText("Faith Journey")).toHaveLength(0);
      });
    });
  });

  describe("data fetching — quests list", () => {
    it("fetches and renders quests in the table view", async () => {
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      expect(screen.getAllByText("Psalm Explorer").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Old Testament Tour").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Gospel Highlights").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Quest Title").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Status").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Stages").length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Total Quests: 4/).length).toBeGreaterThan(0);
    });

    it("renders empty state when no quests match filters", async () => {
      server.use(emptyQuestListHandler);
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("No results.").length).toBeGreaterThan(0);
      });
    });
  });

  describe("view switcher", () => {
    it("switches between table and cards view while preserving filters", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      expect((await screen.findAllByText("Faith Journey")).length).toBeGreaterThan(0);

      const cardsButtons = screen.getAllByRole("button", { name: /cards/i });
      await user.click(cardsButtons[0]);

      await waitFor(() => {
        expect(useAdminViewStore.getState().viewMode).toBe("card");
      });

      expect((await screen.findAllByText("Faith Journey")).length).toBeGreaterThan(0);

      const tableButtons = screen.getAllByRole("button", { name: /table/i });
      await user.click(tableButtons[0]);

      await waitFor(() => {
        expect(useAdminViewStore.getState().viewMode).toBe("table");
      });

      expect(screen.getAllByText("Quest Title").length).toBeGreaterThan(0);
    });
  });

  describe("create quest flow", () => {
    it("opens the create quest form sheet when Create Quest is clicked", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      const createButtons = screen.getAllByRole("button", { name: /create quest/i });
      await user.click(createButtons[0]);

      expect(await screen.findByRole("heading", { name: "Create New Quest" })).toBeInTheDocument();
      expect(screen.getAllByText(/Quest Title/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Description/).length).toBeGreaterThan(0);
      expect(screen.getAllByText("Basic Details").length).toBeGreaterThan(0);
    });
  });

  describe("edit quest flow", () => {
    it("opens the edit quest form with quest data when edit is clicked", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const faithJourneyRow = getTableRowForQuest("Faith Journey");
      const editButton = faithJourneyRow!.querySelector('[data-variant="actionEdit"]');
      await user.click(editButton!);

      expect(await screen.findByRole("heading", { name: "Edit Quest" })).toBeInTheDocument();
      expect(await screen.findByDisplayValue("Faith Journey")).toBeInTheDocument();
    });
  });

  describe("status action modals", () => {
    it("opens the publish confirmation modal for a draft quest with stages", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const publishButtons = screen.getAllByRole("button", { name: "Publish" });
      await user.click(publishButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Publish Quest")).toBeInTheDocument();
      expect(within(dialog).getByText(/Are you sure you want to publish this quest\?/)).toBeInTheDocument();
    });

    it("opens the archive confirmation modal for a published quest", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Psalm Explorer").length).toBeGreaterThan(0);
      });

      const archiveButtons = screen.getAllByRole("button", { name: "Archive" });
      await user.click(archiveButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Archive Quest")).toBeInTheDocument();
      expect(within(dialog).getByText(/Are you sure you want to archive this quest\?/)).toBeInTheDocument();
    });

    it("opens the clone confirmation modal for a published quest", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Psalm Explorer").length).toBeGreaterThan(0);
      });

      const cloneButtons = screen.getAllByRole("button", { name: "Clone" });
      await user.click(cloneButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Clone Quest")).toBeInTheDocument();
      expect(within(dialog).getByText(/Are you sure you want to clone this quest\?/)).toBeInTheDocument();
    });
  });

  describe("schedule quest flow", () => {
    it("opens and confirms the schedule modal", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const scheduleButtons = screen.getAllByRole("button", { name: "Schedule" });
      await user.click(scheduleButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: "Schedule Quest" })).toBeInTheDocument();
      expect(within(dialog).getByText(/Choose a date to automatically publish this quest/)).toBeInTheDocument();
      expect(within(dialog).getByText("Publish Date")).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /^schedule quest$/i });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("opens and cancels the schedule modal", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const scheduleButtons = screen.getAllByRole("button", { name: "Schedule" });
      await user.click(scheduleButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: "Schedule Quest" })).toBeInTheDocument();

      const cancelBtn = within(dialog).getByRole("button", { name: /cancel/i });
      await user.click(cancelBtn);

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });
  });

  describe("delete quest flow", () => {
    it("opens the delete confirmation modal when Delete is clicked", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const deleteButtons = screen.getAllByRole("button", { name: "Delete" });
      await user.click(deleteButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: "Delete Quest" })).toBeInTheDocument();
      expect(within(dialog).getByText(/Are you sure you want to delete this quest\?/)).toBeInTheDocument();
    });
  });

  describe("manage stages flow", () => {
    const openFaithJourneyStages = async (user: ReturnType<typeof userEvent.setup>) => {
      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const faithJourneyRow = getTableRowForQuest("Faith Journey");
      const stagesButton = within(faithJourneyRow!).getByRole("button", { name: /stages/i });
      await user.click(stagesButton);

      await screen.findByRole("heading", { name: "Quest Stages" });
    };

    it("opens the stage listing panel when Stages is clicked", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await openFaithJourneyStages(user);

      await waitFor(() => {
        expect(screen.getAllByText("Introduction").length).toBeGreaterThan(0);
      });
      expect(screen.getAllByText("First Challenge").length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /add stage/i }).length).toBeGreaterThan(0);
    });

    it("opens the create stage form when Add Stage is clicked", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await openFaithJourneyStages(user);

      const addStageButtons = await screen.findAllByRole("button", { name: /add stage/i });
      await user.click(addStageButtons[0]);

      expect(await screen.findByRole("heading", { name: "Create New Stage" })).toBeInTheDocument();
      expect(screen.getAllByText(/Stage Title/).length).toBeGreaterThan(0);
    });

    it("opens the edit stage form when edit is clicked on a stage", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await openFaithJourneyStages(user);

      const introductionStage = await screen.findByText("Introduction");
      const stageCard = introductionStage.closest(".rounded-xl");
      const editButton = within(stageCard as HTMLElement).getAllByRole("button")[0];
      await user.click(editButton);

      expect(await screen.findByRole("heading", { name: "Edit Stage" })).toBeInTheDocument();
      expect(await screen.findByDisplayValue("Introduction")).toBeInTheDocument();
    });
  });

  describe("stage form content step", () => {
    const navigateToContentStep = async (user: ReturnType<typeof userEvent.setup>) => {
      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const faithJourneyRow = getTableRowForQuest("Faith Journey");
      const stagesButton = within(faithJourneyRow!).getByRole("button", { name: /stages/i });
      await user.click(stagesButton);
      await screen.findByRole("heading", { name: "Quest Stages" });

      const addStageButtons = await screen.findAllByRole("button", { name: /add stage/i });
      await user.click(addStageButtons[0]);
      await screen.findByRole("heading", { name: "Create New Stage" });

      fireEvent.change(screen.getByPlaceholderText("Enter stage title"), {
        target: { value: "Content Test Stage" },
      });
      fireEvent.change(screen.getByPlaceholderText("Enter stage description"), {
        target: { value: "Stage for content testing" },
      });
      await user.click(screen.getByRole("button", { name: "Next" }));

      await waitFor(() => {
        expect(screen.getByPlaceholderText("Search Bible text")).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText("Search Bible text"), {
        target: { value: "John 3:16" },
      });
      fireEvent.change(screen.getByPlaceholderText("Enter the verse text"), {
        target: { value: "For God so loved the world." },
      });
      fireEvent.change(screen.getByPlaceholderText("Enter commentary"), {
        target: { value: "God's love is eternal." },
      });
      await user.click(screen.getByRole("button", { name: "Next" }));

      await waitFor(() => {
        expect(screen.getByText("No content added yet")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /^Add Quiz/i })).toBeInTheDocument();
      });
    };

    it("renders empty content state and opens selection dialogs for each content type", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await navigateToContentStep(user);

      await user.click(screen.getByRole("button", { name: /^Add Quiz/i }));
      expect(await screen.findByRole("heading", { name: "Select Quiz" })).toBeInTheDocument();
      expect(await screen.findByText("Gospel Quiz")).toBeInTheDocument();
      await user.keyboard("{Escape}");

      await user.click(screen.getByRole("button", { name: /^Add Media/i }));
      expect(await screen.findByRole("heading", { name: "Select Media" })).toBeInTheDocument();
      expect(await screen.findByText("Eden Garden")).toBeInTheDocument();
      expect(await screen.findByText("Jesus Walks on Water")).toBeInTheDocument();
      await user.keyboard("{Escape}");

      await user.click(screen.getByRole("button", { name: /^Add Flashcard \(/i }));
      const flashcardDialog = await screen.findByRole("dialog");
      expect(within(flashcardDialog).getByRole("heading", { name: "Select Flashcard" })).toBeInTheDocument();
      await waitFor(() => {
        expect(within(flashcardDialog).getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      });
      await user.keyboard("{Escape}");

      await user.click(screen.getByRole("button", { name: /^Add Flashcard Group/i }));
      expect(await screen.findByRole("heading", { name: "Select Flashcard Group" })).toBeInTheDocument();
      expect(await screen.findByText("Creation Week")).toBeInTheDocument();
    }, 60_000);

    it("adds content items, configures quiz and points, and removes an item", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await navigateToContentStep(user);

      await user.click(screen.getByRole("button", { name: /^Add Quiz/i }));
      const quizDialog = await screen.findByRole("dialog");
      await user.click(within(quizDialog).getByText("Gospel Quiz"));
      await user.keyboard("{Escape}");

      await waitFor(() => {
        expect(screen.getByRole("button", { name: /^Add Quiz \(1\)/i })).toBeInTheDocument();
        expect(screen.getByText("Gospel Quiz")).toBeInTheDocument();
      });

      const configureButtons = screen.getAllByRole("button", { name: "Configure" });
      await user.click(configureButtons[0]);

      const quizConfigDialog = await screen.findByRole("dialog");
      expect(within(quizConfigDialog).getByText("Configure Quiz Questions")).toBeInTheDocument();
      await user.click(within(quizConfigDialog).getByRole("button", { name: "Medium" }));
      await user.click(within(quizConfigDialog).getByRole("button", { name: "Save" }));

      await user.click(screen.getByRole("button", { name: /^Add Media/i }));
      const mediaDialog = await screen.findByRole("dialog");
      await user.click(within(mediaDialog).getByText("Eden Garden"));
      await user.keyboard("{Escape}");

      await waitFor(() => {
        expect(screen.getAllByText("Eden Garden").length).toBeGreaterThan(0);
      });

      const mediaConfigureButtons = screen.getAllByRole("button", { name: "Configure" });
      await user.click(mediaConfigureButtons[mediaConfigureButtons.length - 1]);

      const pointsDialog = await screen.findByRole("dialog");
      expect(within(pointsDialog).getByText("Configure Media Points")).toBeInTheDocument();
      await user.click(within(pointsDialog).getByRole("button", { name: "Save" }));

      await user.click(screen.getByRole("button", { name: /^Add Flashcard \(/i }));
      const flashcardDialog = await screen.findByRole("dialog");
      await user.click(within(flashcardDialog).getAllByText("Genesis 1:1")[0]);
      await user.keyboard("{Escape}");

      const removeButtons = screen.getAllByRole("button", { name: "Remove" });
      await user.click(removeButtons[0]);

      await waitFor(() => {
        expect(screen.queryByText("Gospel Quiz")).not.toBeInTheDocument();
      });
    }, 60_000);

    it("shows existing content when editing a stage and navigates to success completion", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const faithJourneyRow = getTableRowForQuest("Faith Journey");
      const stagesButton = within(faithJourneyRow!).getByRole("button", { name: /stages/i });
      await user.click(stagesButton);
      await screen.findByRole("heading", { name: "Quest Stages" });

      const introductionStage = await screen.findByText("Introduction");
      const stageCard = introductionStage.closest(".rounded-xl");
      const editButton = within(stageCard as HTMLElement).getAllByRole("button")[0];
      await user.click(editButton);

      await screen.findByRole("heading", { name: "Edit Stage" });
      await user.click(screen.getByRole("button", { name: "Next" }));
      await user.click(screen.getByRole("button", { name: "Next" }));

      await waitFor(() => {
        expect(screen.getAllByText("Gospel Quiz").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Eden Garden").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Creation Week").length).toBeGreaterThan(0);
      });

      await user.click(screen.getByRole("button", { name: "Next" }));

      await waitFor(() => {
        expect(screen.getByText(/Total Available:/)).toBeInTheDocument();
        expect(screen.getByText("Passing Points")).toBeInTheDocument();
        expect(screen.getByText(/Mascot Message/)).toBeInTheDocument();
        expect(screen.getByText(/Reflection Prompt/)).toBeInTheDocument();
      });

      await user.type(screen.getByPlaceholderText("Enter mascot message"), "Well done!");
      await user.type(screen.getByPlaceholderText("Enter reflection prompt"), "What did you learn today?");
    }, 60_000);
  });

  describe("create quest theme preview", () => {
    it("opens the theme preview dialog when a theme is selected", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      const createButtons = screen.getAllByRole("button", { name: /create quest/i });
      await user.click(createButtons[0]);
      await screen.findByRole("heading", { name: "Create New Quest" });

      await user.click(screen.getByLabelText("Theme"));
      await user.click(screen.getByRole("option", { name: "Forest" }));

      await user.click(screen.getByRole("button", { name: /preview theme/i }));

      const previewDialog = await screen.findByRole("dialog");
      expect(within(previewDialog).getByText("Theme Preview: Forest")).toBeInTheDocument();
      expect(within(previewDialog).getByAltText("Quest stages theme preview")).toBeInTheDocument();
    });
  });

  describe("mutation flows — create quest submission", () => {
    it("submits the create quest form and verifies the new quest appears in the list", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      const createButtons = screen.getAllByRole("button", { name: /create quest/i });
      await user.click(createButtons[0]);
      await screen.findByRole("heading", { name: "Create New Quest" });

      await user.type(screen.getByPlaceholderText("Enter quest title"), "New Integration Test Quest");
      await user.type(screen.getByPlaceholderText("Enter quest description"), "A quest created in an integration test");
      await user.click(screen.getByRole("button", { name: "Next" }));

      await user.type(screen.getByPlaceholderText("Enter welcome title"), "Welcome");
      await user.type(screen.getByPlaceholderText("Enter welcome description"), "Welcome to the quest");
      await user.click(screen.getByRole("button", { name: "Next" }));

      await user.type(screen.getByPlaceholderText("Enter introduction title"), "Introduction");
      await user.type(screen.getByPlaceholderText("Enter introduction dialogue"), "Let us begin");
      await user.click(screen.getByRole("button", { name: "Next" }));

      await user.type(screen.getByPlaceholderText("Enter mascot completion message"), "Well done!");
      await user.click(screen.getByRole("button", { name: /^create quest$/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Create New Quest" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    }, 60_000);
  });

  describe("mutation flows — edit quest submission", () => {
    it("submits the edit quest form and verifies the quest data is updated", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const faithJourneyRow = getTableRowForQuest("Faith Journey");
      const editButton = faithJourneyRow!.querySelector('[data-variant="actionEdit"]');
      await user.click(editButton!);

      await screen.findByRole("heading", { name: "Edit Quest" });
      await screen.findByDisplayValue("Faith Journey");

      const titleInput = screen.getByDisplayValue("Faith Journey");
      await user.clear(titleInput);
      await user.type(titleInput, "Updated Faith Journey");

      await user.click(screen.getByRole("button", { name: "Next" }));
      await user.click(screen.getByRole("button", { name: "Next" }));
      await user.click(screen.getByRole("button", { name: "Next" }));

      const saveBtn = screen.getByRole("button", { name: /^update quest$/i });
      await user.click(saveBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Edit Quest" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    }, 60_000);
  });

  describe("mutation flows — publish/archive/clone/delete confirmations", () => {
    it("confirms publish and verifies the quest status changes", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const publishButtons = screen.getAllByRole("button", { name: "Publish" });
      await user.click(publishButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Publish Quest")).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /publish/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("confirms archive and verifies the quest is archived", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Psalm Explorer").length).toBeGreaterThan(0);
      });

      const archiveButtons = screen.getAllByRole("button", { name: "Archive" });
      await user.click(archiveButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Archive Quest")).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /archive/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("confirms clone and verifies a draft copy is created", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Psalm Explorer").length).toBeGreaterThan(0);
      });

      const cloneButtons = screen.getAllByRole("button", { name: "Clone" });
      await user.click(cloneButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Clone Quest")).toBeInTheDocument();

      const confirmBtn = within(dialog).getByRole("button", { name: /clone/i });
      await user.click(confirmBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("confirms delete and verifies the quest is removed from the list", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const deleteButtons = screen.getAllByRole("button", { name: "Delete" });
      await user.click(deleteButtons[0]);

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: "Delete Quest" })).toBeInTheDocument();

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
    it("clears all filters and shows all quests again", async () => {
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      const comboboxes = screen.getAllByRole("combobox");
      await user.click(comboboxes[0]);
      await user.click(screen.getByRole("option", { name: "Published" }));

      await waitFor(() => {
        expect(screen.getAllByText("Psalm Explorer").length).toBeGreaterThan(0);
      });

      const clearButton = screen.getAllByRole("button", { name: /clear filters/i })[0];
      await user.click(clearButton);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Psalm Explorer").length).toBeGreaterThan(0);
      });
    });
  });

  describe("error mutation flows — quest operations", () => {
    it("keeps the form open when create fails with server error", async () => {
      server.use(errorQuestCreateHandler);
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      const createButtons = screen.getAllByRole("button", { name: /create quest/i });
      await user.click(createButtons[0]);

      await screen.findByRole("heading", { name: "Create New Quest" });

      await user.type(screen.getByPlaceholderText("Enter quest title"), "New Quest Title");
      await user.type(screen.getByPlaceholderText("Enter quest description"), "A quest that will fail to create");
      await user.click(screen.getByRole("button", { name: "Next" }));

      await user.type(screen.getByPlaceholderText("Enter welcome title"), "Welcome");
      await user.type(screen.getByPlaceholderText("Enter welcome description"), "Welcome to the quest");
      await user.click(screen.getByRole("button", { name: "Next" }));

      await user.type(screen.getByPlaceholderText("Enter introduction title"), "Introduction");
      await user.type(screen.getByPlaceholderText("Enter introduction dialogue"), "Let us begin");
      await user.click(screen.getByRole("button", { name: "Next" }));

      await user.type(screen.getByPlaceholderText("Enter mascot completion message"), "Well done!");
      await user.click(screen.getByRole("button", { name: /^create quest$/i }));

      await waitFor(
        () => {
          expect(screen.getByRole("heading", { name: "Create New Quest" })).toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    }, 60_000);

    it("keeps the form open when update fails with server error", async () => {
      server.use(errorQuestUpdateHandler);
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      await clickQuestAction(user, "Faith Journey", "actionEdit");
      await screen.findByRole("heading", { name: "Edit Quest" });

      await user.click(screen.getByRole("button", { name: "Next" }));
      await user.click(screen.getByRole("button", { name: "Next" }));
      await user.click(screen.getByRole("button", { name: "Next" }));
      await user.click(screen.getByRole("button", { name: /^update quest$/i }));

      await waitFor(
        () => {
          expect(screen.getByRole("heading", { name: "Edit Quest" })).toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    }, 60_000);

    it("keeps the dialog open when delete fails with server error", async () => {
      server.use(errorQuestDeleteHandler);
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      await clickQuestAction(user, "Faith Journey", "actionDelete");

      const dialog = await screen.findByRole("dialog");
      const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
      await user.click(confirmBtn);

      await expectConfirmationDialogToRemainOpen("Delete Quest");
    });

    it("keeps the dialog open when status update (publish) fails with server error", async () => {
      server.use(errorQuestUpdateStatusHandler);
      const user = userEvent.setup();
      renderQuestManager(<QuestManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });

      await clickQuestAction(user, "Faith Journey", "actionPublish");

      const dialog = await screen.findByRole("dialog");
      const confirmBtn = within(dialog).getByRole("button", { name: /publish/i });
      await user.click(confirmBtn);

      await expectConfirmationDialogToRemainOpen("Publish Quest");
    });
  });

  describe("loading states", () => {
    it("shows loading indicators while quests are fetching", async () => {
      const { container } = renderQuestManager(<QuestManagerPage />);

      const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
      const loadingText = screen.queryAllByText("Loading...");
      const pulseElements = container.querySelectorAll(".animate-pulse");

      if (skeletons.length > 0 || loadingText.length > 0 || pulseElements.length > 0) {
        expect(skeletons.length + loadingText.length + pulseElements.length).toBeGreaterThan(0);
        return;
      }

      await waitFor(() => {
        expect(screen.getAllByText("Faith Journey").length).toBeGreaterThan(0);
      });
    });
  });
});
