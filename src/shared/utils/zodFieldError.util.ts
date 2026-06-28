import z from "zod";

export const zodFieldError = (result: { error: z.ZodError }) => {
  const fieldErrors: Record<string, string[]> = {};

  if (result.error instanceof z.ZodError) {
    const flattened = z.flattenError(result.error);

    const fieldErrorsMap = flattened.fieldErrors as Record<string, string[]>;
    for (const [key, messages] of Object.entries(fieldErrorsMap)) {
      if (messages && messages.length > 0) {
        fieldErrors[key] = messages;
      }
    }

    // Add global form errors if any
    if (flattened.formErrors.length > 0) {
      fieldErrors["_errors"] = flattened.formErrors;
    }
  }

  return fieldErrors;
};
