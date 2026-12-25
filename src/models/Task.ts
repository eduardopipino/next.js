import mongoose, { type Document, type Model, Schema } from "mongoose";
import type { TaskPriority } from "@/types/task";

export interface ITask extends Document {
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: Date | null;
  completed: boolean;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
      index: true,
    },
    dueDate: {
      type: Date,
      default: null,
      index: true,
    },
    completed: {
      type: Boolean,
      default: false,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    // SUGESTÃO FUTURA:
    // subtasks: [{ title: String, done: Boolean }] -> checklist interno na tarefa
    // recurrence: { type: String, enum: ["none", "daily", "weekly", "monthly"], default: "none" }
    // userId: { type: Schema.Types.ObjectId, ref: "User", index: true } -> multiusuário com Auth.js
  },
  {
    timestamps: true,
  },
);

export const TaskModel: Model<ITask> =
  mongoose.models.Task ?? mongoose.model<ITask>("Task", TaskSchema);
