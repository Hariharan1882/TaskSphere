import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Modal } from '../ui/Modal';
import { taskApi, getErrorMessage } from '../../services/api';
import type { TaskDto, TaskPriority, TaskStatus, WorkspaceMemberDto } from '../../types';
import toast from 'react-hot-toast';

interface Props {
  open: boolean;
  onClose: () => void;
  projectId: number;
  members: WorkspaceMemberDto[];
  defaultStatus?: TaskStatus;
  onCreated: (task: TaskDto) => void;
}

interface FormValues {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  estimatedHours: string;
  labels: string;
  assigneeId: string;
}

export const CreateTaskModal: React.FC<Props> = ({
  open,
  onClose,
  projectId,
  members,
  defaultStatus = 'TODO',
  onCreated,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      title: '',
      description: '',
      status: defaultStatus,
      priority: 'MEDIUM',
      dueDate: '',
      estimatedHours: '',
      labels: '',
      assigneeId: '',
    },
  });

  const onSubmit = async (data: FormValues) => {
    setSubmitting(true);
    try {
      const task = await taskApi.create(projectId, {
        title: data.title,
        description: data.description || undefined,
        status: data.status,
        priority: data.priority,
        dueDate: data.dueDate || undefined,
        estimatedHours: data.estimatedHours ? Number(data.estimatedHours) : undefined,
        labels: data.labels || undefined,
        assigneeId: data.assigneeId ? Number(data.assigneeId) : undefined,
      });
      toast.success(`Created ${task.taskKey}`);
      onCreated(task);
      reset();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create Task" subtitle="Add a new deliverable to this project board." size="md">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">Title *</label>
          <input
            className="input"
            placeholder="e.g. Implement OAuth token refresh flow"
            {...register('title', { required: 'Title is required', minLength: { value: 2, message: 'At least 2 characters' } })}
          />
          {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>}
        </div>

        <div>
          <label className="label">Description</label>
          <textarea
            className="input min-h-[84px]"
            placeholder="Context, acceptance criteria, or links..."
            {...register('description')}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Status</label>
            <select className="input" {...register('status')}>
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="DONE">Done</option>
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <select className="input" {...register('priority')}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Assignee</label>
            <select className="input" {...register('assigneeId')}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Due Date</label>
            <input type="date" className="input" {...register('dueDate')} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Estimated Hours</label>
            <input type="number" step="0.5" min="0" className="input" placeholder="e.g. 4" {...register('estimatedHours')} />
          </div>
          <div>
            <label className="label">Labels (comma-separated)</label>
            <input className="input" placeholder="backend, ui, urgent" {...register('labels')} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
