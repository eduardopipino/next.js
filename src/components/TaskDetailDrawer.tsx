"use client";

import {
  Alert,
  Button,
  Divider,
  Drawer,
  Group,
  SegmentedControl,
  Stack,
  Switch,
  TagsInput,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconTrash } from "@tabler/icons-react";
import dayjs from "dayjs";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { deleteTaskAction, updateTaskAction } from "@/actions/tasks";
import { updateTaskSchema } from "@/schemas/task.schema";
import type { TaskDTO, TaskPriority } from "@/types/task";

interface TaskDetailDrawerProps {
  task: TaskDTO | null;
  onClose: () => void;
  onUpdated: (task: TaskDTO) => void;
  onDeleted: (id: string) => void;
}

export function TaskDetailDrawer({
  task,
  onClose,
  onUpdated,
  onDeleted,
}: TaskDetailDrawerProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const lastLoadedTaskIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!task) {
      lastLoadedTaskIdRef.current = null;
      return;
    }

    if (lastLoadedTaskIdRef.current === task._id) {
      return;
    }

    lastLoadedTaskIdRef.current = task._id;
    setTitle(task.title);
    setDescription(task.description);
    setPriority(task.priority);
    setDueDate(task.dueDate ? dayjs(task.dueDate).format("YYYY-MM-DD") : null);
    setCompleted(task.completed);
    setTags(task.tags);
    setErrors({});
    setConfirmDelete(false);
  }, [task]);
  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!task) return;

    setErrors({});
    const payload = {
      title,
      description,
      priority,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      completed,
      tags,
    };

    const parsed = updateTaskSchema.safeParse(payload);
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({
        title: fieldErrors.title?.[0] ?? "",
        description: fieldErrors.description?.[0] ?? "",
        tags: fieldErrors.tags?.[0] ?? "",
      });
      return;
    }

    try {
      setSaving(true);
      const result = await updateTaskAction(task._id, parsed.data);

      if (!result.success) {
        throw new Error(result.error);
      }

      onUpdated(result.data);
      notifications.show({
        title: "Alterações salvas",
        message: "A tarefa foi atualizada com sucesso.",
        color: "indigo",
      });
      onClose();
    } catch {
      notifications.show({
        title: "Erro",
        message: "Não foi possível salvar as alterações.",
        color: "red",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!task) return;

    try {
      setDeleting(true);
      const result = await deleteTaskAction(task._id);

      if (!result.success) {
        throw new Error(result.error);
      }

      onDeleted(task._id);
      notifications.show({
        title: "Tarefa excluída",
        message: `"${task.title}" foi removida.`,
        color: "gray",
      });
      onClose();
    } catch {
      notifications.show({
        title: "Erro",
        message: "Não foi possível excluir a tarefa.",
        color: "red",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Drawer
      opened={Boolean(task)}
      onClose={onClose}
      position="right"
      size="md"
      title="Detalhes e Edição da Tarefa"
    >
      {task && (
        <form onSubmit={handleSave}>
          <Stack gap="md">
            <Switch
              label={completed ? "Concluída" : "Pendente"}
              checked={completed}
              onChange={(event) => setCompleted(event.currentTarget.checked)}
              color="teal"
              size="md"
            />

            <TextInput
              label="Título"
              required
              value={title}
              onChange={(event) => setTitle(event.currentTarget.value)}
              error={errors.title}
            />

            <Textarea
              label="Descrição"
              placeholder="Adicione detalhes sobre esta tarefa..."
              autosize
              minRows={4}
              maxRows={8}
              value={description}
              onChange={(event) => setDescription(event.currentTarget.value)}
              error={errors.description}
            />

            <Stack gap={4}>
              <Text size="sm" fw={500}>
                Prioridade
              </Text>
              <SegmentedControl
                fullWidth
                value={priority}
                onChange={(value) => setPriority(value as TaskPriority)}
                data={[
                  { label: "Baixa", value: "low" },
                  { label: "Média", value: "medium" },
                  { label: "Alta", value: "high" },
                ]}
              />
            </Stack>

            <DateInput
              label="Data de vencimento"
              placeholder="Sem data definida"
              valueFormat="DD/MM/YYYY"
              clearable
              value={dueDate}
              onChange={setDueDate}
            />

            <TagsInput
              label="Tags"
              placeholder="Adicione tags (máx. 5)"
              maxTags={5}
              value={tags}
              onChange={setTags}
              error={errors.tags}
            />

            <Divider />

            <Stack gap={2}>
              <Text size="xs" c="dimmed">
                Criada em:{" "}
                {dayjs(task.createdAt).format("DD/MM/YYYY [às] HH:mm")}
              </Text>
              <Text size="xs" c="dimmed">
                Última atualização:{" "}
                {dayjs(task.updatedAt).format("DD/MM/YYYY [às] HH:mm")}
              </Text>
            </Stack>

            <Group justify="space-between" mt="sm">
              {!confirmDelete ? (
                <Button
                  variant="subtle"
                  color="red"
                  leftSection={<IconTrash size={16} />}
                  onClick={() => setConfirmDelete(true)}
                  disabled={saving}
                >
                  Excluir
                </Button>
              ) : (
                <Alert color="red" p="xs" w="100%">
                  <Group justify="space-between" align="center">
                    <Text size="xs" fw={500}>
                      Confirmar exclusão?
                    </Text>
                    <Group gap="xs">
                      <Button
                        size="xs"
                        variant="default"
                        onClick={() => setConfirmDelete(false)}
                        disabled={deleting}
                      >
                        Não
                      </Button>
                      <Button
                        size="xs"
                        color="red"
                        onClick={handleDelete}
                        loading={deleting}
                      >
                        Sim, excluir
                      </Button>
                    </Group>
                  </Group>
                </Alert>
              )}

              {!confirmDelete && (
                <Button
                  type="submit"
                  leftSection={<IconCheck size={16} />}
                  loading={saving}
                >
                  Salvar Alterações
                </Button>
              )}
            </Group>
          </Stack>
        </form>
      )}
    </Drawer>
  );
}
