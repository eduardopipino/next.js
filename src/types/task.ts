export type TaskPriority = "low" | "medium" | "high";

export interface TaskDTO {
  _id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string | null;
  completed: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export const PRIORITY_CONFIG: Record<
  TaskPriority,
  { label: string; color: string; weight: number }
> = {
  high: { label: "Alta", color: "red", weight: 3 },
  medium: { label: "Média", color: "yellow", weight: 2 },
  low: { label: "Baixa", color: "teal", weight: 1 },
};
