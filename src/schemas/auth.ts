import { z } from "zod";

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "nameShort"),
    phone: z.string().regex(/^[6-9]\d{9}$/, "invalidMobile"),
    email: z.string().email("invalidEmail").optional().or(z.literal("")),
    password: z.string().min(8, "passwordMin"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "passwordMismatch",
    path: ["confirm"],
  });

export const loginSchema = z.object({
  id: z.string().min(1, "required"),
  password: z.string().min(1, "required"),
});

export type RegisterForm = z.infer<typeof registerSchema>;
export type LoginForm = z.infer<typeof loginSchema>;
