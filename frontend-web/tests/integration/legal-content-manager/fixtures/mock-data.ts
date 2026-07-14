export const mockLegalDocs: Record<string, { title: string; content: string; updatedAt: string }> = {
  terms: {
    title: "Terms and Conditions",
    content: "# Terms and Conditions\n\nThese are the terms...",
    updatedAt: "2026-06-01T00:00:00.000Z",
  },
  privacy: {
    title: "Privacy Policy",
    content: "# Privacy Policy\n\nYour privacy matters...",
    updatedAt: "2026-06-02T00:00:00.000Z",
  },
  about: {
    title: "About Us",
    content: "# About Us\n\nWe are MyBibleIQ...",
    updatedAt: "2026-06-03T00:00:00.000Z",
  },
  twilio: {
    title: "Phone Consent",
    content: "# Phone Consent\n\nBy providing your number...",
    updatedAt: "2026-06-04T00:00:00.000Z",
  },
};
