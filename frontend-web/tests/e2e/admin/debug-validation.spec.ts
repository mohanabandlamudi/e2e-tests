import { CreateAdminQuizRequestSchema } from "../../../src/resources/admin-quiz/admin-quiz.schemas";

async function run() {
  const payload = {
    title: "Untimed Shuffle Quiz",
    description: "Testing creation without time limits",
    difficulty: "EASY",
    tags: [],
    timeLimitType: "None",
    randomization: "ShuffleAll",
    questions: [
      {
        questionId: "11111111-1111-1111-1111-111111111111",
        order: 0,
        points: 5,
        difficulty: "EASY",
      },
    ],
    isSwordDrillEnabled: false,
    enableForSample: false,
  };

  const result = CreateAdminQuizRequestSchema.safeParse(payload);
  console.log("Validation Result:", JSON.stringify(result, null, 2));

  const payloadEdit = {
    title: "Exodus Advanced Edited",
    description: "Deep dive into Exodus",
    difficulty: "HARD",
    tags: ["Exodus", "Advanced"],
    timeLimitType: "TotalQuizTime",
    timeLimitValue: 600,
    randomization: "ShuffleAll",
    isSwordDrillEnabled: true,
    swordDrillConfig: {
      timeLimitType: "PerQuestion",
      timeLimitValue: 15,
      randomization: "ShuffleAll",
      allowSolo: true,
      allowMultiplayer: true,
      allowQuick: true,
    },
    enableForSample: false,
    questions: [
      {
        questionId: "11111111-1111-1111-1111-111111111111",
        order: 0,
        points: 10,
        difficulty: "MEDIUM",
      },
    ],
  };

  const resultEdit = CreateAdminQuizRequestSchema.safeParse(payloadEdit);
  console.log("Validation Edit Result:", JSON.stringify(resultEdit, null, 2));
}

run().catch(console.error);
