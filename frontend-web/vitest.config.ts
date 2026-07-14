import path from "path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

function svgMockPlugin() {
  return {
    name: "svg-mock",
    enforce: "pre" as const,
    load(id: string) {
      if (id.endsWith(".svg")) {
        return `export default function SvgMock() { return null; }`;
      }
    },
  };
}

/**
 * Industry-standard coverage exclusions — files with no meaningful runtime logic
 * or that are better validated indirectly (types, constants, barrels, UI primitives).
 */
const coverageBoilerplateExcludes = [
  "**/node_modules/**",
  "**/tests/**",
  "src/**/*.types.ts",
  "src/**/*.d.ts",
  "src/types/**",
  "src/**/index.ts",
  "src/**/*.constants.ts",
  "src/**/*.constants.*.ts",
  "src/constants/**",
  "src/**/*.data.ts",
  "src/**/*.schemas.ts",
  "src/**/*.mock.ts",
  "src/**/*.styles.ts",
  "src/styles/**",
  "src/app/**",
  "src/config/**",
  "src/assets/**",
  "src/**/*.api.ts",
  "src/components/ui/**",
  "src/lib/**",
  "src/components/form-controllers/**",
  "src/components/providers/**",
  "src/components/admin/admin-shared/**",
  "src/components/shared/**",
  "src/**/*.utils.ts",
  "src/resources/**/*.utils.ts",
];

/**
 * Scope coverage to admin screens covered by integration tests.
 * Other admin domains are excluded until their own suites are added.
 */
const coverageInclude = [
  "src/screens/admin/admin-dashboard/**",
  "src/screens/admin/SpiritFoodManagerPage/**",
  "src/screens/admin/QuestManagerPage/**",
  "src/screens/admin/QuizManagerPage/**",
  "src/screens/admin/MediaManagerPage/**",
  "src/screens/admin/QuestionManagerPage/**",
  "src/screens/admin/MediaLibraryManagerPage/**",
  "src/screens/admin/FlashcardManagerPage/**",
  "src/screens/admin/BadgeManagerPage/**",
  "src/screens/admin/TagManagerPage/**",
  "src/screens/admin/UserManagerPage/**",
  "src/screens/admin/UserDetailPage/**",
  "src/screens/admin/admin-group-management/**",
  "src/screens/admin/ChatbotManagerPage/**",
  "src/screens/admin/GlobalUpdatesManagerPage/**",
  "src/screens/admin/LegalContentManagerPage/**",
  "src/components/admin/admin-dashboard/**",
  "src/components/admin/admin-spirit-food/**",
  "src/components/admin/admin-quest/**",
  "src/components/admin/admin-quiz/**",
  "src/components/admin/admin-user-management/**",
  "src/components/admin/admin-group-management/**",
  "src/components/admin/admin-chatbot/**",
  "src/components/admin/admin-global-updates/**",
  "src/resources/admin-dashboard/**",
  "src/resources/admin-spirit-food/**",
  "src/resources/admin-quest/**",
  "src/resources/admin-quiz/**",
  "src/resources/admin-user-management/**",
  "src/resources/admin-group-management/**",
  "src/resources/admin-chatbot/**",
  "src/resources/admin-global-updates/**",
  "src/resources/admin-app-content/**",
  "src/resources/admin-media/**",
  "src/resources/admin-question/**",
  "src/resources/admin-flashcard/**",
  "src/resources/admin-flashcard-group/**",
  "src/resources/admin-badge/**",
  "src/resources/admin-tag/**",
  "src/components/shared/DataTable/**",
  "src/components/shared/FileUploader/**",
  "src/store/useAdminViewStore.ts",
];

export default defineConfig({
  plugins: [react(), svgMockPlugin()],
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup/vitest.setup.tsx"],
    globals: true,
    include: ["tests/**/*.integration.test.{ts,tsx}"],
    testTimeout: 20_000,
    fileParallelism: false,
    env: {
      NEXT_PUBLIC_API_BASE_URL: "http://localhost:3000",
    },
    coverage: {
      provider: "v8",
      reportsDirectory: "./coverage",
      reporter: ["text", "json-summary", "html"],
      reportOnFailure: true,
      include: coverageInclude,
      exclude: coverageBoilerplateExcludes,
      thresholds: {
        lines: 80,
        statements: 80,
        // Branches/functions are harder to fully exercise in UI integration tests
        branches: 70,
        functions: 64,
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
