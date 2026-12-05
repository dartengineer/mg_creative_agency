import { BUDGET_OPTIONS, SERVICE_IDS, SOURCE_OPTIONS, TIMELINE_OPTIONS } from "./site";

export const LEAD_STATUSES = ["new", "contacted", "qualified", "proposal_sent", "won", "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  proposal_sent: "Proposal Sent",
  won: "Won",
  lost: "Lost",
};

export type LeadType = "project" | "contact";

export type LeadInput = {
  type: LeadType;
  name: string;
  email: string;
  phone: string;
  company: string;
  services: string[];
  subject: string;
  message: string;
  budget: string;
  timeline: string;
  deadline: string;
  reference_links: string;
  source: string;
};

export type CleanLead = Omit<LeadInput, "deadline"> & { deadline: string | null };

export const emptyLead: LeadInput = {
  type: "project",
  name: "",
  email: "",
  phone: "",
  company: "",
  services: [],
  subject: "",
  message: "",
  budget: "",
  timeline: "",
  deadline: "",
  reference_links: "",
  source: "",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;

function str(v: unknown, max = 200) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function validateLead(input: Partial<LeadInput>): { errors: Record<string, string>; data: CleanLead | null } {
  const errors: Record<string, string> = {};
  const type: LeadType = input.type === "contact" ? "contact" : "project";

  const data: CleanLead = {
    type,
    name: str(input.name, 120),
    email: str(input.email, 160).toLowerCase(),
    phone: str(input.phone, 30),
    company: str(input.company, 120),
    services: Array.isArray(input.services)
      ? input.services.filter((s): s is string => typeof s === "string" && (SERVICE_IDS as readonly string[]).includes(s))
      : [],
    subject: str(input.subject, 160),
    message: str(input.message, 5000),
    budget: str(input.budget, 60),
    timeline: str(input.timeline, 60),
    deadline: /^\d{4}-\d{2}-\d{2}$/.test(str(input.deadline, 10)) ? str(input.deadline, 10) : null,
    reference_links: str(input.reference_links, 2000),
    source: str(input.source, 60),
  };

  if (data.name.length < 2) errors.name = "Please enter your name.";
  if (!EMAIL_RE.test(data.email)) errors.email = "Please enter a valid email address.";
  if (data.phone && !PHONE_RE.test(data.phone)) errors.phone = "Please enter a valid phone number.";

  if (type === "project") {
    if (!data.phone) errors.phone = "Please enter a phone / WhatsApp number.";
    if (data.services.length === 0) errors.services = "Please choose at least one service.";
    if (data.message.length < 20) errors.message = "Please describe your project in a little more detail (20+ characters).";
    if (data.budget && !(BUDGET_OPTIONS as readonly string[]).includes(data.budget)) errors.budget = "Please choose a budget range.";
    if (!(TIMELINE_OPTIONS as readonly string[]).includes(data.timeline)) errors.timeline = "Please choose a timeline.";
    if (data.source && !(SOURCE_OPTIONS as readonly string[]).includes(data.source)) data.source = "Other";
  } else {
    if (!data.subject) errors.subject = "Please add a subject.";
    if (data.message.length < 10) errors.message = "Please write a short message.";
  }

  return { errors, data: Object.keys(errors).length ? null : data };
}
