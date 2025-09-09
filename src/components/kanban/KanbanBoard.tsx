import { useQuery } from '@tanstack/react-query';
import { Task, TaskStatus } from '../types'; 
import { KanbanColumn } from './KanbanColumn';

export default function KanbanBoard({ projectId }: { projectId: number }) {
  const { data: statuses } = useQuery<TaskStatus[]>({
    queryKey: ["/api/projects", projectId, "statuses"],
  });

  const { data: tasks } = useQuery<Task[]>({
    queryKey: ["/api/projects", projectId, "tasks"],
  });

  return (
    <div className="flex space-x-6 h-full p-6">
      {statuses?.map((status) => {
        const statusTasks = tasks?.filter(task => task.statusId === status.id);
        return (
          <KanbanColumn
            key={status.id}
            status={status}
            tasks={statusTasks || []}
            projectId={projectId}
          />
        );
      })}
    </div>
  );
}