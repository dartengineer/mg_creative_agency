/** Labels for team workspace & finance operations — safe to import from browser code. */

export const EXPENSE_CATEGORIES = {
  software: "Software & subscriptions",
  equipment: "Equipment",
  freelancers: "Freelancers / contractors",
  stipends: "Staff pay & intern stipends",
  marketing: "Marketing & ads",
  office: "Office, rent & utilities",
  data: "Internet & data",
  transport: "Transport & logistics",
  production: "Printing & production",
  bank: "Bank & payment charges",
  other: "Other",
} as const;
export type ExpenseCategory = keyof typeof EXPENSE_CATEGORIES;

export const EXPENSE_METHODS = { bank_transfer: "Bank transfer", card: "Card", cash: "Cash", pos: "POS", other: "Other" } as const;
export type ExpenseMethod = keyof typeof EXPENSE_METHODS;
