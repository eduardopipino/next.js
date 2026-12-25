"use client";

import {
  Button,
  Group,
  Modal,
  SegmentedControl,
  Stack,
  TagsInput,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { notifications } from "@mantine/notifications";
import { IconPlus } from "@tabler/icons-react";
import { type FormEvent, useState } from "react";
import { createTaskSchema } from "@/schemas/task.schema";
import type { TaskDTO, TaskPriority } from "@/types/task";

interface CreateTaskModalProps {
  opened: boolean;
  onClose: () => void;
  onCreated: (task: TaskDTO) => void;
}

export function CreateTaskModal({
  opened,
  onClose,
  onCreated,
}: CreateTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPriority("medium");
    setDueDate(null);
    setTags([]);
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrors({});

    const payload = {
      title,
      description,
      priority,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      tags,
    };

    const parsed = createTaskSchema.safeParse(payload);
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
      setSubmitting(true);
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      if (!response.ok) {
        throw new Error("Falha ao criar tarefa.");
      }

      const created: TaskDTO = await response.json();
      onCreated(created);
      notifications.show({
        title: "Tarefa criada",
        message: `"${created.title}" foi adicionada à sua lista.`,
        color: "teal",
      });
      handleClose();
    } catch {
      notifications.show({
        title: "Erro",
        message:
          "Não foi possível criar a tarefa. Verifique a conexão com o MongoDB.",
        color: "red",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title="Nova Tarefa"
      centered
      size="md"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          <TextInput
            label="Título"
            placeholder="Ex.: Configurar backup do banco local"
            required
            value={title}
            onChange={(event) => setTitle(event.currentTarget.value)}
            error={errors.title}
            data-autofocus
          />

          <Textarea
            label="Descrição"
            placeholder="Detalhes, links ou observações da tarefa..."
            autosize
            minRows={3}
            maxRows={6}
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
            placeholder="Selecione uma data"
            valueFormat="DD/MM/YYYY"
            clearable
            value={dueDate}
            onChange={setDueDate}
          />

          <TagsInput
            label="Tags (opcional)"
            placeholder="Digite e pressione Enter (máx. 5)"
            maxTags={5}
            value={tags}
            onChange={setTags}
            error={errors.tags}
          />

          <Group justify="flex-end" mt="xs">
            <Button
              variant="default"
              onClick={handleClose}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              leftSection={<IconPlus size={16} />}
              loading={submitting}
            >
              Criar Tarefa
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
