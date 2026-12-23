import React from 'react';
import { AppPopupModal } from '../AppPopupModal';

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  taskTitle: string;
  taskId: string;
  isDeleting?: boolean;
  error?: string | null;
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  taskTitle,
  taskId,
  isDeleting = false,
  error,
}) => {
  return (
    <AppPopupModal
      isOpen={isOpen}
      onClose={onClose}
      variant="danger"
      illustration="trash"
      title="Delete Task?"
      ariaLabelledBy="delete-dialog-title"
      description={
        <>
          Are you sure you want to delete{' '}
          <span className="font-semibold text-slate-800">
            {taskId} - {taskTitle}
          </span>
          ? This will permanently remove this task and its recorded activity history.
        </>
      }
      primaryLabel={isDeleting ? 'Deleting...' : 'Delete Task'}
      onPrimary={onConfirm}
      primaryLoading={isDeleting}
      secondaryLabel="Cancel"
      onSecondary={onClose}
      error={error}
    />
  );
};
