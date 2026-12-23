import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Trash2,
  RotateCcw,
  Search,
  AlertTriangle,
  CheckCircle2,
  Folder,
  Monitor,
  GraduationCap,
  Smartphone,
  Database,
  Layout,
  Clock,
} from 'lucide-react';
import { Project } from '../../types';
import { projectService } from '../../services/projectService';
import { AppPopupModal } from '../../components/AppPopupModal';

export const ProjectTrashPage: React.FC = () => {
  const navigate = useNavigate();

  const [trashedProjects, setTrashedProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Action states
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [projectToClear, setProjectToClear] = useState<Project | null>(null);
  const [isClearAllOpen, setIsClearAllOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadTrash = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await projectService.getTrashedProjects();
      setTrashedProjects(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load deleted projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrash();
  }, []);

  const handleRetrieve = async (project: Project) => {
    const id = project.id || project.projectCode;
    try {
      setRestoringId(id);
      setActionError(null);
      await projectService.restoreProject(id);
      setTrashedProjects((prev) =>
        prev.filter((p) => p.id !== project.id && p.projectCode !== project.projectCode)
      );
      showToast(`"${project.name}" retrieved back to Projects.`);
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve project.');
    } finally {
      setRestoringId(null);
    }
  };

  const handleConfirmClearOne = async () => {
    if (!projectToClear) return;
    try {
      setIsClearing(true);
      setActionError(null);
      await projectService.permanentlyDeleteProject(projectToClear.id || projectToClear.projectCode);
      setTrashedProjects((prev) =>
        prev.filter(
          (p) => p.id !== projectToClear.id && p.projectCode !== projectToClear.projectCode
        )
      );
      showToast(`"${projectToClear.name}" permanently cleared.`);
      setProjectToClear(null);
    } catch (err: any) {
      setActionError(err.message || 'Failed to clear project.');
    } finally {
      setIsClearing(false);
    }
  };

  const handleConfirmClearAll = async () => {
    try {
      setIsClearing(true);
      setActionError(null);
      const count = await projectService.clearProjectTrash();
      setTrashedProjects([]);
      setIsClearAllOpen(false);
      showToast(`Cleared ${count} project${count === 1 ? '' : 's'} from Trash.`);
    } catch (err: any) {
      setActionError(err.message || 'Failed to clear trash.');
    } finally {
      setIsClearing(false);
    }
  };

  const filtered = trashedProjects.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.projectCode.toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q)
    );
  });

  const renderIcon = (name?: string) => {
    switch (name) {
      case 'Monitor':
        return <Monitor className="w-5 h-5 text-white stroke-[2]" />;
      case 'GraduationCap':
        return <GraduationCap className="w-5 h-5 text-white stroke-[2]" />;
      case 'Smartphone':
        return <Smartphone className="w-5 h-5 text-white stroke-[2]" />;
      case 'Database':
        return <Database className="w-5 h-5 text-white stroke-[2]" />;
      case 'Layout':
      default:
        return <Layout className="w-5 h-5 text-white stroke-[2]" />;
    }
  };

  const formatDeletedDate = (date?: string | null) => {
    if (!date) return 'Recently deleted';
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return 'Recently deleted';
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="w-full max-w-full overflow-x-clip pb-32 space-y-5 sm:space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-[calc(env(safe-area-inset-top,0px)+1rem)] inset-x-4 sm:left-auto sm:right-6 sm:max-w-md z-50 animate-fade-in">
          <div className="flex items-center gap-2.5 px-4 sm:px-5 py-3 rounded-2xl bg-slate-900 text-white shadow-xl font-bold text-xs sm:text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="break-words min-w-0">{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Top Navigation */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => navigate('/profile')}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-700 hover:text-black px-3.5 py-1.5 rounded-full bg-white/80 border border-slate-200/80 shadow-2xs transition-all hover:scale-105 active:scale-95 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5] flex-shrink-0" />
          <span>Profile</span>
        </button>

        <span className="text-slate-300">•</span>

        <button
          onClick={() => navigate('/projects')}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 hover:text-black px-3 py-1.5 rounded-full bg-white/60 hover:bg-white border border-slate-200/80 shadow-2xs transition-all active:scale-95 whitespace-nowrap"
        >
          <span>Projects</span>
        </button>
      </div>

      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-extrabold text-xs border border-rose-100 whitespace-nowrap">
              Deleted Projects
            </span>
            <span className="text-xs text-slate-400 font-semibold whitespace-nowrap">
              • {trashedProjects.length} in Trash
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight break-words">
            Project Trash
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
            Retrieve deleted projects back to active lists or permanently clear them from the database.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setActionError(null);
            setIsClearAllOpen(true);
          }}
          disabled={trashedProjects.length === 0 || isClearing}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm active:scale-95 transition-all whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
        >
          <Trash2 className="w-4 h-4 stroke-[2.2] flex-shrink-0" />
          <span>Clear All Trash</span>
        </button>
      </header>

      {/* Error Alert */}
      {error && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-start gap-3 text-xs sm:text-sm text-rose-700 font-semibold">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      )}

      {/* Search Bar */}
      {trashedProjects.length > 0 && (
        <div className="glass-surface rounded-[24px] p-3.5 sm:p-4 border border-white/80 shadow-glass">
          <div className="relative min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search deleted projects by name or code..."
              className="w-full min-w-0 max-w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-200/90 text-base sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>
        </div>
      )}

      {/* Trash Listing */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="glass-surface rounded-[24px] p-5 h-52" />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
          {filtered.map((project) => {
            const isRestoring = restoringId === (project.id || project.projectCode);
            return (
              <div
                key={project.id || project.projectCode}
                className="glass-surface rounded-[24px] p-4 sm:p-5 border border-white/80 shadow-2xs flex flex-col justify-between min-w-0 overflow-hidden"
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-2.5 mb-3 min-w-0">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-2xl bg-slate-800 flex items-center justify-center flex-shrink-0">
                        {renderIcon(project.iconName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[10.5px] font-bold text-slate-400 tracking-wider uppercase block">
                          {project.projectCode}
                        </span>
                        <h3 className="text-[15px] font-extrabold text-slate-900 truncate">
                          {project.name}
                        </h3>
                      </div>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold flex-shrink-0 whitespace-nowrap">
                      In Trash
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2 mb-3 leading-relaxed">
                    {project.description || 'No description provided.'}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500 mb-4">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 whitespace-nowrap">
                      {project.status}
                    </span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <Clock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span>Deleted {formatDeletedDate(project.deletedAt)}</span>
                    </span>
                  </div>
                </div>

                {/* Actions: Retrieve & Clear */}
                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRetrieve(project)}
                    disabled={isRestoring || isClearing}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-black border border-blue-200 text-xs font-bold transition-all active:scale-95 disabled:opacity-50 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{isRestoring ? 'Retrieving...' : 'Retrieve'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActionError(null);
                      setProjectToClear(project);
                    }}
                    disabled={isRestoring || isClearing}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold transition-all active:scale-95 disabled:opacity-50 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass-surface rounded-[28px] p-8 sm:p-12 text-center max-w-md mx-auto my-6 border border-white/80">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
            <Trash2 className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">
            {search.trim() ? 'No Matching Deleted Projects' : 'Trash is Empty'}
          </h3>
          <p className="text-xs text-slate-500 mb-5 leading-relaxed">
            {search.trim()
              ? 'Try clearing your search filter.'
              : 'Deleted projects will appear here so you can retrieve or permanently clear them.'}
          </p>
          <button
            onClick={() => navigate('/projects')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 whitespace-nowrap"
          >
            <Folder className="w-3.5 h-3.5" />
            <span>View Active Projects</span>
          </button>
        </div>
      )}

      {/* Confirm Permanent Clear Single Project */}
      <AppPopupModal
        isOpen={Boolean(projectToClear)}
        onClose={() => !isClearing && setProjectToClear(null)}
        variant="danger"
        illustration="trash"
        title="Clear Permanently?"
        description={
          projectToClear ? (
            <>
              This will permanently remove{' '}
              <span className="font-semibold text-slate-800">{projectToClear.name}</span>{' '}
              ({projectToClear.projectCode}) from the database. You will not be able to retrieve it again.
            </>
          ) : null
        }
        primaryLabel={isClearing ? 'Clearing...' : 'Clear Permanently'}
        onPrimary={handleConfirmClearOne}
        primaryLoading={isClearing}
        secondaryLabel="Cancel"
        onSecondary={() => setProjectToClear(null)}
        error={actionError}
      />

      {/* Confirm Clear All Trash */}
      <AppPopupModal
        isOpen={isClearAllOpen}
        onClose={() => !isClearing && setIsClearAllOpen(false)}
        variant="danger"
        illustration="trash"
        title="Clear All Trash?"
        description={
          <>
            This will permanently delete all{' '}
            <span className="font-semibold text-slate-800">{trashedProjects.length}</span>{' '}
            deleted project{trashedProjects.length === 1 ? '' : 's'} from the database. This action cannot be undone.
          </>
        }
        primaryLabel={isClearing ? 'Clearing...' : 'Clear All Trash'}
        onPrimary={handleConfirmClearAll}
        primaryLoading={isClearing}
        secondaryLabel="Cancel"
        onSecondary={() => setIsClearAllOpen(false)}
        error={actionError}
      />
    </div>
  );
};
