export type AuthState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
  devVerifyUrl?: string;
};

export const initialAuthState: AuthState = { status: "idle" };
