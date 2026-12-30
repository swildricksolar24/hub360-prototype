/**
 * Tables in the "Solartopps (Test)" PostgreSQL source (screen 03, Figma 12:1043).
 * The eight orders_mgmt tables shown in Figma keep their Figma name, description, key, field count and status;
 * order_list keeps its Figma columns and row count. Everything else is invented sample data.
 */
import type { BadgeColor } from '../../../../../components/Badge/Badge';

export type TableStatus = 'ready' | 'modeled' | 'no-key';
/** Figma's status pills (Ready green, Modeled teal, No key amber) as Volt Badge pills; Volt has no teal badge, so Modeled is blue */
export const tableStatus: Record<TableStatus, { color: BadgeColor; label: string }> = {
  ready: { color: 'green', label: 'Ready' },
  modeled: { color: 'blue', label: 'Modeled' },
  'no-key': { color: 'amber', label: 'No key' },
};
/** The one table the prototype's modeling flow (screen 04) is built for */
export const MODEL_TABLE = 'order_list';
export type SourceColumn = { name: string; type: string };
export type SourceTable = {
  name: string;
  schema: SchemaName;
  description: string;
  /** Record key column (or the suggested one when status is "no-key") */
  recordKey: string;
  rows: number;
  status: TableStatus;
  columns: SourceColumn[];
  /** Longer description for the detail panel */
  summary: string;
};

export type SchemaName = 'orders_mgmt' | 'sales_mgmt' | 'user_mgmt';
export const schemas: SchemaName[] = ['orders_mgmt', 'sales_mgmt', 'user_mgmt'];

const typeNames: Record<string, string> = {
  i: 'integer',
  t: 'text',
  ts: 'timestamp',
  d: 'date',
  n: 'numeric',
  b: 'boolean',
};

/** "id:i name:t" → columns */
function cols(spec: string): SourceColumn[] {
  return spec
    .trim()
    .split(/\s+/)
    .map((c) => {
      const [name, t] = c.split(':');
      return { name, type: typeNames[t] ?? t };
    });
}

type Row = [name: string, description: string, recordKey: string, rows: number, status: TableStatus, columns: string, summary?: string];

function build(schema: SchemaName, list: Row[]): SourceTable[] {
  return list.map(([name, description, recordKey, rows, status, spec, summary]) => ({
    name,
    schema,
    description,
    recordKey,
    rows,
    status,
    columns: cols(spec),
    summary: summary ?? `${description}.`,
  }));
}

const audit = 'created_date:ts created_by:t modified_date:ts modified_by:t';

