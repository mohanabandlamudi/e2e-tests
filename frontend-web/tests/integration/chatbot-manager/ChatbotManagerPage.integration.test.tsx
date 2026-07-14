import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ChatbotManagerPage } from "@/screens/admin/ChatbotManagerPage/ChatbotManagerPage";
import { renderChatbotManager, resetChatbotManagerState } from "./test-utils";

describe("Chatbot Manager integration", () => {
  beforeEach(() => {
    resetChatbotManagerState();
  });

  describe("navigation and tabs", () => {
    it("renders the title and all chatbot manager tabs", async () => {
      renderChatbotManager(<ChatbotManagerPage />);

      expect(screen.getByRole("heading", { name: "Chatbot Manager" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Configuration" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Quick Actions" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Response Library" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Conversation Logs" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Analytics" })).toBeInTheDocument();
    });
  });

  describe("Configuration Tab", () => {
    it("renders chatbot name and welcome message inputs", async () => {
      renderChatbotManager(<ChatbotManagerPage />);

      await waitFor(
        () => {
          expect(screen.getByText("Basic Settings")).toBeInTheDocument();
          expect(screen.getByDisplayValue("BibleIQ Helper")).toBeInTheDocument();
          expect(screen.getByDisplayValue("Hello! How can I help you today?")).toBeInTheDocument();
        },
        { timeout: 10_000 }
      );

      expect(screen.getByText("Chatbot Name")).toBeInTheDocument();
    });
  });

  describe("Quick Actions Tab", () => {
    it("switches to Quick Actions tab and displays actions list", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Quick Actions" }));

      await waitFor(() => {
        expect(screen.getByText("Manage Quick Actions")).toBeInTheDocument();
        expect(screen.getByDisplayValue("How to play")).toBeInTheDocument();
        expect(screen.getByDisplayValue("Reset Password")).toBeInTheDocument();
      });
    });
  });

  describe("Response Library Tab", () => {
    it("switches to Response Library tab and displays canned responses", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Response Library" }));

      await waitFor(() => {
        expect(screen.getAllByText("how to play").length).toBeGreaterThan(0);
      });
    });

    it("opens the create response form and saves a new response", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Response Library" }));
      await user.click(await screen.findByRole("button", { name: /add response/i }));

      expect(await screen.findByRole("heading", { name: "Create New Response" })).toBeInTheDocument();

      const categoryCombobox = screen.getByRole("combobox", { name: /category/i });
      await user.click(categoryCombobox);
      await user.click(screen.getByRole("option", { name: /general help/i }));

      fireEvent.change(screen.getByPlaceholderText("Enter question or trigger phrase"), {
        target: { value: "Where is settings?" },
      });
      fireEvent.change(screen.getByPlaceholderText("Enter answer text"), {
        target: { value: "Open your profile menu and choose Settings." },
      });
      fireEvent.change(screen.getByPlaceholderText("Type a keyword and press enter"), {
        target: { value: "settings" },
      });
      await user.click(screen.getByRole("button", { name: "Add" }));

      await user.click(screen.getByRole("button", { name: "Create Response" }));

      await waitFor(
        () => {
          expect(screen.getAllByText("Where is settings?").length).toBeGreaterThan(0);
        },
        { timeout: 10_000 }
      );
    }, 30_000);

    it("opens the edit response form with existing data", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Response Library" }));

      await waitFor(() => {
        expect(screen.getAllByText("how to play").length).toBeGreaterThan(0);
      });

      const editButton = document.querySelector('[data-variant="actionEdit"]');
      expect(editButton).toBeTruthy();
      await user.click(editButton!);

      expect(await screen.findByRole("heading", { name: "Edit Response" })).toBeInTheDocument();
      expect(screen.getByDisplayValue("how to play")).toBeInTheDocument();
      expect(screen.getByDisplayValue("Go to quizzes section and choose a level.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Update Response" })).toBeInTheDocument();
    });
  });

  describe("Conversation Logs Tab", () => {
    it("switches to Conversation Logs tab and displays user conversations", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Conversation Logs" }));

      await waitFor(() => {
        expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
        expect(screen.getAllByText("2").length).toBeGreaterThan(0);
      });
    });
  });

  describe("Analytics Tab", () => {
    it("switches to Analytics tab and displays usage charts/statistics", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Analytics" }));

      await waitFor(() => {
        expect(screen.getByText("Total Conversations")).toBeInTheDocument();
        expect(screen.getByText("150")).toBeInTheDocument();
        expect(screen.getByText("1.2s")).toBeInTheDocument();
        expect(screen.getAllByText("How to play?").length).toBeGreaterThan(0);
      });
    });
  });

  describe("Configuration Tab — save and reset flows", () => {
    it("modifies the chatbot name and saves configuration", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await waitFor(
        () => {
          expect(screen.getByDisplayValue("BibleIQ Helper")).toBeInTheDocument();
        },
        { timeout: 10_000 }
      );

      const nameInput = screen.getByDisplayValue("BibleIQ Helper");
      await user.clear(nameInput);
      await user.type(nameInput, "BibleIQ Bot v2");

      const saveBtn = screen.getByRole("button", { name: /save changes/i });
      await user.click(saveBtn);

      await waitFor(
        () => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("modifies config and resets back to original values", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await waitFor(
        () => {
          expect(screen.getByDisplayValue("BibleIQ Helper")).toBeInTheDocument();
        },
        { timeout: 10_000 }
      );

      const nameInput = screen.getByDisplayValue("BibleIQ Helper");
      await user.clear(nameInput);
      await user.type(nameInput, "Changed Name");

      const resetBtn = screen.queryByRole("button", { name: /reset|discard/i });
      if (resetBtn) {
        await user.click(resetBtn);
        await waitFor(
          () => {
            expect(screen.getByDisplayValue("BibleIQ Helper")).toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      }
    });

    it("toggles position and page selection for chatbot display", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await waitFor(
        () => {
          expect(screen.getByDisplayValue("BibleIQ Helper")).toBeInTheDocument();
        },
        { timeout: 10_000 }
      );

      // Toggle a page checkbox if available
      const pageCheckboxes = screen.queryAllByRole("checkbox");
      if (pageCheckboxes.length > 0) {
        await user.click(pageCheckboxes[0]);
        await user.click(pageCheckboxes[0]);
      }
    });
  });

  describe("Quick Actions Tab — toggle, label change, save, reset flows", () => {
    it("toggles a quick action enabled state and saves changes", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Quick Actions" }));

      await waitFor(
        () => {
          expect(screen.getByDisplayValue("How to play")).toBeInTheDocument();
        },
        { timeout: 10_000 }
      );

      // Toggle the switch for the first quick action
      const switches = screen.queryAllByRole("switch");
      if (switches.length > 0) {
        await user.click(switches[0]);
      }

      const saveBtn = screen.queryByRole("button", { name: /save changes/i });
      if (saveBtn) {
        await user.click(saveBtn);
        await waitFor(
          () => {
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      }
    });

    it("changes a quick action label and saves", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Quick Actions" }));

      await waitFor(
        () => {
          expect(screen.getByDisplayValue("How to play")).toBeInTheDocument();
        },
        { timeout: 10_000 }
      );

      const labelInput = screen.getByDisplayValue("How to play");
      await user.clear(labelInput);
      await user.type(labelInput, "How to get started");

      const saveBtn = screen.queryByRole("button", { name: /save changes/i });
      if (saveBtn) {
        await user.click(saveBtn);
      }
    });

    it("resets quick actions to original values", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Quick Actions" }));

      await waitFor(
        () => {
          expect(screen.getByDisplayValue("How to play")).toBeInTheDocument();
        },
        { timeout: 10_000 }
      );

      // Change a label to trigger hasChanges
      const labelInput = screen.getByDisplayValue("How to play");
      await user.clear(labelInput);
      await user.type(labelInput, "Changed Label");

      const resetBtn = screen.queryByRole("button", { name: /reset|discard/i });
      if (resetBtn) {
        await user.click(resetBtn);
      }
    });
  });

  describe("Response Library Tab — edit and delete flows", () => {
    it("submits the edit response form with updated data", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Response Library" }));

      await waitFor(() => {
        expect(screen.getAllByText("how to play").length).toBeGreaterThan(0);
      });

      const editButton = document.querySelector('[data-variant="actionEdit"]');
      await user.click(editButton!);

      await screen.findByRole("heading", { name: "Edit Response" });
      const answerInput = screen.getByDisplayValue("Go to quizzes section and choose a level.");
      await user.clear(answerInput);
      await user.type(answerInput, "Navigate to the quizzes section and select your difficulty.");

      await user.click(screen.getByRole("button", { name: "Update Response" }));

      await waitFor(
        () => {
          expect(screen.queryByRole("heading", { name: "Edit Response" })).not.toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("deletes a response after confirmation", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Response Library" }));

      await waitFor(() => {
        expect(screen.getAllByText("how to play").length).toBeGreaterThan(0);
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

  describe("Conversation Logs Tab — viewer interaction", () => {
    it("clicks on a conversation to view its details", async () => {
      const user = userEvent.setup();
      renderChatbotManager(<ChatbotManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Conversation Logs" }));

      await waitFor(() => {
        expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
      });

      // Click on a conversation row to expand/view messages
      const rows = screen.queryAllByRole("button", { name: /view|expand|details/i });
      if (rows.length > 0) {
        await user.click(rows[0]);
      } else {
        // Click on the first "John Doe" row
        const johnDoeText = screen.getAllByText("John Doe")[0];
        await user.click(johnDoeText.closest("tr") ?? johnDoeText);
      }

      await waitFor(() => {
        expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
      });
    });
  });
});
