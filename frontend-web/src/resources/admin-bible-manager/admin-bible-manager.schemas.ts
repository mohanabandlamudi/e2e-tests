import { z } from "zod";

export const AdminBibleIngestSchema = z
  .object({
    file: z.instanceof(File, {
      message: "Please select a file to upload.",
    }),
    format: z.enum(["lockman", "csv"]),
    bibleId: z
      .string()
      .trim()
      .min(1, "Please enter a Bible ID.")
      .max(50, "Bible ID cannot be longer than 50 characters.")
      .regex(/^[a-zA-Z0-9-]+$/, "Bible ID can only contain letters, numbers, and hyphens."),
    bibleVersionCode: z
      .string()
      .trim()
      .min(1, "Please enter a version code.")
      .max(20, "Version code cannot be longer than 20 characters."),
    bibleVersionName: z
      .string()
      .trim()
      .min(1, "Please enter a version name.")
      .max(100, "Version name cannot be longer than 100 characters."),
    languageCode: z.string().trim().length(3, "Language code must be exactly 3 letters."),
  })
  .check(({ value, issues }) => {
    const { file, format } = value;

    if (!(file instanceof File)) return;

    const fileName = file.name.toLowerCase();

    if (format === "lockman" && !fileName.endsWith(".txt")) {
      issues.push({
        code: "custom",
        path: ["file"],
        message: "Please upload a .txt file for the Lockman format.",
        input: file,
      });
    }

    if (format === "csv" && !fileName.endsWith(".csv")) {
      issues.push({
        code: "custom",
        path: ["file"],
        message: "Please upload a .csv file for the CSV format.",
        input: file,
      });
    }
  });
