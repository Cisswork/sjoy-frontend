import type { Me, Permission } from './types';

// The panel hides what the role cannot do; the backend enforces it anyway.
export const can = (me: Me, permission: Permission) => me.permissions.includes(permission);
