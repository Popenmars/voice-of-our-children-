import type { ZodError } from "zod";

export function fieldErrorsFromZod(error: ZodError): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "_form";
    if (!errors[key]) errors[key] = [];
    errors[key].push(issue.message);
  }
  return errors;
}

export function firstFieldError(error: ZodError): string {
  return error.issues[0]?.message ?? "Please check the form and try again.";
}
