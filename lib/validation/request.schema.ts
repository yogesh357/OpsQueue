import { z } from "zod";
import { VALID_PRIORITIES, VALID_SKILLS } from "@/lib/types";

export const createRequestSchema = z.object({
  title: z
    .string({
      required_error: "Title is required.",
      invalid_type_error: "Title must be a string.",
    })
    .trim()
    .min(3, "Title must be between 3 and 120 characters.")
    .max(120, "Title must be between 3 and 120 characters."),
  priority: z
    .number({
      required_error: "Priority is required.",
      invalid_type_error: "Priority must be an integer (1, 2, or 3).",
    })
    .int("Priority must be an integer (1, 2, or 3).")
    .refine((val): val is 1 | 2 | 3 => VALID_PRIORITIES.includes(val as 1 | 2 | 3), {
      message: "Priority must be 1 (High), 2 (Medium), or 3 (Low).",
    }),
  skill: z.enum(VALID_SKILLS, {
    required_error: "Skill is required.",
    invalid_type_error: "Skill must be one of: api, ui, data, security.",
  }),
  effortPoints: z
    .number({
      required_error: "Effort points is required.",
      invalid_type_error: "Effort points must be an integer between 1 and 5.",
    })
    .int("Effort points must be an integer between 1 and 5.")
    .min(1, "Effort points must be between 1 and 5.")
    .max(5, "Effort points must be between 1 and 5."),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export const seedDataSchema = z.object({
  agents: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      skills: z.array(z.enum(VALID_SKILLS)),
      capacityPoints: z.number().int().min(0),
    })
  ),
  requests: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string().min(3).max(120),
      priority: z
        .number()
        .int()
        .refine((val): val is 1 | 2 | 3 => VALID_PRIORITIES.includes(val as 1 | 2 | 3)),
      createdAt: z.string().min(1),
      skill: z.enum(VALID_SKILLS),
      effortPoints: z.number().int().min(1).max(5),
    })
  ),
});

export type SeedData = z.infer<typeof seedDataSchema>;
