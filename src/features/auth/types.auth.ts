export interface AuthResult {
  role: "admin" | "teacher" | "accountant" | "student";
  name: string;
}
