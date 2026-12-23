import React from 'react';
import { Project } from '../types';
import { MainProjectCard } from './MainProjectCard';

interface LayeredFolderNavigationProps {
  onFilterStatus?: (status: string) => void;
  projects?: Project[];
}

export const LayeredFolderNavigation: React.FC<LayeredFolderNavigationProps> = ({
  onFilterStatus,
  projects,
}) => {
  return (
    <div className="relative pt-1 pb-2 select-none">
      <MainProjectCard projects={projects} onFilterStatus={onFilterStatus} />
    </div>
  );
};
