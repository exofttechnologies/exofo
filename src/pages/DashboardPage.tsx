import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectService } from '../services/projectService';
import { Project } from '../types';
import { WelcomeSection } from '../components/WelcomeSection';
import { LayeredFolderNavigation } from '../components/LayeredFolderNavigation';
import { CurrentProjects } from '../components/CurrentProjects';
import { TaskOverviewCard } from '../components/TaskOverviewCard';
import { NotificationsModal } from '../components/NotificationsModal';
import { ProfileDrawer } from '../components/ProfileDrawer';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);

  useEffect(() => {
    projectService
      .getAllProjects()
      .then((list) => {
        setRecentProjects(list.slice(0, 2));
      })
      .catch(() => {});
  }, []);

  // Handle Main Card Status Filter Click -> Navigates to /projects with filter
  const handleStatusFilter = (status: string) => {
    navigate(`/projects?status=${encodeURIComponent(status)}`);
  };

  return (
    <div className="w-full">
      {/* Top Full-Bleed Matte Black Wave Header Card with Search & Profile */}
      <WelcomeSection
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
      />

      {/* Responsive Content Stack: Project Card -> Scrolling Task Overview -> Current Projects */}
      <div className="flex flex-col gap-6 lg:gap-8 pb-24 lg:pb-8">
        {/* 1. Light-Blue Glass Folder Projects Card */}
        <div className="w-full">
          <LayeredFolderNavigation onFilterStatus={handleStatusFilter} />
        </div>

        {/* 2. Scrolling Dark Task Overview Carousel directly below Project Card */}
        <div className="w-full">
          <TaskOverviewCard />
        </div>

        {/* 3. Current Projects Section */}
        <div className="w-full">
          <CurrentProjects
            projects={recentProjects}
            onViewAll={() => navigate('/projects')}
            onSelectProject={(project) => navigate(`/projects/${project.id}`)}
          />
        </div>
      </div>

      {/* Notifications Modal Drawer */}
      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />

      {/* Profile Menu Drawer */}
      <ProfileDrawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />
    </div>
  );
};
