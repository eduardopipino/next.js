export const dynamic = "force-dynamic";
import { TaskDashboard } from "@/components/TaskDashboard";
import { connectToDatabase } from "@/lib/mongodb";
import { TaskModel } from "@/models/Task";
import type { TaskDTO } from "@/types/task";

async function getInitialTasks(): Promise<TaskDTO[]> {
  await connectToDatabase();
  const docs = await TaskModel.find().sort({ createdAt: -1 }).lean();

  return docs.map((doc) => ({
    _id: String(doc._id),
    title: doc.title,
    description: doc.description ?? "",
    priority: doc.priority,
    dueDate: doc.dueDate ? new Date(doc.dueDate).toISOString() : null,
    completed: Boolean(doc.completed),
    tags: doc.tags ?? [],
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  }));
}

export default async function HomePage() {
  const initialTasks = await getInitialTasks();
  return <TaskDashboard initialTasks={initialTasks} />;
}
