import { useAuthState } from './useAuth';

export interface Permission {
  resource: string;
  action: string;
}

export function usePermissions() {
  const { user } = useAuthState();

  const hasPermission = (resource: string, action: string): boolean => {
    if (!user || !user.permissions) return false;
    
    // Check for specific permission
    const specificPermission = `${resource}:${action}`;
    if (user.permissions.includes(specificPermission)) return true;
    
    // Check for wildcard permissions
    const resourceWildcard = `${resource}:*`;
    if (user.permissions.includes(resourceWildcard)) return true;
    
    // Check for admin role
    if (user.role === 'admin') return true;
    
    return false;
  };

  const canApproveDecisions = () => hasPermission('decisions', 'approve');
  const canRejectDecisions = () => hasPermission('decisions', 'reject');
  const canOverrideConstraints = () => hasPermission('decisions', 'override');
  const canViewAllDecisions = () => hasPermission('decisions', 'view_all');
  const canManageConfiguration = () => hasPermission('configuration', 'manage');

  return {
    hasPermission,
    canApproveDecisions,
    canRejectDecisions,
    canOverrideConstraints,
    canViewAllDecisions,
    canManageConfiguration,
    userRole: user?.role,
    userPermissions: user?.permissions || [],
  };
}