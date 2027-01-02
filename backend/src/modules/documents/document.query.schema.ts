
import { z } from "zod";

export const documentQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(100, "Arama terimi en fazla 100 karakter olabilir.")
    .optional(),

  fileType: z
    .enum(["PDF", "DOCX", "TXT", "IMAGE"])
    .optional(),

  status: z
    .enum(["UPLOADED", "PROCESSING", "READY", "FAILED"])
    .optional(),

  sortBy: z
    .enum(["createdAt", "name", "sizeBytes"])
    .default("createdAt"),

  sortOrder: z
    .enum(["asc", "desc"])
    .default("desc"),

  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(20),
});

export type DocumentQuery = z.infer<typeof documentQuerySchema>;
