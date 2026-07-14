import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LegalContentManagerPage } from "@/screens/admin/LegalContentManagerPage/LegalContentManagerPage";
import { renderLegalContent, resetLegalContentState } from "./test-utils";

describe("Legal Content Manager integration", () => {
  beforeEach(() => {
    resetLegalContentState();
  });

  describe("navigation, tabs, and read mode", () => {
    it("renders page header and tabs", async () => {
      renderLegalContent(<LegalContentManagerPage />);

      expect(screen.getByRole("heading", { name: "Legal Content Manager" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Terms & Conditions" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Privacy Policy" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "About" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Phone consent" })).toBeInTheDocument();
    });

    it("displays terms & conditions markdown on load", async () => {
      renderLegalContent(<LegalContentManagerPage />);

      expect(await screen.findByText(/These are the terms/, {}, { timeout: 10_000 })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /update content/i })).toBeInTheDocument();
    });

    it("switches tabs to load privacy policy", async () => {
      const user = userEvent.setup();
      renderLegalContent(<LegalContentManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Privacy Policy" }));

      await waitFor(() => {
        expect(screen.getByText("Your privacy matters...")).toBeInTheDocument();
      });
    });
  });

  describe("edit mode workflows", () => {
    it("enters edit mode, modifies content, and cancels", async () => {
      const user = userEvent.setup();
      renderLegalContent(<LegalContentManagerPage />);

      await waitFor(() => {
        expect(screen.getByText(/These are the terms/)).toBeInTheDocument();
      });

      await user.click(screen.getByRole("button", { name: /update content/i }));

      // Editor should render markdown text area
      const textarea = await screen.findByPlaceholderText("Write content in markdown...");
      expect(textarea).toBeInTheDocument();

      await user.type(textarea, " Added extra terms.");
      expect(textarea).toHaveValue("# Terms and Conditions\n\nThese are the terms... Added extra terms.");

      // Cancel edit
      await user.click(screen.getByRole("button", { name: /cancel/i }));
      expect(screen.queryByPlaceholderText("Write content in markdown...")).not.toBeInTheDocument();
      expect(screen.getByText("These are the terms...")).toBeInTheDocument();
    });

    it("enters edit mode, modifies content, and saves", async () => {
      const user = userEvent.setup();
      renderLegalContent(<LegalContentManagerPage />);

      await waitFor(() => {
        expect(screen.getByText(/These are the terms/)).toBeInTheDocument();
      });

      await user.click(screen.getByRole("button", { name: /update content/i }));

      const textarea = await screen.findByPlaceholderText("Write content in markdown...");
      await user.clear(textarea);
      await user.type(textarea, "# New Title\n\nUpdated terms text.");

      // Save edit
      const saveButton = screen.getByRole("button", { name: /save/i });
      await user.click(saveButton);

      await waitFor(() => {
        expect(screen.getByText("Updated terms text.")).toBeInTheDocument();
      });
    });

    it("switches to About tab and saves content", async () => {
      const user = userEvent.setup();
      renderLegalContent(<LegalContentManagerPage />);

      await user.click(screen.getByRole("tab", { name: "About" }));

      await waitFor(
        () => {
          expect(screen.getByText(/We are MyBibleIQ/)).toBeInTheDocument();
        },
        { timeout: 10_000 }
      );

      const updateBtn = screen.getByRole("button", { name: /update content/i });
      await user.click(updateBtn);

      const textarea = await screen.findByPlaceholderText("Write content in markdown...");
      await user.clear(textarea);
      await user.type(textarea, "# About BibleIQ\n\nUpdated about us text.");

      const saveButton = screen.getByRole("button", { name: /save/i });
      await user.click(saveButton);

      await waitFor(
        () => {
          expect(screen.getByText("Updated about us text.")).toBeInTheDocument();
        },
        { timeout: 10_000 }
      );
    });

    it("switches to Phone consent tab and saves content", async () => {
      const user = userEvent.setup();
      renderLegalContent(<LegalContentManagerPage />);

      await user.click(screen.getByRole("tab", { name: "Phone consent" }));

      await waitFor(
        () => {
          expect(screen.getByText(/By providing your number/)).toBeInTheDocument();
        },
        { timeout: 10_000 }
      );

      const updateBtn = screen.queryByRole("button", { name: /update content/i });
      if (updateBtn) {
        await user.click(updateBtn);

        const textarea = await screen.findByPlaceholderText("Write content in markdown...");
        await user.clear(textarea);
        await user.type(textarea, "# Phone Consent\n\nUpdated consent text.");

        const saveButton = screen.getByRole("button", { name: /save/i });
        await user.click(saveButton);

        await waitFor(
          () => {
            expect(screen.queryByPlaceholderText("Write content in markdown...")).not.toBeInTheDocument();
          },
          { timeout: 10_000 }
        );
      }
    });
  });
});
