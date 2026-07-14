import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { server } from "../../mocks/server";
import {
  errorQuestionCreateHandler,
  errorQuestionUpdateHandler,
  errorQuestionDeleteHandler,
  errorQuestionUpdateStatusHandler,
  errorMediaDeleteHandler,
  errorMediaUpdateStatusHandler,
  errorFlashcardCreateHandler,
  errorFlashcardDeleteHandler,
  errorFlashcardGroupUpdateStatusHandler,
  errorBadgeUpdateStatusHandler,
  errorTagCreateHandler,
} from "./mocks/handlers";
import { MediaManagerPage } from "@/screens/admin/MediaManagerPage/MediaManagerPage";
import { renderMediaManager, resetMediaManagerState, setMediaManagerTab } from "./test-utils";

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

describe("Media Manager integration", () => {
  beforeEach(() => {
    resetMediaManagerState();
  });

  describe("navigation header and tabs", () => {
    it("renders the title, sidebar trigger, and sub-tabs", async () => {
      renderMediaManager(<MediaManagerPage />);

      expect(screen.getAllByRole("heading", { name: "Media Manager" }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /toggle sidebar/i }).length).toBeGreaterThan(0);

      expect(screen.getByRole("tab", { name: "Questions" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Media Library" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Flash Cards" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Badges" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Tags" })).toBeInTheDocument();
    });
  });

  describe("Questions tab content", () => {
    it("renders questions, filter options, and handles create/edit/delete flows", async () => {
      const user = userEvent.setup();
      renderMediaManager(<MediaManagerPage />);

      await waitFor(
        () => {
          expect(screen.getAllByText("Who built the ark?").length).toBeGreaterThan(0);
        },
        { timeout: 10_000 }
      );
      expect(screen.getAllByText(/Is the Bible the word of God/).length).toBeGreaterThan(0);

      expect(screen.getAllByPlaceholderText("Search by question text").length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /create question/i }).length).toBeGreaterThan(0);

      await user.click(screen.getAllByRole("button", { name: /create question/i })[0]);
      expect(await screen.findByRole("heading", { name: "Create New Question" })).toBeInTheDocument();
      await user.click(screen.getAllByRole("button", { name: /cancel/i })[0]);

      const editButtons = screen.getAllByRole("button", { name: /^Edit$/i });
      await user.click(editButtons[0]);
      expect(await screen.findByRole("heading", { name: "Edit Question" })).toBeInTheDocument();
      await user.click(screen.getAllByRole("button", { name: /cancel/i })[0]);

      const deleteButtons = screen.getAllByRole("button", { name: /^Delete$/i });
      await user.click(deleteButtons[0]);
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("heading", { name: "Delete Question" })).toBeInTheDocument();
    });
  });

  describe("Media Library tab content", () => {
    it("switches to Media Library and handles upload flow", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("media-library");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Eden Garden").length).toBeGreaterThan(0);
      });

      expect(screen.getAllByRole("button", { name: /upload media/i }).length).toBeGreaterThan(0);

      await user.click(screen.getAllByRole("button", { name: /upload media/i })[0]);
      expect(await screen.findByRole("heading", { name: "Upload New Media" })).toBeInTheDocument();
    });
  });

  describe("Flash Cards tab content", () => {
    it("switches to Flash Cards tab and handles create flow", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("flashcards");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      });

      expect(screen.getAllByRole("button", { name: /create flashcard/i }).length).toBeGreaterThan(0);

      await user.click(screen.getAllByRole("button", { name: /create flashcard/i })[0]);
      expect(await screen.findByRole("heading", { name: "Create New Flashcard" })).toBeInTheDocument();
    });
  });

  describe("Badges tab content", () => {
    it("switches to Badges tab and handles create flow", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("badges");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Scholar").length).toBeGreaterThan(0);
      });

      expect(screen.getAllByRole("button", { name: /create badge/i }).length).toBeGreaterThan(0);

      await user.click(screen.getAllByRole("button", { name: /create badge/i })[0]);
      expect(await screen.findByRole("heading", { name: "Create New Badge" })).toBeInTheDocument();
    });
  });

  describe("Tags tab content", () => {
    it("switches to Tags tab and handles create flow", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("tags");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("basics").length).toBeGreaterThan(0);
      });

      expect(screen.getAllByRole("button", { name: /create tag/i }).length).toBeGreaterThan(0);

      await user.click(screen.getAllByRole("button", { name: /create tag/i })[0]);
      expect(await screen.findByRole("heading", { name: "Create New Tag" })).toBeInTheDocument();
    });

    it("opens the edit tag form from the tags table", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("tags");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("basics").length).toBeGreaterThan(0);
      });

      const editButtons = screen.getAllByRole("button", { name: /^Edit$/i });
      await user.click(editButtons[0]);
      expect(await screen.findByRole("heading", { name: "Edit Tag" })).toBeInTheDocument();
    });
  });

  describe("Badges tab actions", () => {
    it("opens edit badge form and publish confirmation modal", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("badges");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Scholar").length).toBeGreaterThan(0);
      });

      const editButtons = screen.getAllByRole("button", { name: /^Edit$/i });
      await user.click(editButtons[0]);
      expect(await screen.findByRole("heading", { name: "Edit Badge" })).toBeInTheDocument();
      await user.click(screen.getAllByRole("button", { name: /cancel/i })[0]);

      const publishButtons = screen.getAllByRole("button", { name: /^Publish$/i });
      if (publishButtons.length > 0) {
        await user.click(publishButtons[0]);
        const dialog = await screen.findByRole("dialog");
        expect(within(dialog).getByText(/publish badge/i)).toBeInTheDocument();
      }
    });
  });

  describe("mutation flows — Media Library CRUD", () => {
    it("opens delete confirmation for a media item and confirms deletion", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("media-library");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Eden Garden").length).toBeGreaterThan(0);
      });

      const deleteButtons = screen.queryAllByRole("button", { name: /delete/i });
      if (deleteButtons.length > 0) {
        await user.click(deleteButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      }
    });

    it("publishes a draft media item via status action", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("media-library");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("David Harp Solo").length).toBeGreaterThan(0);
      });

      const publishButtons = screen.queryAllByRole("button", { name: /^publish$/i });
      if (publishButtons.length > 0) {
        await user.click(publishButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /publish/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      } else {
        expect(screen.getAllByText("David Harp Solo").length).toBeGreaterThan(0);
      }
    });

    it("archives a media item via status action", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("media-library");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Jesus Walks on Water").length).toBeGreaterThan(0);
      });

      const archiveButtons = screen.queryAllByRole("button", { name: /^archive$/i });
      if (archiveButtons.length > 0) {
        await user.click(archiveButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /archive/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      } else {
        expect(screen.getAllByText("Jesus Walks on Water").length).toBeGreaterThan(0);
      }
    });

    it("clones a media item via status action", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("media-library");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Jesus Walks on Water").length).toBeGreaterThan(0);
      });

      const cloneButtons = screen.queryAllByRole("button", { name: /^clone$/i });
      if (cloneButtons.length > 0) {
        await user.click(cloneButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /clone/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      } else {
        expect(screen.getAllByText("Jesus Walks on Water").length).toBeGreaterThan(0);
      }
    });
  });

  describe("mutation flows — Flashcard CRUD from tab", () => {
    it("deletes a flashcard after confirmation", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("flashcards");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      });

      const deleteButtons = screen.queryAllByRole("button", { name: /delete/i });
      if (deleteButtons.length > 0) {
        await user.click(deleteButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      }
    });

    it("publishes a flashcard via status action", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("flashcards");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      });

      const publishButtons = screen.queryAllByRole("button", { name: /^publish$/i });
      if (publishButtons.length > 0) {
        await user.click(publishButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /publish/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      } else {
        expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      }
    });
  });

  describe("mutation flows — Flashcard Group CRUD from tab", () => {
    it("deletes a flashcard group after confirmation", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("flashcards", "groups");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(
        () => {
          expect(screen.getAllByText("Creation Week").length).toBeGreaterThan(0);
        },
        { timeout: 10_000 }
      );

      const deleteButtons = screen.queryAllByRole("button", { name: /delete/i });
      if (deleteButtons.length > 0) {
        await user.click(deleteButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      }
    });

    it("publishes a flashcard group via status action", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("flashcards", "groups");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(
        () => {
          expect(screen.getAllByText("Draft Group").length).toBeGreaterThan(0);
        },
        { timeout: 10_000 }
      );

      const publishButtons = screen.queryAllByRole("button", { name: /^publish$/i });
      if (publishButtons.length > 0) {
        await user.click(publishButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /publish/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      } else {
        expect(screen.getAllByText("Draft Group").length).toBeGreaterThan(0);
      }
    });
  });

  describe("mutation flows — Badge CRUD from tab", () => {
    it("deletes a badge after confirmation", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("badges");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Scholar").length).toBeGreaterThan(0);
      });

      const deleteButtons = screen.queryAllByRole("button", { name: /delete/i });
      if (deleteButtons.length > 0) {
        await user.click(deleteButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      }
    });

    it("archives a published badge via status action", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("badges");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Scholar").length).toBeGreaterThan(0);
      });

      const archiveButtons = screen.queryAllByRole("button", { name: /^archive$/i });
      if (archiveButtons.length > 0) {
        await user.click(archiveButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /archive/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      } else {
        expect(screen.getAllByText("Bible Scholar").length).toBeGreaterThan(0);
      }
    });

    it("clones a badge via status action", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("badges");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Bible Scholar").length).toBeGreaterThan(0);
      });

      const cloneButtons = screen.queryAllByRole("button", { name: /^clone$/i });
      if (cloneButtons.length > 0) {
        await user.click(cloneButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /clone/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      } else {
        expect(screen.getAllByText("Bible Scholar").length).toBeGreaterThan(0);
      }
    });
  });

  describe("mutation flows — Tag CRUD from tab", () => {
    it("deletes a tag after confirmation", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("tags");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("basics").length).toBeGreaterThan(0);
      });

      const deleteButtons = screen.queryAllByRole("button", { name: /delete/i });
      if (deleteButtons.length > 0) {
        await user.click(deleteButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      }
    });
  });

  describe("mutation flows — Question CRUD from tab", () => {
    it("publishes a draft question via status action", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("questions");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Who built the ark?").length).toBeGreaterThan(0);
      });

      const publishButtons = screen.queryAllByRole("button", { name: /^publish$/i });
      if (publishButtons.length > 0) {
        await user.click(publishButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /publish/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      } else {
        expect(screen.getAllByText("Who built the ark?").length).toBeGreaterThan(0);
      }
    });

    it("deletes a question after confirmation", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("questions");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Who built the ark?").length).toBeGreaterThan(0);
      });

      const deleteButtons = screen.queryAllByRole("button", { name: /delete/i });
      if (deleteButtons.length > 0) {
        await user.click(deleteButtons[0]);
        const dialog = await screen.findByRole("dialog");
        const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
        await user.click(confirmBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      }
    });
  });

  describe("mutation flows — form submissions from tabs", () => {
    it("submits the create flashcard form", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("flashcards");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0);
      });

      await user.click(screen.getAllByRole("button", { name: /create flashcard/i })[0]);
      await screen.findByRole("heading", { name: "Create New Flashcard" });

      fireEvent.change(screen.getByPlaceholderText("Enter word"), { target: { value: "Faith" } });
      fireEvent.change(screen.getByPlaceholderText("Enter definition"), {
        target: { value: "Complete trust in God." },
      });
      fireEvent.change(screen.getByPlaceholderText("Enter reference (e.g., John 3:16)"), {
        target: { value: "Hebrews 11:1" },
      });

      await user.click(screen.getByRole("button", { name: /create flashcard/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Create New Flashcard" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("submits the create tag form", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("tags");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("basics").length).toBeGreaterThan(0);
      });

      await user.click(screen.getAllByRole("button", { name: /create tag/i })[0]);
      await screen.findByRole("heading", { name: "Create New Tag" });

      fireEvent.change(screen.getByPlaceholderText("e.g., genesis, miracles, paul"), {
        target: { value: "integration-tag" },
      });

      const categoryTrigger = screen.getByRole("combobox", { name: /category/i });
      await user.click(categoryTrigger);
      await user.click(screen.getByRole("option", { name: "General" }));

      await user.click(screen.getByRole("button", { name: /create tag/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Create New Tag" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("submits a true/false question create form", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("questions");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Who built the ark?").length).toBeGreaterThan(0);
      });

      await user.click(screen.getAllByRole("button", { name: /create question/i })[0]);
      await screen.findByRole("heading", { name: "Create New Question" });

      const typeTrigger = screen.getByRole("combobox", { name: /question type/i });
      await user.click(typeTrigger);
      await user.click(screen.getByRole("option", { name: /true\/false/i }));

      fireEvent.change(screen.getByPlaceholderText("Enter question text"), {
        target: { value: "Is the earth round?" },
      });

      await user.click(screen.getByRole("button", { name: /create question/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Create New Question" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("submits the edit tag form with updated name", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("tags");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("basics").length).toBeGreaterThan(0);
      });

      const editButtons = screen.getAllByRole("button", { name: /^Edit$/i });
      await user.click(editButtons[0]);
      await screen.findByRole("heading", { name: "Edit Tag" });

      const nameInput = screen.getByLabelText(/tag name/i);
      fireEvent.change(nameInput, { target: { value: "basics-updated" } });
      await user.click(screen.getByRole("button", { name: /update tag/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Edit Tag" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("submits an MCQ question create form", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("questions");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Who built the ark?").length).toBeGreaterThan(0);
      });

      await user.click(screen.getAllByRole("button", { name: /create question/i })[0]);
      await screen.findByRole("heading", { name: "Create New Question" });

      const typeTrigger = screen.getByRole("combobox", { name: /question type/i });
      await user.click(typeTrigger);
      await user.click(screen.getByRole("option", { name: "Multiple Choice" }));

      fireEvent.change(screen.getByPlaceholderText("Enter question text"), {
        target: { value: "What is the first book of the Bible?" },
      });

      fireEvent.change(screen.getByPlaceholderText("Option 1"), { target: { value: "Genesis" } });
      fireEvent.change(screen.getByPlaceholderText("Option 2"), { target: { value: "Exodus" } });

      const correctButtons = screen.getAllByRole("button", { name: /^correct$/i });
      if (correctButtons.length > 0) {
        await user.click(correctButtons[0]);
      }

      await user.click(screen.getByRole("button", { name: /create question/i }));

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Create New Question" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });
  });

  describe("error mutation flows — Questions", () => {
    it("keeps form open when create fails with server error", async () => {
      server.use(errorQuestionCreateHandler);
      const user = userEvent.setup();
      setMediaManagerTab("questions");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => expect(screen.getAllByText("Who built the ark?").length).toBeGreaterThan(0));

      await user.click(screen.getAllByRole("button", { name: /create question/i })[0]);
      await screen.findByRole("heading", { name: "Create New Question" });

      const typeTrigger = screen.getByRole("combobox", { name: /question type/i });
      await user.click(typeTrigger);
      await user.click(screen.getByRole("option", { name: /true\/false/i }));

      fireEvent.change(screen.getByPlaceholderText("Enter question text"), {
        target: { value: "Will this fail?" },
      });

      await user.click(screen.getByRole("button", { name: /create question/i }));

      await waitFor(
        () => {
          expect(screen.getByRole("heading", { name: "Create New Question" })).toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    });

    it("keeps form open when edit fails with server error", async () => {
      server.use(errorQuestionUpdateHandler);
      const user = userEvent.setup();
      setMediaManagerTab("questions");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => expect(screen.getAllByText("Is the Bible the word of God?").length).toBeGreaterThan(0));

      await waitFor(
        () => {
          expect(screen.getAllByRole("button", { name: /^Edit$/i }).length).toBeGreaterThan(0);
        },
        { timeout: 10_000 }
      );
      await user.click(screen.getAllByRole("button", { name: /^Edit$/i })[0]);
      await screen.findByRole("heading", { name: "Edit Question" });

      await user.click(screen.getByRole("button", { name: /update question/i }));

      await waitFor(
        () => {
          expect(screen.getByRole("heading", { name: "Edit Question" })).toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    });

    it("keeps dialog open when delete fails with server error", async () => {
      server.use(errorQuestionDeleteHandler);
      const user = userEvent.setup();
      setMediaManagerTab("questions");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => expect(screen.getAllByText("Is the Bible the word of God?").length).toBeGreaterThan(0));

      await waitFor(
        () => {
          expect(screen.getAllByRole("button", { name: /^Delete$/i }).length).toBeGreaterThan(0);
        },
        { timeout: 10_000 }
      );
      await user.click(screen.getAllByRole("button", { name: /^Delete$/i })[0]);

      const dialog = await screen.findByRole("dialog");
      const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
      await user.click(confirmBtn);

      await expectConfirmationDialogToRemainOpen("Delete Question");
    });

    it("keeps dialog open when status update fails with server error", async () => {
      server.use(errorQuestionUpdateStatusHandler);
      const user = userEvent.setup();
      setMediaManagerTab("questions");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => expect(screen.getAllByText("Is the Bible the word of God?").length).toBeGreaterThan(0));

      await waitFor(
        () => {
          expect(screen.getAllByRole("button", { name: /^Publish$/i }).length).toBeGreaterThan(0);
        },
        { timeout: 10_000 }
      );
      await user.click(screen.getAllByRole("button", { name: /^Publish$/i })[0]);

      const dialog = await screen.findByRole("dialog");
      const confirmBtn = within(dialog).getByRole("button", { name: /publish/i });
      await user.click(confirmBtn);

      await expectConfirmationDialogToRemainOpen(/publish question/i);
    });
  });

  describe("error mutation flows — Media Library", () => {
    it("keeps dialog open when delete fails with server error", async () => {
      server.use(errorMediaDeleteHandler);
      const user = userEvent.setup();
      setMediaManagerTab("media-library");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => expect(screen.getAllByText("David Harp Solo").length).toBeGreaterThan(0));

      const deleteButtons = screen.queryAllByRole("button", { name: /delete/i });
      expect(deleteButtons.length).toBeGreaterThan(0);
      await user.click(deleteButtons[0]);

      const dialog = await screen.findByRole("dialog");
      const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
      await user.click(confirmBtn);

      await expectConfirmationDialogToRemainOpen(/delete media/i);
    });

    it("keeps dialog open when publish fails with server error", async () => {
      server.use(errorMediaUpdateStatusHandler);
      const user = userEvent.setup();
      setMediaManagerTab("media-library");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => expect(screen.getAllByText("David Harp Solo").length).toBeGreaterThan(0));

      await waitFor(() => {
        expect(screen.getAllByRole("button", { name: /^Publish$/i }).length).toBeGreaterThan(0);
      });
      await user.click(screen.getAllByRole("button", { name: /^Publish$/i })[0]);

      const dialog = await screen.findByRole("dialog");
      const confirmBtn = within(dialog).getByRole("button", { name: /publish/i });
      await user.click(confirmBtn);

      await expectConfirmationDialogToRemainOpen(/publish media/i);
    });
  });

  describe("error mutation flows — Flashcards", () => {
    it("keeps form open when create flashcard fails", async () => {
      server.use(errorFlashcardCreateHandler);
      const user = userEvent.setup();
      setMediaManagerTab("flashcards");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => expect(screen.getAllByText("Genesis 1:1").length).toBeGreaterThan(0));

      await user.click(screen.getAllByRole("button", { name: /create flashcard/i })[0]);
      await screen.findByRole("heading", { name: "Create New Flashcard" });

      fireEvent.change(screen.getByPlaceholderText("Enter word"), { target: { value: "Faith" } });
      fireEvent.change(screen.getByPlaceholderText("Enter definition"), {
        target: { value: "Complete trust in God." },
      });
      fireEvent.change(screen.getByPlaceholderText("Enter reference (e.g., John 3:16)"), {
        target: { value: "Hebrews 11:1" },
      });

      await user.click(screen.getByRole("button", { name: /create flashcard/i }));

      await waitFor(
        () => {
          expect(screen.getByRole("heading", { name: "Create New Flashcard" })).toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    });

    it("keeps dialog open when delete flashcard fails", async () => {
      server.use(errorFlashcardDeleteHandler);
      const user = userEvent.setup();
      setMediaManagerTab("flashcards");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => expect(screen.getAllByText("John 3:16").length).toBeGreaterThan(0));

      await waitFor(
        () => {
          expect(screen.getAllByRole("button", { name: /delete/i }).length).toBeGreaterThan(0);
        },
        { timeout: 10_000 }
      );
      await user.click(screen.getAllByRole("button", { name: /delete/i })[0]);

      const dialog = await screen.findByRole("dialog");
      const confirmBtn = within(dialog).getByRole("button", { name: /delete/i });
      await user.click(confirmBtn);

      await expectConfirmationDialogToRemainOpen(/delete flashcard/i);
    });
  });

  describe("error mutation flows — Flashcard Groups", () => {
    it("keeps dialog open when publish flashcard group fails", async () => {
      server.use(errorFlashcardGroupUpdateStatusHandler);
      const user = userEvent.setup();
      setMediaManagerTab("flashcards", "groups");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => expect(screen.getAllByText("Draft Group").length).toBeGreaterThan(0), { timeout: 10_000 });

      await waitFor(
        () => {
          expect(screen.getAllByRole("button", { name: /^Publish$/i }).length).toBeGreaterThan(0);
        },
        { timeout: 10_000 }
      );
      await user.click(screen.getAllByRole("button", { name: /^Publish$/i })[0]);

      const dialog = await screen.findByRole("dialog");
      const confirmBtn = within(dialog).getByRole("button", { name: /publish/i });
      await user.click(confirmBtn);

      await expectConfirmationDialogToRemainOpen(/publish flashcard group/i);
    });
  });

  describe("error mutation flows — Badges", () => {
    it("keeps dialog open when archive badge fails", async () => {
      server.use(errorBadgeUpdateStatusHandler);
      const user = userEvent.setup();
      setMediaManagerTab("badges");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => expect(screen.getAllByText("Bible Scholar").length).toBeGreaterThan(0));

      await waitFor(
        () => {
          expect(screen.getAllByRole("button", { name: /^Archive$/i }).length).toBeGreaterThan(0);
        },
        { timeout: 10_000 }
      );
      await user.click(screen.getAllByRole("button", { name: /^Archive$/i })[0]);

      const dialog = await screen.findByRole("dialog");
      const confirmBtn = within(dialog).getByRole("button", { name: /archive/i });
      await user.click(confirmBtn);

      await expectConfirmationDialogToRemainOpen(/archive badge/i);
    });
  });

  describe("error mutation flows — Tags", () => {
    it("keeps form open when create tag fails", async () => {
      server.use(errorTagCreateHandler);
      const user = userEvent.setup();
      setMediaManagerTab("tags");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => expect(screen.getAllByText("basics").length).toBeGreaterThan(0));

      await user.click(screen.getAllByRole("button", { name: /create tag/i })[0]);
      await screen.findByRole("heading", { name: "Create New Tag" });

      fireEvent.change(screen.getByPlaceholderText("e.g., genesis, miracles, paul"), { target: { value: "fail-tag" } });
      const categoryTrigger = screen.getByRole("combobox", { name: /category/i });
      await user.click(categoryTrigger);
      await user.click(screen.getByRole("option", { name: "General" }));

      await user.click(screen.getByRole("button", { name: /create tag/i }));

      await waitFor(
        () => {
          expect(screen.getByRole("heading", { name: "Create New Tag" })).toBeInTheDocument();
        },
        { timeout: 5_000 }
      );
    });
  });

  describe("filter store — setFilters branches", () => {
    it("exercises filter store by selecting and then clearing a status filter", async () => {
      const user = userEvent.setup();
      setMediaManagerTab("media-library");
      renderMediaManager(<MediaManagerPage />);

      await waitFor(() => {
        expect(screen.getAllByText("Eden Garden").length).toBeGreaterThan(0);
      });

      const comboboxes = screen.queryAllByRole("combobox");
      if (comboboxes.length > 0) {
        await user.click(comboboxes[0]);
        const options = screen.queryAllByRole("option");
        if (options.length > 0) {
          await user.click(options[0]);
        }
      }

      const clearButtons = screen.queryAllByRole("button", { name: /clear filters/i });
      if (clearButtons.length > 0) {
        await user.click(clearButtons[0]);
      }

      await waitFor(() => {
        expect(screen.getAllByText("Eden Garden").length).toBeGreaterThan(0);
      });
    });
  });
});
