import { z } from "zod";

export const taskPrioritySchema = z.enum(["low", "medium", "high"]);

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "O título é obrigatório.")
    .max(120, "O título pode ter no máximo 120 caracteres."),
  description: z
    .string()
    .trim()
    .max(2000, "A descrição pode ter no máximo 2000 caracteres.")
    .optional()
    .default(""),
  priority: taskPrioritySchema.default("medium"),
  dueDate: z
    .string()
    .datetime({ message: "Data inválida." })
    .nullable()
    .optional()
    .default(null),
  tags: z
    .array(z.string().trim().min(1).max(30))
    .max(5, "Máximo de 5 tags por tarefa.")
    .optional()
    .default([]),
});

// Definido separadamente sem .default() para não sobrescrever campos omitidos em requisições PATCH
export const updateTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "O título é obrigatório.")
    .max(120, "O título pode ter no máximo 120 caracteres.")
    .optional(),
  description: z
    .string()
    .trim()
    .max(2000, "A descrição pode ter no máximo 2000 caracteres.")
    .optional(),
  priority: taskPrioritySchema.optional(),
  dueDate: z
    .string()
    .datetime({ message: "Data inválida." })
    .nullable()
    .optional(),
  completed: z.boolean().optional(),
  tags: z
    .array(z.string().trim().min(1).max(30))
    .max(5, "Máximo de 5 tags.")
    .optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
