export interface User {
  _id: string;
  name: string;
  mobileNumber: number;
  role: "admin" | "teacher" | "accountant";
  isActive: boolean;
  createdAt: string;
}

export interface CreateUserInput {
  name: string;
  mobileNumber: number;
  password?: string;
  role: "admin" | "teacher" | "accountant";
  isActive?: boolean;
}

export type UpdateUserInput = Partial<CreateUserInput>;
