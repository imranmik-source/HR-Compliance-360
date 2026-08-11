/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole =
  | 'Super Admin'
  | 'Corporate Admin'
  | 'Project Admin'
  | 'HR Compliance Manager'
  | 'Finance Team'
  | 'Auditor'
  | 'Read Only User';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface Project {
  projectCode: string;
  projectName: string;
  projectDetails: string;
  projectAddress: string;
  geoLocation: string;
  state: string;
  district: string;
  latitude: number;
  longitude: number;
  principalEmployer: string;
  primaryContractor: string;
  projectManager: string;
  projectStartDate: string;
  projectEndDate: string;
  mechanicalCompletionDate?: string;
  commissioningCertificateDate?: string;
  finalExitDate?: string;
  centralState: 'Central' | 'State';
  status: 'Active' | 'Completed' | 'Pending' | 'Suspended';
  attachments: string[];
  category?: string;
  areaCode?: string;
}

export interface SubContractor {
  id?: string;
  code: string;
  name: string;
  projectName: string;
  owner: string;
  workersCount: number;
  epfRegistered: boolean;
  esicRegistered: boolean;
  complianceRate: number;
  status: 'Active' | 'Blacklisted' | 'Pending' | 'Contract Closed';
  
  // Contractor Master Fields
  pan?: string;
  gst?: string;
  epfCode?: string;
  epfScope?: string;
  esicCode?: string;
  esicScope?: string;
  address?: string;
  mobile?: string;
  email?: string;
  scope?: string;
  nmr?: string;
  unitRate?: number;
  departmental?: 'Yes' | 'No';
  
  // Applicable Laws (EPF, ESIC, Minimum Wages, Payment of Wages, Bonus, BOCW, CLRA)
  epfApplicable?: boolean;
  esicApplicable?: boolean;
  minWagesApplicable?: boolean;
  paymentOfWagesApplicable?: boolean;
  bonusApplicable?: boolean;
  bocwApplicable?: boolean;
  clraApplicable?: boolean;
  
  // Labour License Details (CLRA Act)
  labourLicenseNumber?: string;
  labourLicenseCapacity?: number;
  labourLicenseValidity?: string;
  labourLicenseAuthority?: string;
  labourLicenseStatus?: 'Valid' | 'Expired' | 'Pending Renewal' | 'Not Applicable';

  startDate?: string;
  endDate?: string;
  documents?: string[];
}

export interface ComplianceRecord {
  id: string;
  projectName: string;
  contractorName: string;
  month: string;
  year: string;
  epfCompliance: number; // percentage
  esicCompliance: number; // percentage
  wageCompliance: number; // percentage
  recoveryAmount: number;
  status: 'Compliant' | 'Partial' | 'Non-Compliant';
}

export interface ArbitrationCase {
  id: string;
  caseNumber: string;
  projectName: string;
  contractorName?: string;
  claimant: string;
  respondent: string;
  authority: string; // Tribunal
  subject: string; // Dispute Category
  claimAmount: number;
  registrationDate?: string;
  hearingDate: string; // Next Hearing
  facts?: string;
  documents?: string[];
  
  // Financial Closure
  status: 'Pending' | 'In Progress' | 'Settled' | 'Dismissed';
  closedDate?: string;
  settlementAmount?: number;
  paidBy?: 'Contractor' | 'Principal Employer' | 'Sub Contractor';
}

export interface AuditLog {
  id: string;
  user: string;
  role: UserRole;
  action: string;
  module: string;
  timestamp: string;
  status: 'Success' | 'Failed';
  ipAddress?: string;
  browser?: string;
  beforeValue?: string;
  afterValue?: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'Active' | 'Inactive';
}

export interface CompanyProfile {
  name: string;
  shortName: string;
  cin: string;
  website: string;
  email: string;
  phone: string;
  address: string;
  logoUrl: string;
  theme: string;
  brandColor: string;
  teamOption?: string;
  activeTeamName?: string;
  teamSyncInterval?: string;
}
