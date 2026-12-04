import {
  CURRENT_STATUS_OPTIONS,
  DEPARTMENT_IDS,
  commonQuestions,
  getDepartment,
  programme,
  type DepartmentId,
  type Question,
} from "./internship";

export type AnswerValue = string | string[];

/** Shape the form sends to the server (and that the form keeps in state). */
export type ApplicationInput = {
  department: string;
  second_department: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  current_status: string;
  common_answers: Record<string, AnswerValue>;
  department_answers: Record<string, AnswerValue>;
  consent: boolean;
};

export type CleanApplication = Omit<ApplicationInput, "department" | "second_department"> & {
  department: DepartmentId;
  second_department: DepartmentId | null;
};

export type FieldErrors = Record<string, string>;

export const emptyApplication: ApplicationInput = {
  department: "",
  second_department: "",
  full_name: "",
  email: "",
  phone: "",
  city: "",
  state: "",
  current_status: "",
  common_answers: {},
  department_answers: {},
  consent: false,
};

const MAX_TEXT = 3000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;

function str(v: unknown, max = 200) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function isUrl(v: string) {
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return u.hostname.includes(".");
  } catch {
    return false;
  }
}

function checkAnswers(
  questions: Question[],
  raw: unknown,
  prefix: string,
  errors: FieldErrors,
): Record<string, AnswerValue> {
  const source = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: Record<string, AnswerValue> = {};
  for (const q of questions) {
    const key = `${prefix}.${q.id}`;
    const v = source[q.id];
    if (q.type === "checkboxes") {
      const list = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!q.options?.includes(x)) : [];
      if (q.required && list.length === 0) errors[key] = "Please select at least one option.";
      out[q.id] = list;
      continue;
    }
    const value = str(v, MAX_TEXT);
    if (!value) {
      if (q.required) errors[key] = "This question is required.";
      out[q.id] = "";
      continue;
    }
    if ((q.type === "select" || q.type === "radio") && !q.options?.includes(value)) {
      errors[key] = "Please choose one of the options.";
    } else if (q.type === "url" && !isUrl(value)) {
      errors[key] = "Please enter a valid link (e.g. behance.net/yourname).";
    } else if (q.type === "textarea" && q.required && value.length < 10) {
      errors[key] = "Please add a little more detail.";
    }
    out[q.id] = value;
  }
  return out;
}

export type Step = "department" | "personal" | "common" | "department_questions" | "review";

/**
 * Validates an application. Pass `steps` to validate only the fields of some
 * form steps (used by the client between steps); the server validates all.
 */
export function validateApplication(
  input: Partial<ApplicationInput>,
  steps: Step[] = ["department", "personal", "common", "department_questions", "review"],
): { errors: FieldErrors; data: CleanApplication | null } {
  const errors: FieldErrors = {};
  const has = (s: Step) => steps.includes(s);

  const department = str(input.department);
  const second = str(input.second_department);
  const dept = getDepartment(department);

  if (has("department")) {
    if (!dept) errors.department = "Please choose a department.";
    if (second) {
      if (!programme.allowSecondPreference) errors.second_department = "Second preference is not available.";
      else if (!(DEPARTMENT_IDS as readonly string[]).includes(second)) errors.second_department = "Unknown department.";
      else if (second === department) errors.second_department = "Pick a different department from your first choice.";
    }
  }

  const personal = {
    full_name: str(input.full_name, 120),
    email: str(input.email, 160).toLowerCase(),
    phone: str(input.phone, 30),
    city: str(input.city, 80),
    state: str(input.state, 80),
    current_status: str(input.current_status, 40),
  };
  if (has("personal")) {
    if (personal.full_name.length < 3) errors.full_name = "Please enter your full name.";
    if (!EMAIL_RE.test(personal.email)) errors.email = "Please enter a valid email address.";
    if (!PHONE_RE.test(personal.phone)) errors.phone = "Please enter a valid phone / WhatsApp number.";
    if (!personal.city) errors.city = "Please enter your city.";
    if (!personal.state) errors.state = "Please enter your state.";
    if (!(CURRENT_STATUS_OPTIONS as readonly string[]).includes(personal.current_status))
      errors.current_status = "Please select your current status.";
  }

  const commonErrors: FieldErrors = {};
  const common_answers = checkAnswers(commonQuestions, input.common_answers, "common", commonErrors);
  if (has("common")) Object.assign(errors, commonErrors);

  const deptErrors: FieldErrors = {};
  const department_answers = dept ? checkAnswers(dept.questions, input.department_answers, "dept", deptErrors) : {};
  if (has("department_questions")) Object.assign(errors, deptErrors);

  const consent = input.consent === true;
  if (has("review") && !consent) errors.consent = "Please confirm you have read the expectations and privacy notice.";

  if (Object.keys(errors).length > 0 || !dept) return { errors, data: null };

  return {
    errors,
    data: {
      department: dept.id,
      second_department: second ? (second as DepartmentId) : null,
      ...personal,
      common_answers,
      department_answers,
      consent,
    },
  };
}