const ordersMgmt = build('orders_mgmt', [
  [
    'order_list',
    'Orders placed by sales reps',
    'id',
    1445,
    'ready',
    `id:i proposal_id:i site_id:i salescustomer_id:t account_rep:t account_name:t ref_number:t doc_status:t created_date:ts
     order_date:d install_date:d contract_amount:n system_size_kw:n panel_count:i panel_model:t inverter_model:t
     battery_included:b financing_type:t financial_institution_id:i vendor_id:i accounting_code:t region:t
     sales_office:t addendum_count:i last_addendum_reason_id:i permit_status:t utility_name:t notes:t
     modified_date:ts modified_by:t`,
    'Orders placed by sales reps. One row per order.',
  ],
  [
    'site_master',
    'Install sites and addresses',
    'id',
    1302,
    'modeled',
    `id:i site_name:t address_line1:t address_line2:t city:t state:t zip:t county:t latitude:n longitude:n
     roof_type:t roof_pitch:n roof_age_years:i utility_name:t meter_number:t parcel_number:t hoa_required:b
     site_survey_date:d survey_status:t shade_percent:n main_panel_amps:i ${audit}`,
  ],
  [
    'vendor_list',
    'Approved vendors',
    'id',
    48,
    'ready',
    `id:i vendor_name:t vendor_type:t contact_name:t contact_email:t phone:t city:t state:t is_active:b
     approved_date:d created_date:ts modified_date:ts`,
  ],
  [
    'accounting_master',
    'Accounting codes',
    'id',
    212,
    'ready',
    `id:i code:t description:t category:t gl_account:t cost_center:t department:t is_billable:b is_active:b
     tax_rate:n effective_from:d effective_to:d ${audit}`,
  ],
  [
    'addendum_reason_master',
    'Reasons for addendums',
    'id',
    23,
    'ready',
    `id:i reason_code:t reason:t requires_approval:b sort_order:i is_active:b created_date:ts created_by:t modified_date:ts`,
  ],
  [
    'api_audit_log',
    'API call audit trail',
    'log_id',
    184230,
    'no-key',
    `log_id:i request_id:t endpoint:t http_method:t status_code:i duration_ms:i user_id:i workspace_id:i ip_address:t
     user_agent:t request_body:t response_body:t error_message:t called_at:ts source:t environment:t`,
    'API call audit trail. log_id repeats across retries, so it can’t be used as a record key yet.',
  ],
  [
    'ev_charger_location_master',
    'EV charger locations',
    'id',
    86,
    'ready',
    `id:i site_id:i charger_model:t charger_level:t mount_type:t install_date:d is_active:b`,
  ],
  [
    'financial_institution_master',
    'Lenders and banks',
    'id',
    31,
    'ready',
    `id:i institution_name:t institution_type:t contact_email:t portal_url:t is_active:b created_date:ts`,
  ],
  ['order_status_history', 'Status changes per order', 'id', 9814, 'ready', `id:i order_id:i from_status:t to_status:t changed_by:t changed_at:ts note:t`],
  [
    'order_line_items',
    'Equipment and services on an order',
    'id',
    6122,
    'ready',
    `id:i order_id:i item_type:t sku:t description:t quantity:i unit_price:n discount:n line_total:n ${audit}`,
  ],
  ['order_documents', 'Contracts and uploaded files', 'id', 4380, 'ready', `id:i order_id:i doc_type:t file_name:t file_url:t uploaded_by:t uploaded_at:ts is_signed:b`],
  [
    'addendum_list',
    'Change orders on signed orders',
    'id',
    512,
    'ready',
    `id:i order_id:i addendum_reason_id:i amount_change:n status:t requested_by:t approved_by:t approved_at:ts ${audit}`,
  ],
  [
    'permit_tracker',
    'Permit applications by order',
    'id',
    1288,
    'ready',
    `id:i order_id:i jurisdiction:t permit_number:t submitted_date:d approved_date:d permit_status:t inspector:t fee:n`,
  ],
  [
    'install_schedule',
    'Crew install appointments',
    'id',
    1190,
    'modeled',
    `id:i order_id:i crew_id:i scheduled_date:d start_time:t end_time:t status:t notes:t ${audit}`,
  ],
  ['crew_master', 'Install crews', 'id', 27, 'ready', `id:i crew_name:t lead_name:t phone:t region:t is_active:b`],
  ['equipment_catalog', 'Panels, inverters and batteries', 'id', 164, 'ready', `id:i sku:t manufacturer:t model:t category:t wattage:n unit_cost:n is_active:b`],
  [
    'inspection_results',
    'Post-install inspections',
    'id',
    1022,
    'ready',
    `id:i order_id:i inspection_type:t inspection_date:d result:t inspector:t corrections_needed:b notes:t`,
  ],
  [
    'utility_interconnection',
    'Utility interconnection requests',
    'id',
    1110,
    'ready',
    `id:i order_id:i utility_name:t application_number:t submitted_date:d pto_date:d status:t`,
  ],
  ['payment_schedule', 'Milestone payments per order', 'id', 4330, 'ready', `id:i order_id:i milestone:t amount:n due_date:d paid_date:d status:t`],
  [
    'commission_ledger',
    'Sales rep commissions',
    'id',
    2890,
    'ready',
    `id:i order_id:i account_rep:t commission_rate:n amount:n period:t paid:b paid_date:d`,
  ],
  ['region_master', 'Sales regions', 'id', 9, 'ready', `id:i region_code:t region_name:t manager:t timezone:t`],
  ['sales_office_master', 'Sales offices', 'id', 14, 'ready', `id:i office_name:t region_id:i address:t phone:t is_active:b`],
  [
    'order_notes',
    'Free-text notes on orders',
    'note_id',
    7712,
    'no-key',
    `note_id:i order_id:i author:t body:t visibility:t created_at:ts`,
    'Free-text notes on orders. note_id was reused after a migration, so it isn’t unique.',
  ],
  ['cancellation_log', 'Cancelled orders and reasons', 'id', 211, 'ready', `id:i order_id:i reason:t cancelled_by:t cancelled_at:ts refund_amount:n`],
  ['warranty_claims', 'Warranty claims after install', 'id', 143, 'ready', `id:i order_id:i component:t claim_date:d status:t resolution:t ${audit}`],
]);

