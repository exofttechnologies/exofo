import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Workflow,
  Plus,
  ArrowRight,
  ListChecks,
  Edit3,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectService } from '../../services/projectService';
import { Project, ProjectPhase } from '../../types';
import { AppPopupModal } from '../../components/AppPopupModal';

export const ProjectPhasesSectionPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Edit phase modal state
  const [editingPhase, setEditingPhase] = useState<ProjectPhase | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState<ProjectPhase['status']>('Not Started');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete phase modal state
  const [phaseToDelete, setPhaseToDelete] = useState<ProjectPhase | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    async function load() {
      if (!projectId) return;
      setLoading(true);
      setPageError(null);
      try {
        const data = await projectService.getProjectById(projectId);
        if (data) setProject(data);
      } catch (err: any) {
        setPageError(err.message || 'Failed to load project phases.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [projectId]);

  const openEditModal = (phase: ProjectPhase) => {
    setEditingPhase(phase);
    setEditName(phase.name);
    setEditDesc(phase.description || '');
    setEditStatus(phase.status);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !editingPhase) return;
    if (!editName.trim()) {
      setEditError('Phase title is required.');
      return;
    }

    try {
      setIsSavingEdit(true);
      setEditError(null);
      const updatedPhases = (project.phases || []).map((p) =>
        p.id === editingPhase.id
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
      const updatedProject = await projectService.updateProject(project.id, {
        phases: updatedPhases,
      });
      setProject(updatedProject);
      setEditingPhase(null);
      showToast(`Phase "${editName.trim()}" updated.`);
    } catch (err: any) {
      setEditError(err.message || 'Failed to update phase.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!project || !phaseToDelete) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      const remaining = (project.phases || [])
        .filter((p) => p.id !== phaseToDelete.id)
        .map((p, idx) => ({ ...p, order: idx + 1 }));
      const updatedProject = await projectService.updateProject(project.id, {
        phases: remaining,
      });
      setProject(updatedProject);
      showToast(`Phase "${phaseToDelete.name}" deleted.`);
      setPhaseToDelete(null);
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete phase.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500 font-semibold">Loading project phases...</div>;
  if (!project) return null;

  const phases = project.phases || [];

  return (
    <div className="w-full pb-28">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-[calc(env(safe-area-inset-top,0px)+1rem)] inset-x-4 sm:left-auto sm:right-6 sm:max-w-md z-50 animate-fade-in">
          <div className="flex items-center gap-2.5 px-4 sm:px-5 py-3 rounded-2xl bg-slate-900 text-white shadow-xl font-bold text-xs sm:text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="break-words min-w-0">{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          onClick={() => navigate(`/projects/${project.id}`)}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-600 hover:text-black px-3.5 py-1.5 rounded-full bg-white/80 border border-slate-200/80 shadow-2xs transition-all hover:scale-105 active:scale-95"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          <span>Back to Project Sections</span>
        </button>

        <button
          onClick={() => navigate(`/projects/${project.id}/phases/create`)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New Phase</span>
        </button>
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center flex-shrink-0">
            <Workflow className="w-4 h-4" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Project Phases &amp; Progress
          </h1>
        </div>
        <p className="text-xs sm:text-sm font-medium text-slate-500">
          Monitor milestone execution and phase progression for {project.name}.
        </p>
      </div>

      {pageError && (
        <div className="mb-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <span>{pageError}</span>
        </div>
      )}

      {/* Phases List */}
      <div className="space-y-4">
        {phases.length === 0 ? (
          <div className="glass-surface rounded-[26px] p-10 text-center">
            <Workflow className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">No Phases Defined</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">Click &quot;New Phase&quot; to structure project stages.</p>
          </div>
        ) : (
          phases.map((phase, index) => (
            <div
              key={phase.id}
              onClick={() => navigate(`/projects/${project.id}/phases/${phase.id}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/projects/${project.id}/phases/${phase.id}`);
                }
              }}
              className="group glass-surface stat-card-hover rounded-[26px] p-5 sm:p-6 cursor-pointer select-none border border-white/80 hover:border-slate-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-2xl bg-slate-100 text-black font-black text-sm flex items-center justify-center border border-slate-200 flex-shrink-0">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold text-slate-900 truncate">
                      {phase.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                      {phase.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap ${
                      phase.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : phase.status === 'In Progress'
                        ? 'bg-slate-100 text-black'
                        : phase.status === 'Under Review'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {phase.status}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditModal(phase);
                    }}
                    title="Edit Phase"
                    aria-label={`Edit ${phase.name}`}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-black flex items-center justify-center transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteError(null);
                      setPhaseToDelete(phase);
                    }}
                    title="Delete Phase"
                    aria-label={`Delete ${phase.name}`}
                    className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 group-hover:bg-slate-900 group-hover:text-white transition-all shadow-2xs">
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="pt-2">
                <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                  <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                    <ListChecks className="w-3.5 h-3.5" />
                    {(phase.steps || []).filter((s) => s.completed).length} of {(phase.steps || []).length} Steps Completed
                  </span>
                  <span className="text-slate-900 font-bold tabular-nums">{phase.completionPercentage ?? 0}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-900 rounded-full transition-all duration-700"
                    style={{ width: `${phase.completionPercentage ?? 0}%` }}
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Edit Phase Modal */}
      {editingPhase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 animate-fade-in"
          onClick={() => !isSavingEdit && setEditingPhase(null)}
        >
          <div
            className="w-full max-w-md rounded-[28px] bg-white shadow-2xl border border-black/[0.06] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-[#FAFAFA]">
              <h3 className="font-extrabold text-slate-900 text-lg">Edit Phase</h3>
              <button
                type="button"
                onClick={() => setEditingPhase(null)}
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
                  onClick={() => setEditingPhase(null)}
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
        isOpen={Boolean(phaseToDelete)}
        onClose={() => !isDeleting && setPhaseToDelete(null)}
        variant="danger"
        illustration="trash"
        title="Delete Phase?"
        description={
          phaseToDelete ? (
            <>
              Permanently delete{' '}
              <span className="font-semibold text-slate-800">{phaseToDelete.name}</span>{' '}
              and all its steps from this project?
            </>
          ) : null
        }
        primaryLabel={isDeleting ? 'Deleting...' : 'Delete Phase'}
        onPrimary={handleConfirmDelete}
        primaryLoading={isDeleting}
        secondaryLabel="Cancel"
        onSecondary={() => setPhaseToDelete(null)}
        error={deleteError}
      />
    </div>
  );
};
