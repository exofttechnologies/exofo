import React from 'react';
import { Home, Layers, CheckSquare, User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

type EmpTabId = 'home' | 'projects' | 'tasks' | 'profile';

export const EmployeeBottomNavigation: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const getActiveTab = (): EmpTabId => {
    const p = location.pathname;
    if (p.includes('/tasks')) return 'tasks';
    if (p.includes('/projects')) return 'projects';
    if (p.includes('/profile')) return 'profile';
    return 'home';
  };

  const activeTab = getActiveTab();

  const leftGroup: Array<{ id: EmpTabId; label: string; icon: React.FC<{ className?: string }>; path: string }> = [
    { id: 'home', label: 'Home', icon: Home, path: '/employee/dashboard' },
    { id: 'projects', label: 'Projects', icon: Layers, path: '/employee/projects' },
  ];

  const rightGroup: Array<{ id: EmpTabId; label: string; icon: React.FC<{ className?: string }>; path: string }> = [
    { id: 'tasks', label: 'Tasks', icon: CheckSquare, path: '/employee/tasks' },
    { id: 'profile', label: 'Profile', icon: User, path: '/employee/profile' },
  ];

  const renderPillGroup = (
    items: Array<{ id: EmpTabId; label: string; icon: React.FC<{ className?: string }>; path: string }>,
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

        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.path)}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              title={item.label}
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
      aria-label="Employee Navigation"
      className="fixed bottom-4 inset-x-0 mx-auto w-full max-w-[460px] px-5 z-50 pointer-events-none flex items-center justify-between select-none"
    >
      <div className="pointer-events-auto">
        {renderPillGroup(leftGroup, 'Primary navigation')}
      </div>
      <div className="pointer-events-auto">
        {renderPillGroup(rightGroup, 'Secondary navigation')}
      </div>
    </nav>
  );
};
