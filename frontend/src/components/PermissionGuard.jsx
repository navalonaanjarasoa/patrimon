import PropTypes from 'prop-types';
import { usePermission } from '../contexts/PermissionContext';

/**
 * Component that conditionally renders children based on user roles
 * @param {string|string[]} roles - Required role(s) to render children
 * @param {boolean} requireAll - If true, user must have all specified roles (default: false)
 * @param {ReactNode} fallback - Optional fallback to render if user doesn't have required roles
 */
export const HasRole = ({ roles, requireAll = false, fallback = null, children }) => {
  const { hasRole, hasAnyRole, hasAllRoles } = usePermission();

  const rolesArray = Array.isArray(roles) ? roles : [roles];
  
  let hasAccess = false;
  
  if (rolesArray.length === 1) {
    hasAccess = hasRole(rolesArray[0]);
  } else if (requireAll) {
    hasAccess = hasAllRoles(rolesArray);
  } else {
    hasAccess = hasAnyRole(rolesArray);
  }

  return hasAccess ? children : fallback;
};

HasRole.propTypes = {
  roles: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.arrayOf(PropTypes.string)
  ]).isRequired,
  requireAll: PropTypes.bool,
  fallback: PropTypes.node,
  children: PropTypes.node.isRequired,
};

/**
 * Component that conditionally renders children based on user permissions
 * @param {string|string[]} permissions - Required permission(s) to render children
 * @param {boolean} requireAll - If true, user must have all specified permissions (default: false)
 * @param {ReactNode} fallback - Optional fallback to render if user doesn't have required permissions
 */
export const HasPermission = ({ permissions, requireAll = false, fallback = null, children }) => {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermission();

  const permissionsArray = Array.isArray(permissions) ? permissions : [permissions];
  
  let hasAccess = false;
  
  if (permissionsArray.length === 1) {
    hasAccess = hasPermission(permissionsArray[0]);
  } else if (requireAll) {
    hasAccess = hasAllPermissions(permissionsArray);
  } else {
    hasAccess = hasAnyPermission(permissionsArray);
  }

  return hasAccess ? children : fallback;
};

HasPermission.propTypes = {
  permissions: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.arrayOf(PropTypes.string)
  ]).isRequired,
  requireAll: PropTypes.bool,
  fallback: PropTypes.node,
  children: PropTypes.node.isRequired,
};

/**
 * Component that conditionally renders children based on both roles AND permissions
 * @param {string|string[]} roles - Required role(s) to render children
 * @param {string|string[]} permissions - Required permission(s) to render children
 * @param {ReactNode} fallback - Optional fallback to render if user doesn't have access
 */
export const CanAccess = ({ roles = [], permissions = [], fallback = null, children }) => {
  const { canAccess } = usePermission();

  const rolesArray = Array.isArray(roles) ? roles : roles ? [roles] : [];
  const permissionsArray = Array.isArray(permissions) ? permissions : permissions ? [permissions] : [];
  
  const hasAccess = canAccess(rolesArray, permissionsArray);

  return hasAccess ? children : fallback;
};

CanAccess.propTypes = {
  roles: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.arrayOf(PropTypes.string)
  ]),
  permissions: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.arrayOf(PropTypes.string)
  ]),
  fallback: PropTypes.node,
  children: PropTypes.node.isRequired,
};

/**
 * Convenience component for SuperAdmin only content
 */
export const SuperAdminOnly = ({ fallback = null, children }) => {
  return <HasRole roles="super_admin" fallback={fallback}>{children}</HasRole>;
};

SuperAdminOnly.propTypes = {
  fallback: PropTypes.node,
  children: PropTypes.node.isRequired,
};

/**
 * Convenience component for Admin only content (includes SuperAdmin)
 */
export const AdminOnly = ({ fallback = null, children }) => {
  return <HasRole roles={['super_admin', 'admin']} fallback={fallback}>{children}</HasRole>;
};

AdminOnly.propTypes = {
  fallback: PropTypes.node,
  children: PropTypes.node.isRequired,
};

/**
 * Convenience component for Collaborator only content
 */
export const CollaboratorOnly = ({ fallback = null, children }) => {
  return <HasRole roles="collaborator" fallback={fallback}>{children}</HasRole>;
};

CollaboratorOnly.propTypes = {
  fallback: PropTypes.node,
  children: PropTypes.node.isRequired,
};
