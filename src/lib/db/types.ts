import type { ApplicationStatus, DepartmentId } from "../internship";
import type { AnswerValue, CleanApplication } from "../validation";

export type ApplicationNote = {
  id: string;
  application_id: string;
  body: string;
  author: string;
  created_at: string;
};

export type Application = {
  id: string;
  reference: string;
  created_at: string;
  updated_at: string;
  department: DepartmentId;
  second_department: DepartmentId | null;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  current_status: string;
  common_answers: Record<string, AnswerValue>;
  department_answers: Record<string, AnswerValue>;
  consent: boolean;
  status: ApplicationStatus;
  interview_at: string | null;
};

export type ApplicationFilters = {
  q?: string;
  department?: string;
  status?: string;
  sort?: "newest" | "oldest";
};

export type ApplicationUpdate = Partial<Pick<Application, "status" | "interview_at">>;

export interface ApplicationStore {
  create(data: CleanApplication, reference: string): Promise<Application>;
  list(filters?: ApplicationFilters): Promise<Application[]>;
  get(id: string): Promise<Application | null>;
  update(id: string, patch: ApplicationUpdate): Promise<void>;
  listNotes(applicationId: string): Promise<ApplicationNote[]>;
  addNote(applicationId: string, body: string, author: string): Promise<void>;
}
