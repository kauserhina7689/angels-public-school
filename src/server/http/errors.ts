import { FieldError } from "@/types/api";

export enum HttpStatus {
  OK = 200,
  CREATED = 201,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  INTERNAL_ERROR = 500,
}

export class AppError extends Error {
  status: HttpStatus;
  errors: FieldError[];
  code?: string;

  constructor(
    message: string,
    status: HttpStatus = HttpStatus.INTERNAL_ERROR,
    errors: FieldError[] = [],
    code?: string
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
}
