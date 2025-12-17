import { injectable } from 'tsyringe';

export enum UserRole {
  ADMIN = 'admin',
  DOCTOR = 'doctor',
  NURSE = 'nurse',
  AUDITOR = 'auditor',
}

export type Permission =
  | 'VIEW_PATIENT_DATA'
  | 'EDIT_PATIENT_DATA'
  | 'VIEW_AUDIT_LOGS'
  | 'SIGN_CLINICAL_NOTES';

@injectable()
export class RBACService {
  private rolePermissions: Record<UserRole, Permission[]> = {
    [UserRole.ADMIN]: [
      'VIEW_PATIENT_DATA',
      'EDIT_PATIENT_DATA',
      'VIEW_AUDIT_LOGS',
    ],
    [UserRole.DOCTOR]: [
      'VIEW_PATIENT_DATA',
      'EDIT_PATIENT_DATA',
      'SIGN_CLINICAL_NOTES',
    ],
    [UserRole.NURSE]: ['VIEW_PATIENT_DATA', 'EDIT_PATIENT_DATA'],
    [UserRole.AUDITOR]: ['VIEW_AUDIT_LOGS'],
  };

  hasPermission(role: UserRole, permission: Permission): boolean {
    return this.rolePermissions[role]?.includes(permission) ?? false;
  }

  requirePermission(role: UserRole, permission: Permission): void {
    if (!this.hasPermission(role, permission)) {
      throw new Error(`Access Denied: Required permission ${permission}`);
    }
  }
}
