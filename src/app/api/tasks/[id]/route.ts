import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { TaskModel } from "@/models/Task";
import { updateTaskSchema } from "@/schemas/task.schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;

    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "ID de tarefa inválido." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const task = await TaskModel.findById(id).lean();

    if (!task) {
      return NextResponse.json(
        { error: "Tarefa não encontrada." },
        { status: 404 },
      );
    }

    return NextResponse.json(task, { status: 200 });
  } catch (error) {
    console.error("Erro ao buscar tarefa:", error);
    return NextResponse.json(
      { error: "Erro interno ao buscar tarefa." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;

    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "ID de tarefa inválido." },
        { status: 400 },
      );
    }

    const body: unknown = await request.json();
    const parsed = updateTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dados inválidos.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const updatePayload: Record<string, unknown> = { ...parsed.data };
    if ("dueDate" in parsed.data) {
      updatePayload.dueDate = parsed.data.dueDate
        ? new Date(parsed.data.dueDate)
        : null;
    }

    const updated = await TaskModel.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    }).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Tarefa não encontrada." },
        { status: 404 },
      );
    }

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    console.error("Erro ao atualizar tarefa:", error);
    return NextResponse.json(
      { error: "Erro interno ao atualizar tarefa." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;

    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "ID de tarefa inválido." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const deleted = await TaskModel.findByIdAndDelete(id).lean();

    if (!deleted) {
      return NextResponse.json(
        { error: "Tarefa não encontrada." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { message: "Tarefa removida com sucesso." },
      { status: 200 },
    );
  } catch (error) {
    console.error("Erro ao excluir tarefa:", error);
    return NextResponse.json(
      { error: "Erro interno ao excluir tarefa." },
      { status: 500 },
    );
  }
}
