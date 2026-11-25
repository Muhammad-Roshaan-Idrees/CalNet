import { z } from "zod"

/** WBS M1: admin passwords are at least 12 characters. */
export const MIN_PASSWORD_LENGTH = 12

export const signInSchema = z.object({
  email: z.email("Enter the email you use for CalNet admin.").trim().toLowerCase(),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Passwords are at least ${MIN_PASSWORD_LENGTH} characters.`),
})

export type SignInInput = z.infer<typeof signInSchema>
