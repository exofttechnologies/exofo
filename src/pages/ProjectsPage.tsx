import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  Folder, 
  Users, 
  ArrowLeft,
  ArrowRight,
  Monitor,
  GraduationCap,
  Smartphone,
  Database,
  Layout,
  Trash2,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { projectService } from '../services/projectService';
import { Project } from '../types';
import { FloatingAddButton } from '../components/tasks/FloatingAddButton';
import { MainProjectCard } from '../components/MainProjectCard';
import { AppPopupModal } from '../components/AppPopupModal';

export const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const fromProfile = Boolean((location.state as { fromProfile?: boolean } | null)?.fromProfile);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || 'All';
  const initialSearch = searchParams.get('search') || '';

  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>(initialStatus);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [loading, setLoading] = useState(true);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleConfirmMoveToTrash = async () => {
    if (!projectToDelete) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      await projectService.moveProjectToTrash(projectToDelete.id || projectToDelete.projectCode);
      setProjectsList((prev) =>
        prev.filter((p) => p.id !== projectToDelete.id && p.projectCode !== projectToDelete.projectCode)
      );
      showToast(`"${projectToDelete.name}" moved to Trash.`);
      setProjectToDelete(null);
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to move project to trash.');
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    projectService.getAllProjects().then((data) => {
      setProjectsList(data);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });

    const handleOpenCreate = () => navigate('/projects/create');
    window.addEventListener('open-create-project-modal', handleOpenCreate);
    return () => {
      window.removeEventListener('open-create-project-modal', handleOpenCreate);
    };
  }, [navigate]);

  useEffect(() => {
    const status = searchParams.get('status');
    if (status) {
      setActiveFilter(status);
    }
  }, [searchParams]);

  const handleFilterChange = (status: string) => {
    setActiveFilter(status);
    if (status === 'All') {
      searchParams.delete('status');
      setSearchParams(searchParams, { state: location.state });
    } else {
      setSearchParams({ status }, { state: location.state });
    }
  };

  const filteredProjects = projectsList.filter((project) => {
    const matchesFilter = activeFilter === 'All' || project.status === activeFilter;
    const matchesSearch = 
      project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (project.category && project.category.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const totalActive = projectsList.filter((p) => p.status !== 'Archived').length;
  const inProgress = projectsList.filter((p) => p.status === 'In Progress').length;
  const completed = projectsList.filter((p) => p.status === 'Completed').length;
  const onHold = projectsList.filter((p) => p.status === 'On Hold').length;

  const renderIcon = (name: string) => {
    switch (name) {
      case 'Monitor':
        return <Monitor className="w-6 h-6 text-white stroke-[2]" />;
      case 'GraduationCap':
        return <GraduationCap className="w-6 h-6 text-white stroke-[2]" />;
      case 'Smartphone':
        return <Smartphone className="w-6 h-6 text-white stroke-[2]" />;
      case 'Database':
        return <Database className="w-6 h-6 text-white stroke-[2]" />;
      case 'Layout':
      default:
        return <Layout className="w-6 h-6 text-white stroke-[2]" />;
    }
  };

  return (
    <div className="w-full pb-28">
      {/* Back to Profile button when opened from Admin Profile */}
      {fromProfile && (
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-700 hover:text-black px-3.5 py-1.5 rounded-full bg-white/80 border border-slate-200/80 shadow-2xs transition-all hover:scale-105 active:scale-95 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5] flex-shrink-0" />
            <span>Profile</span>
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2.5 mb-1.5">
          <div className="w-8 h-8 rounded-xl bg-slate-900/10 text-slate-900 flex items-center justify-center">
            <Folder className="w-4 h-4 stroke-[2.5]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Company Projects
          </h1>
        </div>
        <p className="text-xs sm:text-sm font-medium text-slate-500">
          Click any project card to open its dedicated section management hub.
        </p>
      </div>

      {/* Overview Notched Dashboard Cards (Same as Admin Home) */}
      <div className="mb-6">
        <MainProjectCard
          showHeader={false}
          activeFilter={activeFilter}
          onFilterStatus={(status) =>
            handleFilterChange(activeFilter === status ? 'All' : status)
          }
          onSelectAll={() => handleFilterChange('All')}
        />

        {/* Quick Status Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mt-4 pb-1">
          {[
            { label: 'All', count: totalActive },
            { label: 'In Progress', count: inProgress },
            { label: 'Completed', count: completed },
            { label: 'On Hold', count: onHold },
          ].map((pill) => {
            const isActive = activeFilter === pill.label;
            return (
              <button
                key={pill.label}
                type="button"
                onClick={() => handleFilterChange(pill.label)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap flex-shrink-0 transition-all border ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white/80 text-slate-600 border-slate-200/80 hover:bg-white hover:text-slate-900'
                }`}
              >
                {pill.label} ({pill.count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects by name, code or category..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/90 border border-slate-200/80 text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-all shadow-xs"
          />
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 font-semibold text-sm">
          Loading company projects...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="glass-surface rounded-[28px] p-12 text-center">
          <Folder className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 mb-1">No Projects Found</h3>
          <p className="text-xs text-slate-400 mb-5">
            {searchQuery ? 'Try adjusting your search terms.' : 'No projects match the selected filter.'}
          </p>
          <button
            onClick={() => navigate('/projects/create')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Project</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((project) => (
            <div
              key={project.id}
              onClick={() => navigate(`/projects/${project.id}`)}
              className="glass-surface rounded-[26px] p-5 cursor-pointer hover:shadow-md transition-all border border-slate-200/80 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#0F172A] flex items-center justify-center">
                    {renderIcon(project.iconName || 'Layout')}
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                    project.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' :
                    project.status === 'In Progress' ? 'bg-slate-100 text-slate-900' :
                    'bg-amber-50 text-amber-700'
                  }`}>
                    {project.status}
                  </span>
                </div>

                <div className="mb-2">
                  <span className="text-[11px] font-bold text-slate-500 tracking-wider uppercase">
                    {project.projectCode}
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900 line-clamp-1">
                    {project.name}
                  </h3>
                </div>

                <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                  {project.description}
                </p>
              </div>

              <div>
                <div className="mb-4">
                  <div className="flex items-center justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-400">Progress</span>
                    <span className="text-slate-900">{project.progress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div 
                      className="h-full bg-slate-900 rounded-full transition-all"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteError(null);
                        setProjectToDelete(project);
                      }}
                      title="Move project to Trash"
                      aria-label={`Delete ${project.name}`}
                      className="p-1.5 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors flex-shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-1.5 truncate">
                      <Users className="w-3.5 h-3.5 text-slate-700 flex-shrink-0" />
                      <span className="truncate">{(project.assignedEmployees || []).length} Members</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-900 font-bold group-hover:translate-x-1 transition-transform whitespace-nowrap flex-shrink-0">
                    <span>Manage</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-[calc(env(safe-area-inset-top,0px)+1rem)] inset-x-4 sm:left-auto sm:right-6 sm:max-w-md z-50 animate-fade-in">
          <div className="flex items-center gap-2.5 px-4 sm:px-5 py-3 rounded-2xl bg-slate-900 text-white shadow-xl font-bold text-xs sm:text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="break-words min-w-0">{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Move to Trash Confirmation Modal */}
      <AppPopupModal
        isOpen={Boolean(projectToDelete)}
        onClose={() => !isDeleting && setProjectToDelete(null)}
        variant="danger"
        illustration="trash"
        title="Move to Trash?"
        description={
          projectToDelete ? (
            <>
              <span className="font-semibold text-slate-800">{projectToDelete.name}</span>{' '}
              ({projectToDelete.projectCode}) will be removed from active projects and moved directly to Trash. You can retrieve or permanently clear it from{' '}
              <span className="font-semibold text-slate-700">Admin Profile → Trash</span>.
            </>
          ) : null
        }
        primaryLabel={isDeleting ? 'Moving...' : 'Move to Trash'}
        onPrimary={handleConfirmMoveToTrash}
        primaryLoading={isDeleting}
        secondaryLabel="Cancel"
        onSecondary={() => setProjectToDelete(null)}
        error={deleteError}
      />

      <FloatingAddButton onClick={() => navigate('/projects/create')} />
    </div>
  );
};
