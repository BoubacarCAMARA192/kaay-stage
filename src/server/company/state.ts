export type CompanyState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export const initialCompanyState: CompanyState = { status: "idle" };
