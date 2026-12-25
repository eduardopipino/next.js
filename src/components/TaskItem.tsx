"use client";

import { Badge, Checkbox, Group, Paper, Text } from "@mantine/core";
import { IconCalendar } from "@tabler/icons-react";
import dayjs from "dayjs";
import { PRIORITY_CONFIG, type TaskDTO } from "@/types/task";

interface TaskItemProps {
  task: TaskDTO;
  onToggle: (task: TaskDTO) => void;
  onSelect: (task: TaskDTO) => void;
}

export function TaskItem({ task, onToggle, onSelect }: TaskItemProps) {
  const priority = PRIORITY_CONFIG[task.priority];
  const isOverdue =
    Boolean(task.dueDate) &&
    !task.completed &&
    dayjs(task.dueDate).isBefore(dayjs(), "day");

  return (
    <Paper
      withBorder
      p="sm"
      radius="md"
      shadow="xs"
      onClick={() => onSelect(task)}
      style={{ cursor: "pointer" }}
    >
      <Group justify="space-between" wrap="nowrap" gap="sm">
        <Group wrap="nowrap" gap="sm" style={{ minWidth: 0, flex: 1 }}>
          <Checkbox
            checked={task.completed}
            onChange={() => onToggle(task)}
            onClick={(event) => event.stopPropagation()}
            aria-label={`Marcar "${task.title}" como ${task.completed ? "pendente" : "concluída"}`}
          />
          <Text
            fw={500}
            truncate="end"
            td={task.completed ? "line-through" : undefined}
            c={task.completed ? "dimmed" : undefined}
          >
            {task.title}
          </Text>
        </Group>

        <Group gap="xs" wrap="nowrap">
          <Badge color={priority.color} variant="light" size="sm">
            {priority.label}
          </Badge>

          {task.dueDate && (
            <Group gap={4} wrap="nowrap">
              <IconCalendar
                size={14}
                color={
                  isOverdue
                    ? "var(--mantine-color-red-6)"
                    : "var(--mantine-color-dimmed)"
                }
              />
              <Text
                size="xs"
                c={isOverdue ? "red" : "dimmed"}
                fw={isOverdue ? 600 : 400}
              >
                {dayjs(task.dueDate).format("DD/MM/YYYY")}
              </Text>
            </Group>
          )}
        </Group>
      </Group>
    </Paper>
  );
}
