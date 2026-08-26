export interface FieldError {
  field: string;
  message: string;
}

export interface ApiSuccess<T = null> {
  success: true;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  errors: FieldError[];
  code?: string;
}

export type ApiResponse<T = null> = ApiSuccess<T> | ApiError;
