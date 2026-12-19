import React from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export const DashboardRedirect: React.FC = () => {
  const { user } = useApp();

  if (!user) return <Navigate to="/login" replace />;

  switch (user.role) {
    case 'creator':
      return <Navigate to="/dashboard/creator" replace />;
    case 'agency':
      return <Navigate to="/dashboard/agency" replace />;
    case 'brand':
      return <Navigate to="/dashboard/brand" replace />;
    case 'admin':
      return <Navigate to="/dashboard/admin" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};
