import React from 'react';
import {
  Home,
  ListTodo,
  Folder,
  User,
  Plus,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { NavTab } from '../types';

export const BottomNavigation: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const isProjectsPage = location.pathname.startsWith('/projects');
  const isTasksPage = location.pathname.startsWith('/tasks');
  const showPlusButton = isProjectsPage || isTasksPage;

  const getActiveTab = (): NavTab => {
    const path = location.pathname;
    if (path.startsWith('/tasks')) return 'tasks';
    if (path.startsWith('/projects')) return 'projects';
    if (
      path.startsWith('/profile') ||
      path.startsWith('/employees') ||
      path.startsWith('/project-history') ||
      path.startsWith('/project-trash')
    ) {
      return 'profile';
    }
    return 'home';
  };

  const activeTab = getActiveTab();

  const leftGroup: Array<{ id: NavTab; label: string; icon: React.FC<{ className?: string }>; path: string }> = [
    { id: 'home', label: 'Home', icon: Home, path: '/' },
    { id: 'projects', label: 'Projects', icon: Folder, path: '/projects' },
  ];

  const rightGroup: Array<{ id: NavTab; label: string; icon: React.FC<{ className?: string }>; path: string }> = [
    { id: 'tasks', label: 'Tasks', icon: ListTodo, path: '/tasks' },
    { id: 'profile', label: 'Profile', icon: User, path: '/profile' },
  ];

  const handlePlusClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isProjectsPage) {
      navigate('/projects/create');
    } else if (isTasksPage) {
      navigate('/tasks/create');
    }
  };

  const renderPillGroup = (
    items: Array<{ id: NavTab; label: string; icon: React.FC<{ className?: string }>; path: string }>,
    groupLabel: string
  ) => {
    const activeIdx = items.findIndex((item) => item.id === activeTab);
    const hasActive = activeIdx !== -1;

    return (
      <div
        role="group"
        aria-label={groupLabel}
        className="liquid-glass-pill relative rounded-full p-1.5 flex items-center"
      >
        {/* Sliding Liquid Glass active lens */}
        <span
          aria-hidden="true"
          className="liquid-glass-lens absolute top-1.5 left-1.5 w-12 h-11 rounded-full pointer-events-none"
          style={{
            opacity: hasActive ? 1 : 0,
            transform: `translateX(${hasActive ? activeIdx * 48 : 0}px) scale(${hasActive ? 1 : 0.72})`,
          }}
        />

        {items.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.path)}
              aria-label={tab.label}
              aria-current={isActive ? 'page' : undefined}
              title={tab.label}
              className="relative z-10 w-12 h-11 rounded-full flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-90"
            >
              <Icon
                className={`w-[22px] h-[22px] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                  isActive
                    ? 'text-slate-950 stroke-[2.3] scale-110 -translate-y-[0.5px]'
                    : 'text-slate-700/80 stroke-[1.9] hover:text-slate-950'
                }`}
              />
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+1rem)] inset-x-0 mx-auto w-full max-w-[460px] px-5 z-50 pointer-events-none flex items-center justify-between select-none lg:hidden"
    >
      {/* Left Floating Liquid Glass Pill (Home & Projects) */}
      <div className="pointer-events-auto">
        {renderPillGroup(leftGroup, 'Primary navigation')}
      </div>

      {/* Optional Center Liquid Glass Add Button on Projects/Tasks pages */}
      {showPlusButton && (
        <button
          type="button"
          onClick={handlePlusClick}
          aria-label={isProjectsPage ? 'Create Project' : 'Create Task'}
          className="pointer-events-auto liquid-glass-pill w-14 h-14 rounded-full flex items-center justify-center text-slate-950 hover:scale-105 active:scale-90"
        >
          <Plus className="w-6 h-6 stroke-[2.4]" />
        </button>
      )}

      {/* Right Floating Liquid Glass Pill (Tasks & Profile) */}
      <div className="pointer-events-auto">
        {renderPillGroup(rightGroup, 'Secondary navigation')}
      </div>
    </nav>
  );
};
