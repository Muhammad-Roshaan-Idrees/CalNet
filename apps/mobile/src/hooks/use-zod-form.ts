import { useState } from 'react';
import type { z } from 'zod';

import { getFieldErrors, hasErrors, type FieldErrors } from '@/lib/validation';

/**
 * Minimal form state on top of a zod schema. Errors appear after the first submit attempt,
 * then update live as the user fixes each field.
 */
export function useZodForm<Schema extends z.ZodType<Record<string, unknown>>>(
  schema: Schema,
  initialValues: z.input<Schema>,
) {
  type Values = z.input<Schema>;
  const [values, setValues] = useState<Values>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<Values>>({});
  const [hasSubmitted, setSubmitted] = useState(false);

  const setField = <Field extends keyof Values>(field: Field, value: Values[Field]) => {
    const next = { ...(values as Record<string, unknown>), [field]: value } as Values;
    setValues(next);
    if (hasSubmitted) setErrors(getFieldErrors(schema, next));
  };

  /** Returns the parsed values when valid, otherwise shows the errors and returns null. */
  const validate = (): z.output<Schema> | null => {
    setSubmitted(true);
    const nextErrors = getFieldErrors(schema, values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return null;
    return schema.parse(values);
  };

  return { values, errors, setField, setValues, validate };
}
