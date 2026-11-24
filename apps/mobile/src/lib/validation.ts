import type { z } from 'zod';

export type FieldErrors<Values> = Partial<Record<keyof Values, string>>;

/** Runs a zod schema and returns the first message per field, or an empty object when valid. */
export function getFieldErrors<Schema extends z.ZodType>(
  schema: Schema,
  values: unknown,
): FieldErrors<z.input<Schema>> {
  const result = schema.safeParse(values);
  if (result.success) return {};

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? '');
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors as FieldErrors<z.input<Schema>>;
}

export function hasErrors<Values>(errors: FieldErrors<Values>): boolean {
  return Object.values(errors).some(Boolean);
}
