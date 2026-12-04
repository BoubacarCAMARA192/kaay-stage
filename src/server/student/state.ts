export type ProfileState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export const initialProfileState: ProfileState = { status: "idle" };
