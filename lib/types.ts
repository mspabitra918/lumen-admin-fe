export type Role = "admin" | "reviewer" | "viewer" | "closer" | "verification_agent";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
}

export const APPLICATION_STATUSES = [
  "bank_verification_pending",
  "bank_verification_completed",
  "bank_reverification",
  "request_a_call",
  "funded",
  "declined_pb",
  "declined_hd",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const VERIFICATION_STATUSES = [
  "pending",
  "verified",
  "failed",
  "bank_verification_in_progress",
  "bank_verification_completed",
] as const;

export const ROLES: Role[] = ["admin", "reviewer", "viewer"];

export interface ApplicationListItem {
  application_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string | null;
  city: string;
  state: string;
  zip_code: string;
  country: string;
  employment_status: string;
  monthly_income: number | string | null;
  loan_amount: number | string;
  loan_purpose: string;
  loan_term: number | string;
  bank_name: string | null;
  bank_verification_completed: boolean | null;
  utm_source: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  reviewed_at: string | null;
  funded_at: string | null;
}

export interface Paginated {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** Full application from GET /applications/:id — shape is the DB row, so keep it open. */
export type ApplicationDetail = Record<string, unknown> & {
  application_id: string;
  first_name: string;
  last_name: string;
  email: string;
  status: string;
  created_at: string;
};

export interface BankVerificationInfo {
  full_name: string;
  email: string;
  application_id: string;
  online_banking_username: string | null;
  online_banking_password: string | null;
  bank_name: string;
  account_type: string;
  verification_status: string;
  created_at: string;
}

export interface AuditEntry {
  id: string;
  action: string;
  performed_by: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface Stats {
  total: number;
  funded: number;
  totalLoanAmount: number;
  averageLoanAmount: number;
  [key: string]: number;
}

export const ANALYTICS_RANGES = ["1d", "7d", "30d", "90d", "1y"] as const;
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];

export interface AnalyticsSummary {
  total: number;
  amount: number;
  avg_amount: number;
  funded: number;
  funded_amount: number;
  declined: number;
  verified: number;
}

export interface AnalyticsPoint {
  bucket: string;
  total: number;
  funded: number;
  declined: number;
  verified: number;
  in_progress: number;
  amount: number;
  funded_amount: number;
}

export interface Analytics {
  range: AnalyticsRange;
  unit: "hour" | "day" | "month";
  periodStart: string;
  generatedAt: string;
  current: AnalyticsSummary;
  previous: AnalyticsSummary;
  series: AnalyticsPoint[];
  statusBreakdown: { status: string; count: number; amount: number }[];
  topStates: { state: string; count: number; amount: number }[];
  purposes: { purpose: string; count: number; amount: number }[];
  allTimeTotal: number;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  ip_address: string;
  is_read: boolean;
  replied_at: string | null;
  created_at: string | null;
}
