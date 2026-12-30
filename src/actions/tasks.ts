"use server";

import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/mongodb";
import { type ITask, TaskModel } from "@/models/Task";
import { createTaskSchema, updateTaskSchema } from "@/schemas/task.schema";
import type { TaskDTO } from "@/types/task";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

function serializeTask(doc: ITask | Record<string, unknown>): TaskDTO {
  const plain = doc as Record<string, unknown>;
  return {
    _id: String(plain._id),
    title: String(plain.title ?? ""),
    description: String(plain.description ?? ""),
    priority: plain.priority as TaskDTO["priority"],
    dueDate: plain.dueDate
      ? new Date(String(plain.dueDate)).toISOString()
      : null,
    completed: Boolean(plain.completed),
    tags: Array.isArray(plain.tags) ? (plain.tags as string[]) : [],
    createdAt: new Date(String(plain.createdAt)).toISOString(),
    updatedAt: new Date(String(plain.updatedAt)).toISOString(),
  };
}

export async function createTaskAction(
  input: unknown,
): Promise<ActionResult<TaskDTO>> {
  try {
    const parsed = createTaskSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Dados inválidos." };
    }

    await connectToDatabase();
    const created = await TaskModel.create({
      ...parsed.data,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
    });

    revalidatePath("/");
    return { success: true, data: serializeTask(created.toObject()) };
  } catch (error) {
    console.error("Erro ao criar tarefa:", error);
    return { success: false, error: "Erro interno ao criar tarefa." };
  }
}

export async function updateTaskAction(
  id: string,
  input: unknown,
): Promise<ActionResult<TaskDTO>> {
  try {
    if (!Types.ObjectId.isValid(id)) {
      return { success: false, error: "ID de tarefa inválido." };
    }

    const parsed = updateTaskSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Dados inválidos." };
    }

    await connectToDatabase();

    const updatePayload: Record<string, unknown> = { ...parsed.data };
    if ("dueDate" in parsed.data) {
      updatePayload.dueDate = parsed.data.dueDate
        ? new Date(parsed.data.dueDate)
        : null;
    }

    const updated = await TaskModel.findByIdAndUpdate(id, updatePayload, {
      returnDocument: "after",
      runValidators: true,
    }).lean();

    if (!updated) {
      return { success: false, error: "Tarefa não encontrada." };
    }

    revalidatePath("/");
    return { success: true, data: serializeTask(updated) };
  } catch (error) {
    console.error("Erro ao atualizar tarefa:", error);
    return { success: false, error: "Erro interno ao atualizar tarefa." };
  }
}

export async function deleteTaskAction(
  id: string,
): Promise<ActionResult<{ id: string }>> {
  try {
    if (!Types.ObjectId.isValid(id)) {
      return { success: false, error: "ID de tarefa inválido." };
    }

    await connectToDatabase();
    const deleted = await TaskModel.findByIdAndDelete(id).lean();

    if (!deleted) {
      return { success: false, error: "Tarefa não encontrada." };
    }

    revalidatePath("/");
    return { success: true, data: { id } };
  } catch (error) {
    console.error("Erro ao excluir tarefa:", error);
    return { success: false, error: "Erro interno ao excluir tarefa." };
  }
}
