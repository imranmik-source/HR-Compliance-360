/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Project, SubContractor, ComplianceRecord, ArbitrationCase, AuditLog, UserAccount } from './types';

export const INITIAL_PROJECTS: Project[] = [];

export const INITIAL_CONTRACTORS: SubContractor[] = [];

export const INITIAL_COMPLIANCE_RECORDS: ComplianceRecord[] = [];

export const INITIAL_ARBITRATION_CASES: ArbitrationCase[] = [];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [];

export const INITIAL_USERS: UserAccount[] = [
  {
    id: 'USR-001',
    name: 'Imran Mik (Super Admin)',
    email: 'imran.mik@gmail.com',
    role: 'Super Admin',
    status: 'Active'
  },
  {
    id: 'USR-002',
    name: 'Mikco Group DSS (Corporate Admin)',
    email: 'mikcogroup.dss@gmail.com',
    role: 'Corporate Admin',
    status: 'Active'
  }
];

export const COMPLIANCE_TREND_DATA: any[] = [];
export const STATE_PROJECTS_DATA: any[] = [];
export const RECOVERY_TREND_DATA: any[] = [];

