import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CircleDot,
  Plus,
  User,
  Calendar,
  X,
  Edit3,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectService } from '../../services/projectService';
import { Project, ProjectPhase, PhaseStep } from '../../types';
import { AppPopupModal } from '../../components/AppPopupModal';

export const ProjectPhaseDetailsSectionPage: React.FC = () => {
  const { projectId, phaseId } = useParams<{ projectId: string; phaseId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [phase, setPhase] = useState<ProjectPhase | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  // New Step Modal
  const [isAddStepOpen, setIsAddStepOpen] = useState(false);
  const [stepTitle, setStepTitle] = useState('');
  const [stepAssignedTo, setStepAssignedTo] = useState('');
  const [stepDueDate, setStepDueDate] = useState('');
  const [stepNotes, setStepNotes] = useState('');

  // Edit Phase Modal
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState<ProjectPhase['status']>('Not Started');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete Phase Modal
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!projectId || !phaseId) return;
      setLoading(true);
      setPageError(null);
      try {
        const data = await projectService.getProjectById(projectId);
        if (data) {
          setProject(data);
          const p = (data.phases || []).find((item) => item.id === phaseId);
          if (p) setPhase(p);
        }
      } catch (err: any) {
        setPageError(err.message || 'Failed to load phase details.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [projectId, phaseId]);

  const toggleStep = async (stepId: string) => {
    if (!project || !phase) return;
    try {
      setPageError(null);
      const updatedSteps = (phase.steps || []).map((s) => {
        if (s.id === stepId) {
          const nextCompleted = !s.completed;
          return {
            ...s,
            completed: nextCompleted,
            status: nextCompleted ? ('Completed' as const) : ('In Progress' as const),
          };
        }
        return s;
      });

      const completedCount = updatedSteps.filter((s) => s.completed).length;
      const completionPercentage =
        updatedSteps.length > 0 ? Math.round((completedCount / updatedSteps.length) * 100) : 0;
      const phaseStatus: ProjectPhase['status'] =
        completionPercentage === 100 ? 'Completed' : completedCount > 0 ? 'In Progress' : 'Not Started';

      const updatedPhases = (project.phases || []).map((p) =>
        p.id === phase.id ? { ...p, steps: updatedSteps, completionPercentage, status: phaseStatus } : p
      );

      const saved = await projectService.updateProject(project.id, { phases: updatedPhases });
      setProject(saved);
      const refreshed = (saved.phases || []).find((p) => p.id === phase.id);
      if (refreshed) setPhase(refreshed);
    } catch (err: any) {
      setPageError(err.message || 'Failed to update step.');
    }
  };

  const handleAddStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !phase || !stepTitle.trim()) return;
    try {
      setPageError(null);
      const newStep: PhaseStep = {
        id: `step-${Date.now()}`,
        title: stepTitle.trim(),
        assignedTo: stepAssignedTo || undefined,
        dueDate: stepDueDate || undefined,
        notes: stepNotes.trim() || undefined,
        completed: false,
        status: 'Pending',
      };

      const updatedSteps = [...(phase.steps || []), newStep];
      const completedCount = updatedSteps.filter((s) => s.completed).length;
      const completionPercentage = Math.round((completedCount / updatedSteps.length) * 100);

      const updatedPhases = (project.phases || []).map((p) =>
        p.id === phase.id ? { ...p, steps: updatedSteps, completionPercentage } : p
      );

      const saved = await projectService.updateProject(project.id, { phases: updatedPhases });
      setProject(saved);
      const refreshed = (saved.phases || []).find((p) => p.id === phase.id);
      if (refreshed) setPhase(refreshed);

      setStepTitle('');
      setStepAssignedTo('');
      setStepDueDate('');
      setStepNotes('');
      setIsAddStepOpen(false);
    } catch (err: any) {
      setPageError(err.message || 'Failed to add step.');
    }
  };

  const openEditModal = () => {
    if (!phase) return;
    setEditName(phase.name);
    setEditDesc(phase.description || '');
    setEditStatus(phase.status);
    setEditError(null);
    setIsEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !phase) return;
    if (!editName.trim()) {
      setEditError('Phase title is required.');
      return;
    }

    try {
      setIsSavingEdit(true);
      setEditError(null);
      const updatedPhases = (project.phases || []).map((p) =>
        p.id === phase.id
          ? {
              ...p,
              name: editName.trim(),
              description: editDesc.trim(),
              status: editStatus,
              completionPercentage:
                editStatus === 'Completed'
                  ? 100
                  : editStatus === 'Not Started'
                  ? 0
                  : p.completionPercentage,
            }
          : p
      );
      const saved = await projectService.updateProject(project.id, { phases: updatedPhases });
      setProject(saved);
      const refreshed = (saved.phases || []).find((p) => p.id === phase.id);
      if (refreshed) setPhase(refreshed);
      setIsEditOpen(false);
    } catch (err: any) {
      setEditError(err.message || 'Failed to update phase.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!project || !phase) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      const remaining = (project.phases || [])
        .filter((p) => p.id !== phase.id)
        .map((p, idx) => ({ ...p, order: idx + 1 }));
      await projectService.updateProject(project.id, { phases: remaining });
      setIsDeleteOpen(false);
      navigate(`/projects/${project.id}/phases`, { replace: true });
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete phase.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500 font-semibold">Loading phase steps...</div>;
  if (!project || !phase) return null;

  return (
    <div className="w-full pb-28">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          onClick={() => navigate(`/projects/${project.id}/phases`)}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-600 hover:text-black px-3.5 py-1.5 rounded-full bg-white/80 border border-slate-200/80 shadow-2xs transition-all hover:scale-105 active:scale-95"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          <span>Back to Project Phases</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openEditModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white border border-slate-200 hover:border-slate-400 text-slate-800 text-xs font-bold shadow-2xs transition-all active:scale-95"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setIsDeleteOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold transition-all active:scale-95"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>

          <button
            onClick={() => setIsAddStepOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Step</span>
          </button>
        </div>
      </div>

      {pageError && (
        <div className="mb-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <span>{pageError}</span>
        </div>
      )}

      {/* Phase Banner */}
      <div className="glass-surface rounded-[26px] p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <span className="text-xs font-bold text-black bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
              {project.name}
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-2 break-words">
              {phase.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">{phase.description}</p>
          </div>

          <span
            className={`text-xs font-bold px-3.5 py-1.5 rounded-full self-start sm:self-center whitespace-nowrap ${
              phase.status === 'Completed'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-black'
            }`}
          >
            {phase.status} ({phase.completionPercentage ?? 0}%)
          </span>
        </div>

        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-slate-900 rounded-full transition-all duration-700"
            style={{ width: `${phase.completionPercentage ?? 0}%` }}
          />
        </div>
      </div>

      {/* Steps List */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 px-1 mb-2">
          Milestone Steps &amp; Deliverables ({(phase.steps || []).length})
        </h3>

        {(phase.steps || []).length === 0 ? (
          <div className="glass-surface rounded-[24px] p-8 text-center text-slate-400 text-xs">
            No steps recorded yet. Click &quot;Add Step&quot; above.
          </div>
        ) : (
          (phase.steps || []).map((step) => (
            <div
              key={step.id}
              onClick={() => toggleStep(step.id)}
              role="button"
              tabIndex={0}
              className={`glass-surface stat-card-hover rounded-[22px] p-4 sm:p-5 cursor-pointer select-none flex items-start gap-3.5 border transition-all ${
                step.completed ? 'opacity-70 bg-white/60' : 'bg-white border-white/80'
              }`}
            >
              <div className="mt-0.5">
                {step.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                ) : (
                  <CircleDot className="w-5 h-5 text-slate-300 hover:text-black flex-shrink-0" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4
                    className={`text-sm font-bold leading-tight ${
                      step.completed ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {step.title}
                  </h4>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                      step.completed ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-black'
                    }`}
                  >
                    {step.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-2">
                  {step.assignedTo && (
                    <span className="flex items-center gap-1 font-semibold text-slate-600">
                      <User className="w-3.5 h-3.5 text-black" />
                      {step.assignedTo}
                    </span>
                  )}
                  {step.dueDate && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Due {step.dueDate}
                    </span>
                  )}
                </div>

                {step.notes && (
                  <p className="text-[11px] text-slate-500 mt-2 bg-slate-50 p-2 rounded-xl border border-slate-100">
                    {step.notes}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Step Modal */}
      {isAddStepOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 animate-fadeIn"
          onClick={() => setIsAddStepOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-[28px] shadow-2xl border border-black/[0.06] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-[#FAFAFA]">
              <h3 className="font-extrabold text-slate-900 text-lg">Add Phase Step</h3>
              <button
                onClick={() => setIsAddStepOpen(false)}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-black"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddStep} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Step Title</label>
                <input
                  type="text"
                  placeholder="e.g. Implement webhook retry logic"
                  value={stepTitle}
                  onChange={(e) => setStepTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-medium text-slate-800 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assign to Employee</label>
                <select
                  value={stepAssignedTo}
                  onChange={(e) => setStepAssignedTo(e.target.value)}
                  className="w-full h-11 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs font-semibold text-slate-800 focus:outline-none"
                >
                  <option value="">-- Select Team Member --</option>
                  {(project.assignedEmployees || []).map((emp) => (
                    <option key={emp.id} value={emp.name}>
                      {emp.name} ({emp.projectRole})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target Due Date</label>
                <input
                  type="text"
                  placeholder="e.g. Dec 10, 2026"
                  value={stepDueDate}
                  onChange={(e) => setStepDueDate(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs font-medium text-slate-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes / Instructions</label>
                <textarea
                  rows={2}
                  placeholder="Additional context or requirements..."
                  value={stepNotes}
                  onChange={(e) => setStepNotes(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs font-medium text-slate-800 focus:outline-none"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddStepOpen(false)}
                  className="flex-1 py-3 rounded-full bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-full bg-[#09090B] hover:bg-[#1E1E22] text-white text-xs font-bold shadow-sm"
                >
                  Add Step
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Phase Modal */}
      {isEditOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 animate-fade-in"
          onClick={() => !isSavingEdit && setIsEditOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[28px] bg-white shadow-2xl border border-black/[0.06] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-[#FAFAFA]">
              <h3 className="font-extrabold text-slate-900 text-lg">Edit Phase</h3>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                disabled={isSavingEdit}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-black"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              {editError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {editError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Phase Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-medium text-slate-800 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ProjectPhase['status'])}
                  className="w-full h-11 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-slate-900"
                >
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Description</label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-medium text-slate-800 focus:outline-none focus:border-slate-900 resize-y"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  disabled={isSavingEdit}
                  className="flex-1 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="flex-1 py-3 rounded-full bg-[#09090B] hover:bg-[#1E1E22] text-white text-xs font-bold disabled:opacity-50"
                >
                  {isSavingEdit ? 'Saving...' : 'Save Phase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Phase Confirmation Popup */}
      <AppPopupModal
        isOpen={isDeleteOpen}
        onClose={() => !isDeleting && setIsDeleteOpen(false)}
        variant="danger"
        illustration="trash"
        title="Delete Phase?"
        description={
          <>
            Permanently delete{' '}
            <span className="font-semibold text-slate-800">{phase.name}</span>{' '}
            and all its steps from this project?
          </>
        }
        primaryLabel={isDeleting ? 'Deleting...' : 'Delete Phase'}
        onPrimary={handleConfirmDelete}
        primaryLoading={isDeleting}
        secondaryLabel="Cancel"
        onSecondary={() => setIsDeleteOpen(false)}
        error={deleteError}
      />
    </div>
  );
};
