import type { FieldErrors } from "./schema";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: FieldErrors,
  ) {
    super(message);
  }
}

export const notFound = (what = "Project") => new ApiError(404, "not_found", `${what} not found`);
