const format = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

export const monthYear = (value) => format.format(new Date(value));

export const statusLabel = (essay) => (essay.published_at ? `Published ${monthYear(essay.published_at)}` : "Draft");

export const MESSAGES = {
  "slug taken": "That slug is taken.",
  invalid: "Check the title, the slug, and the text.",
  empty: "Write some text first.",
  "not found": "That essay no longer exists.",
};

export const describeError = (error, messages = MESSAGES) => messages[error.message] ?? "Something went wrong. Try again.";
