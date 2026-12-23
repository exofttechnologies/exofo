import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { Task } from '../../types';
import { taskService } from '../../services/taskService';
import { employeeService } from '../../services/employeeService';
import { projectService } from '../../services/projectService';
import { TaskForm, TaskFormData } from '../../components/tasks/TaskForm';
import { NotificationsModal } from '../../components/NotificationsModal';
import { ProfileDrawer } from '../../components/ProfileDrawer';
import { TaskHeader } from '../../components/tasks/TaskHeader';
import { AppPopupModal } from '../../components/AppPopupModal';

export const CreateTaskPage: React.FC = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdTask, setCreatedTask] = useState<Task | null>(null);

  const [employees, setEmployees] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    employeeService.getEmployees().then(setEmployees).catch(() => {});
    projectService.getAllProjects().then(setProjects).catch(() => {});
  }, []);

  const handleCreateTask = async (formData: TaskFormData) => {
    try {
      setIsSubmitting(true);
      setSubmitError(null);
      const created = await taskService.createTask(formData);
      setCreatedTask(created);
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to create task. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full pb-32 max-w-4xl mx-auto">
      {/* Header */}
      <TaskHeader
        title="Create New Task"
        subtitle="Add a task and assign it to one or more employees."
        showBack={true}
        backUrl="/tasks"
        showSearch={false}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
      />

      {/* Inline Error Banner */}
      {submitError && (
        <div className="mb-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Form Container */}
      <TaskForm
        employees={employees}
        projects={projects}
        onSubmit={handleCreateTask}
        isSubmitting={isSubmitting}
        submitButtonText="Create Task"
        cancelUrl="/tasks"
      />

      {/* Success Popup Modal */}
      <AppPopupModal
        isOpen={Boolean(createdTask)}
        onClose={() => {
          setCreatedTask(null);
          navigate('/tasks');
        }}
        variant="success"
        illustration="check"
        title="Task Created"
        description={
          createdTask ? (
            <>
              Task <span className="font-semibold text-slate-800">{createdTask.taskName}</span> ({createdTask.taskId}) has been saved to the database.
            </>
          ) : null
        }
        primaryLabel="View Task"
        onPrimary={() => {
          const target = createdTask?.taskId;
          setCreatedTask(null);
          navigate(target ? `/tasks/${target}` : '/tasks');
        }}
        secondaryLabel="Back to Tasks"
        onSecondary={() => {
          setCreatedTask(null);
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
