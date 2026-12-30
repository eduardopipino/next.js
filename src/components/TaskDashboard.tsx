"use client";

import {
  ActionIcon,
  Box,
  Badge,
  Button,
  Collapse,
  Container,
  Divider,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
  Tooltip,
  UnstyledButton,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@mantine/core";
import { useDisclosure, useHotkeys } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconChecklist,
  IconChevronDown,
  IconChevronRight,
  IconMoon,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconSun,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { updateTaskAction } from "@/actions/tasks";
import { CreateTaskModal } from "@/components/CreateTaskModal";
import { TaskDetailDrawer } from "@/components/TaskDetailDrawer";
import { TaskItem } from "@/components/TaskItem";
import { PRIORITY_CONFIG, type TaskDTO } from "@/types/task";

interface TaskDashboardProps {
  initialTasks: TaskDTO[];
}

type SortOption = "createdAt" | "dueDate" | "priority";

const FOCUS_REFRESH_COOLDOWN_MS = 10_000;

export function TaskDashboard({ initialTasks }: TaskDashboardProps) {
  const router = useRouter();
  const lastRefreshRef = useRef<number>(Date.now());
  const [tasks, setTasks] = useState<TaskDTO[]>(initialTasks);
  const [selectedTask, setSelectedTask] = useState<TaskDTO | null>(null);

  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;

      const now = Date.now();
      if (now - lastRefreshRef.current < FOCUS_REFRESH_COOLDOWN_MS) return;

      lastRefreshRef.current = now;
      router.refresh();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [router]);

  const handleManualRefresh = () => {
    lastRefreshRef.current = Date.now();
    router.refresh();
  };
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("createdAt");

  const [
    createModalOpened,
    { open: openCreateModal, close: closeCreateModal },
  ] = useDisclosure(false);
  const [completedOpened, { toggle: toggleCompleted }] = useDisclosure(false);

  const { setColorScheme } = useMantineColorScheme();
  const computedColorScheme = useComputedColorScheme("light", {
    getInitialValueInEffect: true,
  });

  // SUGESTÃO IMPLEMENTADA: Atalho Ctrl+K (ou Cmd+K) para abrir o modal de nova tarefa
  useHotkeys([["mod+K", () => openCreateModal()]]);

  const handleToggleTask = async (task: TaskDTO) => {
    const nextCompleted = !task.completed;

    // Atualização otimista para resposta instantânea na interface
    setTasks((prev) =>
      prev.map((item) =>
        item._id === task._id ? { ...item, completed: nextCompleted } : item,
      ),
    );

    try {
      const result = await updateTaskAction(task._id, {
        completed: nextCompleted,
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      setTasks((prev) =>
        prev.map((item) => (item._id === result.data._id ? result.data : item)),
      );
    } catch {
      // Reverte em caso de erro
      setTasks((prev) =>
        prev.map((item) =>
          item._id === task._id ? { ...item, completed: task.completed } : item,
        ),
      );
      notifications.show({
        title: "Erro",
        message: "Não foi possível alterar o status da tarefa.",
        color: "red",
      });
    }
  };

  const filteredAndSorted = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks
      .filter((task) => {
        const matchesSearch =
          !query ||
          task.title.toLowerCase().includes(query) ||
          task.description.toLowerCase().includes(query) ||
          task.tags.some((tag) => tag.toLowerCase().includes(query));

        const matchesPriority =
          priorityFilter === "all" || task.priority === priorityFilter;
        return matchesSearch && matchesPriority;
      })
      .sort((a, b) => {
        if (sortBy === "priority") {
          return (
            PRIORITY_CONFIG[b.priority].weight -
            PRIORITY_CONFIG[a.priority].weight
          );
        }
        if (sortBy === "dueDate") {
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        }
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      });
  }, [tasks, search, priorityFilter, sortBy]);

  const pendingTasks = useMemo(
    () => filteredAndSorted.filter((task) => !task.completed),
    [filteredAndSorted],
  );

  const completedTasks = useMemo(
    () => filteredAndSorted.filter((task) => task.completed),
    [filteredAndSorted],
  );

  const stats = useMemo(() => {
    const totalPending = tasks.filter((t) => !t.completed).length;
    const totalCompleted = tasks.filter((t) => t.completed).length;
    const highPriority = tasks.filter(
      (t) => !t.completed && t.priority === "high",
    ).length;
    const overdue = tasks.filter(
      (t) =>
        !t.completed && t.dueDate && dayjs(t.dueDate).isBefore(dayjs(), "day"),
    ).length;

    return { totalPending, totalCompleted, highPriority, overdue };
  }, [tasks]);

  return (
    <Container size="md" py="xl">
      <Stack gap="lg">
        {/* Cabeçalho */}
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="xs">
            <IconChecklist size={28} color="var(--mantine-color-indigo-6)" />
            <Stack gap={0}>
              <Title order={2}>TaskFlow</Title>
              <Text size="sm" c="dimmed">
                Organize suas tarefas com foco e simplicidade
              </Text>
            </Stack>
          </Group>

          <Group gap="xs">
            <Tooltip label="Alternar tema claro/escuro">
              <ActionIcon
                variant="default"
                size="lg"
                aria-label="Alternar tema"
                onClick={() =>
                  setColorScheme(
                    computedColorScheme === "light" ? "dark" : "light",
                  )
                }
              >
                <Box component="span" lightHidden lh={0}>
                  <IconSun size={18} />
                </Box>
                <Box component="span" darkHidden lh={0}>
                  <IconMoon size={18} />
                </Box>
              </ActionIcon>
            </Tooltip>

            <Tooltip label="Atalho: Ctrl + K">
              <Button
                leftSection={<IconPlus size={16} />}
                onClick={openCreateModal}
              >
                Nova Tarefa
              </Button>
            </Tooltip>
          </Group>
        </Group>

        {/* Cards de Resumo (SUGESTÃO IMPLEMENTADA) */}
        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
          <Paper withBorder p="md" radius="md">
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              Pendentes
            </Text>
            <Text size="xl" fw={700}>
              {stats.totalPending}
            </Text>
          </Paper>

          <Paper withBorder p="md" radius="md">
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              Concluídas
            </Text>
            <Text size="xl" fw={700} c="teal">
              {stats.totalCompleted}
            </Text>
          </Paper>

          <Paper withBorder p="md" radius="md">
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              Alta Prioridade
            </Text>
            <Text size="xl" fw={700} c="orange">
              {stats.highPriority}
            </Text>
          </Paper>

          <Paper withBorder p="md" radius="md">
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              Atrasadas
            </Text>
            <Text size="xl" fw={700} c="red">
              {stats.overdue}
            </Text>
          </Paper>
        </SimpleGrid>

        {/* Filtros e Ordenação (SUGESTÃO IMPLEMENTADA) */}
        <Paper withBorder p="sm" radius="md">
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
            <TextInput
              placeholder="Buscar por título, descrição ou tag..."
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
            />

            <Select
              aria-label="Filtrar por prioridade"
              value={priorityFilter}
              onChange={(value) => setPriorityFilter(value ?? "all")}
              data={[
                { label: "Todas as prioridades", value: "all" },
                { label: "Alta", value: "high" },
                { label: "Média", value: "medium" },
                { label: "Baixa", value: "low" },
              ]}
            />

            <Select
              aria-label="Ordenar tarefas"
              value={sortBy}
              onChange={(value) =>
                setSortBy((value as SortOption) ?? "createdAt")
              }
              data={[
                { label: "Mais recentes", value: "createdAt" },
                { label: "Data de vencimento", value: "dueDate" },
                { label: "Maior prioridade", value: "priority" },
              ]}
            />
          </SimpleGrid>
        </Paper>

        {/* Lista de Tarefas Pendentes */}
        <Stack gap="xs">
          <Group justify="space-between">
            <Text fw={600} size="sm" c="dimmed" tt="uppercase">
              Pendentes
            </Text>
            <Badge variant="light" color="indigo">
              {pendingTasks.length}
            </Badge>
          </Group>

          {pendingTasks.length === 0 ? (
            <Paper withBorder p="xl" radius="md" ta="center">
              <Text c="dimmed" size="sm">
                Nenhuma tarefa pendente encontrada.
              </Text>
            </Paper>
          ) : (
            pendingTasks.map((task) => (
              <TaskItem
                key={task._id}
                task={task}
                onToggle={handleToggleTask}
                onSelect={setSelectedTask}
              />
            ))
          )}
        </Stack>

        <Divider />

        {/* Seção Retrátil de Tarefas Concluídas */}
        <Stack gap="xs">
          <UnstyledButton onClick={toggleCompleted}>
            <Group justify="space-between" py={4}>
              <Group gap="xs">
                {completedOpened ? (
                  <IconChevronDown size={18} />
                ) : (
                  <IconChevronRight size={18} />
                )}
                <Text fw={600} size="sm" c="dimmed" tt="uppercase">
                  Concluídas
                </Text>
                <Badge variant="light" color="teal">
                  {completedTasks.length}
                </Badge>
              </Group>
              <Text size="xs" c="dimmed">
                {completedOpened
                  ? "Clique para recolher"
                  : "Clique para expandir"}
              </Text>
            </Group>
          </UnstyledButton>

          <Collapse expanded={completedOpened}>
            <Stack gap="xs" pt="xs">
              {completedTasks.length === 0 ? (
                <Paper withBorder p="md" radius="md" ta="center">
                  <Text c="dimmed" size="sm">
                    Nenhuma tarefa concluída ainda.
                  </Text>
                </Paper>
              ) : (
                completedTasks.map((task) => (
                  <TaskItem
                    key={task._id}
                    task={task}
                    onToggle={handleToggleTask}
                    onSelect={setSelectedTask}
                  />
                ))
              )}
            </Stack>
          </Collapse>
        </Stack>
      </Stack>

      {/* Modal de Criação */}
      <CreateTaskModal
        opened={createModalOpened}
        onClose={closeCreateModal}
        onCreated={(newTask) => setTasks((prev) => [newTask, ...prev])}
      />

      {/* Slide Drawer de Detalhes e Edição */}
      <TaskDetailDrawer
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onUpdated={(updated) => {
          setTasks((prev) =>
            prev.map((item) => (item._id === updated._id ? updated : item)),
          );
          setSelectedTask(updated);
        }}
        onDeleted={(id) => {
          setTasks((prev) => prev.filter((item) => item._id !== id));
          setSelectedTask(null);
        }}
      />
    </Container>
  );
}
