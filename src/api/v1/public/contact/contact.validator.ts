import z from "zod";

export const contactSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .openapi({ example: "Samuel Archibong" }),
  email: z.email("Invalid email address")
    .openapi({ example: "samuelarchitude@email.com" }),
  subject: z.string().min(1, "Please select a subject")
    .openapi({ example: "API Service" }),
  message: z.string().min(10, "Message must be at least 10 characters")
    .openapi({ example: "Hi I would like to make an inquire about your api services..." }),

})

export const contactQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

export type ContactFormValues = z.infer<typeof contactSchema>