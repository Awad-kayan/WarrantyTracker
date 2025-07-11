export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export interface StatusCount {
  status: string;
  count: number;
  description: string;
}

export interface ActivityItem {
  type: string;
  description: string;
  timestamp: string;
  user: string;
  [key: string]: any;
}

export const DEVICE_STATUSES = {
  under_review: "Under Review",
  repair_in_progress: "Repair In Progress",
  repaired_ready: "Repaired - Ready",
  sent_to_agent: "Sent to Agent",
  awaiting_replacement: "Awaiting Replacement",
  replaced_ready: "Replaced - Ready",
  delivered_to_customer: "Delivered to Customer",
} as const;

export const WARRANTY_STATUSES = {
  under_warranty: "Under Warranty",
  warranty_expired: "Warranty Expired",
  extended_warranty: "Extended Warranty",
} as const;

export const USER_ROLES = {
  admin: "Admin",
  technician: "Technician",
  support: "Support",
} as const;
