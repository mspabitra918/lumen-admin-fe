/**
 * Field layout for the application detail page.
 * `key` is the key in GET /api/admin/applications/:id; `patch` is the key
 * PATCH accepts (see APP_FIELD_MAP in lumen-backend/src/routes/admin.ts).
 * Fields without `patch` are read-only.
 */

export type FieldType = "text" | "email" | "number" | "date" | "select" | "bool" | "datetime" | "money" | "url";

export interface FieldDef {
  key: string;
  label: string;
  type?: FieldType;
  patch?: string;
  options?: string[];
  /** Hidden by default; only revealed via the audited endpoint. */
  sensitive?: "ssn" | "driverLicense" | "accountNumber";
  /** Value is masked in the UI but has no audited reveal (e.g. routing number). */
  secret?: boolean;
}

export interface FieldGroup {
  title: string;
  fields: FieldDef[];
}

const LOAN_PURPOSES = [
  "debt_consolidation", "credit_card", "home_improvement", "emergency", "medical",
  "major_purchase", "auto_repair", "moving", "rent_utilities", "bill_payments",
  "vacation_travel", "wedding", "education", "business", "family_childcare",
  "funeral", "tax_payments", "pet_veterinary", "holiday_seasonal", "other",
];

export const FIELD_GROUPS: FieldGroup[] = [
  {
    title: "Loan request",
    fields: [
      { key: "loan_amount", label: "Amount", type: "money", patch: "loan_amount" },
      { key: "loan_term", label: "Term (months)", type: "select", patch: "loan_term", options: ["12", "24", "36", "48"] },
      { key: "loan_purpose", label: "Purpose", type: "select", patch: "loan_purpose", options: LOAN_PURPOSES },
      { key: "loan_purpose_other_detail", label: "Purpose detail", patch: "loan_purpose_other_detail" },
    ],
  },
  {
    title: "Personal",
    fields: [
      { key: "first_name", label: "First name", patch: "first_name" },
      { key: "last_name", label: "Last name", patch: "last_name" },
      { key: "email", label: "Email", type: "email", patch: "email" },
      { key: "phone", label: "Phone", patch: "phone" },
      { key: "date_of_birth", label: "Date of birth", type: "date", patch: "date_of_birth" },
      { key: "ssn_decrypted", label: "SSN", patch: "ssn_decrypted", sensitive: "ssn" },
      { key: "dl_decrypted", label: "Driver's license", patch: "dl_decrypted", sensitive: "driverLicense" },
      { key: "dl_state", label: "DL state", patch: "dl_state" },
    ],
  },
  {
    title: "Address & housing",
    fields: [
      { key: "street_address", label: "Street address", patch: "street_address" },
      { key: "address_line2", label: "Address line 2", patch: "address_line2" },
      { key: "city", label: "City", patch: "city" },
      { key: "state", label: "State", patch: "state" },
      { key: "zip_code", label: "ZIP", patch: "zip_code" },
      { key: "country", label: "Country" },
      { key: "years_at_address", label: "Years at address", type: "number", patch: "years_at_address" },
      { key: "housing_status", label: "Housing", type: "select", patch: "housing_status", options: ["rent", "own", "family", "other"] },
      { key: "monthly_housing_cost", label: "Monthly housing cost", type: "money", patch: "monthly_housing_cost" },
    ],
  },
  {
    title: "Employment & income",
    fields: [
      {
        key: "employment_status", label: "Employment status", type: "select", patch: "employment_status",
        options: ["full_time", "part_time", "self_employed", "retired", "benefits", "unemployed"],
      },
      { key: "employer_name", label: "Employer", patch: "employer_name" },
      { key: "job_title", label: "Job title", patch: "job_title" },
      { key: "employment_length_mo", label: "Time employed (months)", type: "number", patch: "employment_length_mo" },
      { key: "employer_phone", label: "Employer phone", patch: "employer_phone" },
      {
        key: "income_source", label: "Income source", type: "select", patch: "income_source",
        options: ["employment", "self_employment", "social_security", "disability", "retirement", "other"],
      },
      { key: "net_monthly_income", label: "Net monthly income", type: "money", patch: "net_monthly_income" },
      { key: "pay_frequency", label: "Pay frequency", type: "select", patch: "pay_frequency", options: ["weekly", "biweekly", "semimonthly", "monthly"] },
      { key: "next_pay_date", label: "Next pay date", type: "date", patch: "next_pay_date" },
    ],
  },
  {
    title: "Banking",
    fields: [
      { key: "bank_name", label: "Bank", patch: "bank_name" },
      { key: "account_type", label: "Account type", type: "select", patch: "account_type", options: ["checking", "savings"] },
      { key: "routing_number_encrypted", label: "Routing number", patch: "routing_number", secret: true },
      { key: "account_decrypted", label: "Account number", patch: "account_decrypted", sensitive: "accountNumber" },
      {
        key: "bank_account_age", label: "Account age", type: "select", patch: "bank_account_age",
        options: ["lt_3m", "3_6m", "6_12m", "1_2y", "2y_plus"],
      },
      {
        key: "current_balance_band", label: "Balance band", type: "select", patch: "current_balance_band",
        options: ["lt_100", "100_500", "500_1000", "1000_5000", "5000_plus"],
      },
      { key: "direct_deposit", label: "Direct deposit", type: "bool" },
      { key: "bank_verification_completed", label: "Bank verified", type: "bool" },
    ],
  },
  {
    title: "Source & tracking",
    fields: [
      { key: "utm_source", label: "UTM source" },
      { key: "utm_medium", label: "UTM medium" },
      { key: "utm_campaign", label: "UTM campaign" },
      { key: "utm_content", label: "UTM content" },
      { key: "utm_term", label: "UTM term" },
      { key: "assisted_by_loan_agent", label: "Loan agent" },
      { key: "ip_address", label: "IP address" },
      { key: "page_url", label: "Page URL", type: "url" },
      { key: "referrer_url", label: "Referrer", type: "url" },
      { key: "trustedform_cert_url", label: "TrustedForm cert", type: "url" },
      { key: "jornaya_leadid", label: "Jornaya lead ID" },
    ],
  },
  {
    title: "Consents & timeline",
    fields: [
      { key: "esign_consent", label: "E-sign consent", type: "bool" },
      { key: "privacy_consent", label: "Privacy consent", type: "bool" },
      { key: "credit_pull_consent", label: "Credit pull consent", type: "bool" },
      { key: "tcpa_consent", label: "TCPA consent", type: "bool" },
      { key: "created_at", label: "Submitted", type: "datetime" },
      { key: "updated_at", label: "Updated", type: "datetime" },
      { key: "reviewed_at", label: "Reviewed", type: "datetime" },
      { key: "funded_at", label: "Funded", type: "datetime" },
    ],
  },
];

/** Normalise a backend date (ISO timestamp or YYYY-MM-DD) to YYYY-MM-DD for <input type=date>. */
export function toDateInput(value: unknown): string {
  if (!value) return "";
  const s = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export function mask(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const s = String(value);
  return `•••• ${s.slice(-4)}`;
}
