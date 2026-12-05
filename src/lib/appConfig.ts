export const themes = {
  "paper-light": "Paper Light",
  "terminal-dark": "Terminal Dark",
  "tactile-pop": "Tactile Pop",
  "editorial-warm": "Editorial Warm",
  "midnight-indigo": "Midnight Indigo",
} as const;

export type Theme = keyof typeof themes;

export const APP_CONFIG = {
  APP_ID: "83",
  APP_SLUG: "splitbill",
  APP_NAME: "Offline Bill Splitter",
  APP_SHORT_NAME: "SplitBill",
  APP_TAGLINE: "Split group trip and roommate expenses offline with minimal-transaction debt simplification and UPI links.",
  CATEGORY: "utilities",
  DEFAULT_THEME: "paper-light" as Theme,
};
