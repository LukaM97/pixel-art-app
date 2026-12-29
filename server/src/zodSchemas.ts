import {z} from 'zod';

export const registerSchema = z.object({
    username: z.string().trim().min(2, "Username must be at least 2 characters long").max(32, "Username must be at most 32 characters long"),
    password: z.string().min(8, "Password must be at least 8 characters long").max(128, "Password must be at most 128 characters long"),
    confirmPassword: z.string().min(8, "Passwords do not match").max(128, "Passwords do not match")
})
.refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  }
);

export const loginSchema = z.object({
    username: z.string().trim().min(2, "Username must be at least 2 characters long").max(32, "Username must be at most 32 characters long"),
    password: z.string().min(8, "Password must be at least 8 characters long").max(128, "Password must be at most 128 characters long")
});


const firstString = (val: unknown): string | undefined => {
    if (Array.isArray(val)) return typeof val[0] === "string" ? val[0] : undefined;
    return typeof val === "string" ? val : undefined;
};

export const listPicturesQuerySchema = z.object({
    limit: z.preprocess((val) => {
        const raw = firstString(val);
        if (raw === undefined || raw.trim() === "") return 10;
        const n = Number(raw);
        return Number.isInteger(n) ? n : raw;
    }, z.number().int().min(1).max(25).default(10)),

    page: z.preprocess((val) => {
        const raw = firstString(val);
        if (raw === undefined || raw.trim() === "") return 1;
        const n = Number(raw);
        return Number.isInteger(n) ? n : raw;
    }, z.number().int().min(1).default(1)),

    author: z.preprocess((val) => {
        const raw = firstString(val)?.trim();
        return raw ? raw : undefined;
    }, z.string().min(1).optional()),

    older_first: z.preprocess((val) => {
        const raw = firstString(val)?.toLowerCase();
        if (raw === undefined) return false;
        if (raw === "true" || raw === "1") return true;
        if (raw === "false" || raw === "0") return false;
        return raw;
    }, z.boolean().default(false)),
});