const salesMgmt = build('sales_mgmt', [
  [
    'sales_customer',
    'Homeowners and businesses',
    'id',
    3920,
    'modeled',
    `id:i first_name:t last_name:t email:t phone:t address:t city:t state:t zip:t lead_source:t ${audit}`,
  ],
  [
    'proposal_list',
    'Proposals sent to customers',
    'id',
    2711,
    'ready',
    `id:i salescustomer_id:t account_rep:t proposal_date:d system_size_kw:n price:n status:t expires_on:d ${audit}`,
  ],
  ['lead_list', 'Inbound and outbound leads', 'id', 12840, 'ready', `id:i full_name:t email:t phone:t source:t campaign:t status:t assigned_rep:t created_date:ts`],
  ['appointment_list', 'Sales appointments', 'id', 6408, 'ready', `id:i lead_id:i account_rep:t scheduled_at:ts outcome:t notes:t`],
  ['campaign_master', 'Marketing campaigns', 'id', 56, 'ready', `id:i campaign_name:t channel:t start_date:d end_date:d budget:n`],
  ['rep_targets', 'Monthly targets per rep', 'id', 744, 'ready', `id:i account_rep:t month:d target_kw:n target_orders:i`],
  ['price_book', 'Price per watt by region', 'id', 112, 'ready', `id:i region_id:i effective_from:d price_per_watt:n adder_type:t adder_amount:n`],
  ['promo_codes', 'Discount codes', 'code', 38, 'no-key', `code:t description:t discount:n valid_from:d valid_to:d`, 'Discount codes. code is case-insensitive and has duplicates.'],
  ['referral_list', 'Customer referrals', 'id', 921, 'ready', `id:i referrer_id:i referred_name:t status:t bonus_amount:n created_date:ts`],
  ['quote_versions', 'Revisions of each proposal', 'id', 5530, 'ready', `id:i proposal_id:i version:i price:n changed_by:t changed_at:ts`],
  ['credit_checks', 'Soft credit pulls', 'id', 2311, 'ready', `id:i salescustomer_id:t provider:t score_band:t checked_at:ts approved:b`],
  ['loan_applications', 'Financing applications', 'id', 1850, 'ready', `id:i proposal_id:i financial_institution_id:i amount:n term_months:i status:t submitted_at:ts`],
  ['site_surveys', 'Pre-sale site surveys', 'id', 1675, 'ready', `id:i proposal_id:i surveyor:t survey_date:d roof_ok:b electrical_ok:b notes:t`],
  ['sales_team', 'Sales teams', 'id', 18, 'ready', `id:i team_name:t manager:t region_id:i`],
  ['call_log', 'Calls with leads', 'call_id', 40212, 'no-key', `call_id:i lead_id:i account_rep:t duration_s:i outcome:t called_at:ts`],
  ['email_log', 'Emails sent to leads', 'id', 88120, 'ready', `id:i lead_id:i template:t sent_at:ts opened:b clicked:b`],
  ['sales_goals', 'Quarterly goals by region', 'id', 36, 'ready', `id:i region_id:i quarter:t goal_kw:n`],
  ['competitor_quotes', 'Competing quotes customers shared', 'id', 402, 'ready', `id:i salescustomer_id:t competitor:t price:n system_size_kw:n`],
]);

const userMgmt = build('user_mgmt', [
  ['users', 'People who can sign in', 'id', 214, 'modeled', `id:i email:t full_name:t role:t workspace_id:i is_active:b last_login:ts created_date:ts`],
  ['workspaces', 'Tenants in Hub 360', 'id', 6, 'ready', `id:i workspace_name:t plan:t created_date:ts`],
  ['roles', 'Roles and permissions', 'id', 12, 'ready', `id:i role_name:t description:t is_system:b`],
  ['user_roles', 'Role assignments', 'id', 388, 'ready', `id:i user_id:i role_id:i granted_by:t granted_at:ts`],
  ['teams', 'User groups', 'id', 21, 'ready', `id:i team_name:t workspace_id:i`],
  ['team_members', 'Who is in which group', 'id', 260, 'ready', `id:i team_id:i user_id:i added_at:ts`],
  ['login_history', 'Sign-in events', 'event_id', 30210, 'no-key', `event_id:i user_id:i ip_address:t user_agent:t signed_in_at:ts success:b`],
  ['api_tokens', 'Integration tokens', 'id', 17, 'ready', `id:i name:t user_id:i scopes:t expires_at:ts`],
  ['user_preferences', 'Per-user settings', 'id', 214, 'ready', `id:i user_id:i theme:t timezone:t default_workspace_id:i`],
]);

export const sourceTables: SourceTable[] = [...ordersMgmt, ...salesMgmt, ...userMgmt];

/** The schemas a connection lets Hub 360 see (all three if none of them match, or it doesn't say) */
export function schemasSeen(allowed: string[] | null) {
  const picked = schemas.filter(s => !allowed || allowed.includes(s));
  return picked.length ? picked : schemas;
}

export function tablesIn(schema: SchemaName) {
  return sourceTables.filter((t) => t.schema === schema);
}

export function findTable(name: string) {
  return sourceTables.find((t) => t.name === name);
}
