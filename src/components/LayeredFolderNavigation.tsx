import React from 'react';
import { MainProjectCard } from './MainProjectCard';

interface LayeredFolderNavigationProps {
  onFilterStatus?: (status: string) => void;
}

export const LayeredFolderNavigation: React.FC<LayeredFolderNavigationProps> = ({
  onFilterStatus,
}) => {
  return (
    <div className="relative pt-1 pb-2 select-none">
      <MainProjectCard onFilterStatus={onFilterStatus} />
    </div>
  );
};
