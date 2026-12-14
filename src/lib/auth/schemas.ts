import { z } from "zod";

export const ROLES = ["player", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const signInSchema = z.object({
  email: z.email("Enter a valid email."),
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(100),
  email: z.email("Enter a valid email."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(72),
});

export const setRoleSchema = z.object({
  userId: z.uuid(),
  role: z.enum(ROLES),
});
