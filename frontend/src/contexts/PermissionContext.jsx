import { createContext, useContext, useMemo } from 'react';
import { useAuth } from './AuthContext';

const PermissionContext = createContext(null);

export const PermissionProvider = ({ children }) => {
  const { user } = useAuth();

  const value = useMemo(() => {
    if (!user) {
      console.log('🔒 PermissionContext - No user, returning empty permissions');
      return {
        roles: [],
        permissions: [],
        hasRole: () => false,
        hasAnyRole: () => false,
        hasAllRoles: () => false,
        hasPermission: () => false,
        hasAnyPermission: () => false,
        hasAllPermissions: () => false,
        canAccess: () => false,
        isSuperAdmin: false,
        isAdmin: false,
        isCollaborator: false,
      };
    }

    const roles = user.roles?.map(role => role.name) || [];
    const permissions = user.permissions?.map(perm => perm.name) || [];

    // Get permissions from roles as well
    const rolePermissions = user.roles?.flatMap(role => 
      role.permissions?.map(perm => perm.name) || []
    ) || [];

    const allPermissions = [...new Set([...permissions, ...rolePermissions])];

    console.log('🔒 PermissionContext - User permissions:', {
      userEmail: user.email,
      roles,
      permissions: allPermissions,
      isSuperAdmin: roles.includes('super_admin'),
      isAdmin: roles.includes('admin'),
      isCollaborator: roles.includes('collaborator')
    });

    return {
      roles,
      permissions: allPermissions,
      
      /**
       * Check if user has a specific role
       */
      hasRole: (role) => {
        return roles.includes(role);
      },

      /**
       * Check if user has any of the specified roles
       */
      hasAnyRole: (rolesToCheck) => {
        if (!Array.isArray(rolesToCheck)) {
          rolesToCheck = [rolesToCheck];
        }
        return rolesToCheck.some(role => roles.includes(role));
      },

      /**
       * Check if user has all of the specified roles
       */
      hasAllRoles: (rolesToCheck) => {
        if (!Array.isArray(rolesToCheck)) {
          rolesToCheck = [rolesToCheck];
        }
        return rolesToCheck.every(role => roles.includes(role));
      },

      /**
       * Check if user has a specific permission
       */
      hasPermission: (permission) => {
        return allPermissions.includes(permission);
      },

      /**
       * Check if user has any of the specified permissions
       */
      hasAnyPermission: (permissionsToCheck) => {
        if (!Array.isArray(permissionsToCheck)) {
          permissionsToCheck = [permissionsToCheck];
        }
        return permissionsToCheck.some(perm => allPermissions.includes(perm));
      },

      /**
       * Check if user has all of the specified permissions
       */
      hasAllPermissions: (permissionsToCheck) => {
        if (!Array.isArray(permissionsToCheck)) {
          permissionsToCheck = [permissionsToCheck];
        }
        return permissionsToCheck.every(perm => allPermissions.includes(perm));
      },

      /**
       * Check if user can access a resource (checks both roles and permissions)
       */
      canAccess: (requiredRoles = [], requiredPermissions = []) => {
        const hasRequiredRole = requiredRoles.length === 0 || 
          requiredRoles.some(role => roles.includes(role));
        
        const hasRequiredPermission = requiredPermissions.length === 0 || 
          requiredPermissions.some(perm => allPermissions.includes(perm));
        
        return hasRequiredRole && hasRequiredPermission;
      },

      // Convenience booleans for common role checks
      isSuperAdmin: roles.includes('super_admin'),
      isAdmin: roles.includes('admin'),
      isCollaborator: roles.includes('collaborator'),
    };
  }, [user]);

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
};

/**
 * Hook to access permission context
 */
export const usePermission = () => {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error('usePermission must be used within a PermissionProvider');
  }
  return context;
};

/**
 * Hook to check if user has a specific role
 */
export const useRole = (role) => {
  const { hasRole } = usePermission();
  return hasRole(role);
};

/**
 * Hook to check if user can access a resource
 */
export const useCanAccess = (requiredRoles = [], requiredPermissions = []) => {
  const { canAccess } = usePermission();
  return canAccess(requiredRoles, requiredPermissions);
};

export default PermissionContext;
