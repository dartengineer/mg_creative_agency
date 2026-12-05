/** Delivery labels & status types — safe to import from browser code. */

export const DELIVERABLE_STATUS_LABELS = {
  in_progress: "In progress",
  internal_review: "Internal review",
  client_review: "With client",
  changes_requested: "Changes requested",
  approved: "Approved",
  released: "Released",
} as const;
export type DeliverableStatus = keyof typeof DELIVERABLE_STATUS_LABELS;

/** What the client sees — internal review stays internal. */
export function clientDeliverableLabel(s: DeliverableStatus) {
  if (s === "in_progress" || s === "internal_review") return "In progress";
  if (s === "client_review") return "Ready for your review";
  if (s === "changes_requested") return "Changes in progress";
  if (s === "approved") return "Approved — awaiting release";
  return "Released";
}

export const REVIEW_STATUS_LABELS = {
  submitted: "Submitted for internal review",
  returned: "Returned to the team",
  sent: "Sent to client",
  approved: "Approved by client",
  changes_requested: "Client requested changes",
} as const;
export type ReviewStatus = keyof typeof REVIEW_STATUS_LABELS;

export type PreviewType = "image" | "video" | "pdf" | "none";

export const FILE_KIND_LABELS = { client: "From client", shared: "Shared with client", internal: "Team only" } as const;
export type FileKind = keyof typeof FILE_KIND_LABELS;

export const TASK_STATUS_LABELS = { todo: "To do", in_progress: "In progress", review: "In review", done: "Done" } as const;
export type TaskStatus = keyof typeof TASK_STATUS_LABELS;

export const TASK_PRIORITY_LABELS = { low: "Low", normal: "Normal", high: "High", urgent: "Urgent" } as const;
export type TaskPriority = keyof typeof TASK_PRIORITY_LABELS;

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

/** Allowed upload types (brief §16: validate file types). */
export const ALLOWED_EXT = [
  "jpg", "jpeg", "png", "webp", "gif", "svg", "heic", "tif", "tiff", "psd", "ai", "eps", "pdf", "indd",
  "mp4", "mov", "m4v", "webm", "avi", "mkv", "mp3", "wav", "aac", "m4a",
  "zip", "rar", "7z", "fig", "sketch", "xd", "aep", "prproj", "otf", "ttf", "woff", "woff2",
  "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "key", "pages", "numbers",
];
