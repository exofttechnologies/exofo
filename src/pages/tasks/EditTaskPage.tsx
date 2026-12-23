import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { Task } from '../../types';
import { taskService } from '../../services/taskService';
import { employeeService } from '../../services/employeeService';
import { projectService } from '../../services/projectService';
import { TaskForm } from '../../components/tasks/TaskForm';
import { TaskHeader } from '../../components/tasks/TaskHeader';
import { NotificationsModal } from '../../components/NotificationsModal';
import { ProfileDrawer } from '../../components/ProfileDrawer';
import { AppPopupModal } from '../../components/AppPopupModal';

export const EditTaskPage: React.FC = () => {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [updatedTask, setUpdatedTask] = useState<Task | null>(null);

  const [employees, setEmployees] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    employeeService.getEmployees().then(setEmployees).catch(() => {});
    projectService.getAllProjects().then(setProjects).catch(() => {});

    async function fetchTask() {
      if (!taskId) return;
      try {
        setLoading(true);
        const data = await taskService.getTaskById(taskId);
        if (!data) {
          setError(`Task "${taskId}" not found.`);
        } else {
          setTask(data);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load task.');
      } finally {
        setLoading(false);
      }
    }
    fetchTask();
  }, [taskId]);

  const handleUpdateTask = async (formData: any) => {
    if (!task) return;
    try {
      setIsSubmitting(true);
      setSubmitError(null);
      const updated = await taskService.updateTask(task.id || task.taskId, formData);
      setTask(updated);
      setUpdatedTask(updated);
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to update task. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full pb-32 max-w-4xl mx-auto">
      {/* Header */}
      <TaskHeader
        title="Edit Task"
        subtitle={`Updating task ${taskId}`}
        showBack={true}
        backUrl={taskId ? `/tasks/${taskId}` : '/tasks'}
        showSearch={false}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
      />

      {submitError && (
        <div className="mb-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}

      {loading ? (
        <div className="glass-surface rounded-[24px] p-8 text-center text-slate-400 font-semibold text-xs sm:text-sm">
          Loading task details from database...
        </div>
      ) : error ? (
        <div className="glass-surface rounded-[24px] p-8 text-center text-rose-500 font-bold text-xs sm:text-sm flex flex-col items-center gap-2">
          <AlertCircle className="w-6 h-6" />
          <span>{error}</span>
          <button
            onClick={() => navigate('/tasks')}
            className="mt-3 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            Back to Tasks
          </button>
        </div>
      ) : task ? (
        <TaskForm
          initialData={task}
          employees={employees}
          projects={projects}
          onSubmit={handleUpdateTask}
          isSubmitting={isSubmitting}
          submitButtonText="Save Changes"
          cancelUrl={`/tasks/${task.taskId}`}
        />
      ) : null}

      {/* Success Popup Modal */}
      <AppPopupModal
        isOpen={Boolean(updatedTask)}
        onClose={() => {
          const target = updatedTask?.taskId || taskId;
          setUpdatedTask(null);
          navigate(target ? `/tasks/${target}` : '/tasks');
        }}
        variant="success"
        illustration="check"
        title="Task Updated"
        description={
          updatedTask ? (
            <>
              Changes to <span className="font-semibold text-slate-800">{updatedTask.taskName}</span> ({updatedTask.taskId}) have been saved to the database.
            </>
          ) : null
        }
        primaryLabel="View Task"
        onPrimary={() => {
          const target = updatedTask?.taskId || taskId;
          setUpdatedTask(null);
          navigate(target ? `/tasks/${target}` : '/tasks');
        }}
        secondaryLabel="Back to Tasks"
        onSecondary={() => {
          setUpdatedTask(null);
          navigate('/tasks');
        }}
      />

      {/* Modals */}
      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />
      <ProfileDrawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />
    </div>
  );
};
