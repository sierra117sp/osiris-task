const taskFormSchema = insertTaskSchema.extend({
  dueDate: z.date().optional(),
  tags: z.array(z.string()).default([]),
});

export default function TaskModal({ projectId, editingTask }: TaskModalProps) {
  const form = useForm<TaskFormData>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: async (taskData: any) => {
      await apiRequest("POST", `/api/projects/${projectId}/tasks`, taskData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "tasks"] });
      onClose();
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(createTaskMutation.mutate)}>
        {/* Campos del formulario */}
      </form>
    </Form>
  );
}