import { z } from "zod"; 

export const LoginSchema = z.object({
    username: z.string().min(1, { message: "Username is required" }).trim().min(3, { message: "Username must be at least 3 characters long" }).max(20, { message: "Username must be at most 20 characters long" }),
    password: z.string().min(1, { message: "Password is required" }).trim().min(6, { message: "Password must be at least 6 characters long" }).max(50, { message: "Password must be at most 50 characters long" }),
});

export type LoginInput = z.infer<typeof LoginSchema>;