export type OpportunityType = "EVENT" | "INTERNSHIP" | "TRAINING" | "PROJECT";
export type ParticipationStatus =
  | "PENDING"
  | "REGISTERED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED";
export type AttendanceStatus = "PRESENT" | "ABSENT" | "EXCUSED";

export interface Opportunity {
  id: number;
  provider_id: number;
  opportunity_type: OpportunityType;
  title: string;
  description: string;
  category: string | null;
  location: string | null;
  tags: string[];
  starts_at: string | null;
  registration_deadline: string | null;
  requires_approval: boolean;
  is_published: boolean;
  created_at: string;
}

export interface Participation {
  id: number;
  student_id: number;
  opportunity_id: number;
  status: ParticipationStatus;
  attendance: AttendanceStatus | null;
  progress: number;
  certificate_reference: string | null;
  registered_at: string;
  updated_at: string;
  opportunity: Opportunity;
}

export interface ParticipantSummary {
  id: number;
  student_id: number;
  student_email: string;
  opportunity_id: number;
  opportunity_title: string;
  opportunity_type: OpportunityType;
  status: ParticipationStatus;
  attendance: AttendanceStatus | null;
  progress: number;
  certificate_reference: string | null;
  registered_at: string;
}

export interface NotificationPreferenceItem {
  notification_type: string;
  enabled: boolean;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  notification_type: string;
  link_type: string | null;
  link_id: number | null;
  read_at: string | null;
  created_at: string;
}

export interface Page<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
}

export interface NavigationResponse {
  role: string;
  items: { label: string; path: string }[];
}
