import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'manager' | 'employee';
  department: string | null;
  created_at: string;
  updated_at: string;
};

export type Incident = {
  id: string;
  title: string;
  description: string;
  incident_type: 'near_miss' | 'first_aid_injury' | 'medical_treatment_injury' | 'lost_time_injury' | 'fatality' | 'property_damage' | 'environmental_incident' | 'fire_explosion' | 'unsafe_act' | 'unsafe_condition';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'resolved' | 'closed';
  location: string;
  date_occurred: string;
  reported_by: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
};

export type RiskAssessment = {
  id: string;
  title: string;
  description: string;
  area: string;
  hazard_type: string;
  likelihood: number;
  consequence: number;
  risk_level: number;
  control_measures: string;
  status: 'draft' | 'active' | 'archived';
  assessed_by: string;
  review_date: string;
  created_at: string;
  updated_at: string;
};

export type Audit = {
  id: string;
  title: string;
  audit_type: 'internal' | 'external' | 'compliance';
  area: string;
  scheduled_date: string;
  completed_date: string | null;
  status: 'scheduled' | 'in_progress' | 'completed' | 'overdue';
  auditor_id: string;
  findings: string | null;
  score: number | null;
  created_at: string;
  updated_at: string;
};

export type TrainingRecord = {
  id: string;
  employee_id: string;
  training_name: string;
  training_type: 'safety' | 'quality' | 'environmental' | 'health';
  completed_date: string;
  expiry_date: string | null;
  status: 'valid' | 'expiring_soon' | 'expired';
  certificate_url: string | null;
  trainer: string | null;
  created_at: string;
};

export type ActionItem = {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'completed' | 'overdue';
  due_date: string;
  assigned_to: string;
  related_to_type: 'incident' | 'audit' | 'risk_assessment' | null;
  related_to_id: string | null;
  created_by: string;
  completed_date: string | null;
  created_at: string;
  updated_at: string;
};

export type StatutoryCompliance = {
  id: string;
  certificate_name: string;
  certificate_number: string | null;
  issuing_authority: string;
  issue_date: string;
  expiry_date: string;
  status: 'valid' | 'expiring_soon' | 'expired';
  category: 'license' | 'permit' | 'certificate' | 'registration' | 'insurance' | 'other';
  responsible_person_id: string | null;
  certificate_file_url: string | null;
  certificate_file_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type SiteInspection = {
  id: string;
  inspection_title: string;
  inspection_type: 'safety' | 'quality' | 'environmental' | 'housekeeping' | 'general';
  site: string;
  department: string;
  inspection_date: string;
  inspector_id: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'closed';
  overall_score: number | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;
  modified_by: string | null;
};

export type InspectionChecklistItem = {
  id: string;
  inspection_id: string;
  checkpoint: string;
  requirement: string | null;
  observation: string | null;
  status: 'conformance' | 'non_conformance' | 'not_applicable';
  photo_url: string | null;
  photo_name: string | null;
  remarks: string | null;
  created_at: string;
};

export type InspectionNonConformance = {
  id: string;
  inspection_id: string;
  checklist_item_id: string | null;
  nc_number: string;
  description: string;
  severity: 'minor' | 'major' | 'critical';
  identified_date: string;
  status: 'open' | 'in_progress' | 'closed' | 'verified';
  created_at: string;
  updated_at: string;
};

export type InspectionCAPA = {
  id: string;
  non_conformance_id: string;
  corrective_action: string;
  preventive_action: string | null;
  root_cause: string;
  responsible_person_id: string;
  target_date: string;
  completion_date: string | null;
  status: 'open' | 'in_progress' | 'completed' | 'verified';
  effectiveness_review: string | null;
  verified_by: string | null;
  verified_date: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;
  modified_by: string | null;
};

export type CustomerComplaint = {
  id: string;
  complaint_number: string;
  customer_name: string;
  customer_contact: string | null;
  complaint_date: string;
  complaint_category: 'product_quality' | 'service' | 'delivery' | 'documentation' | 'other';
  complaint_description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'action_taken' | 'closed' | 'verified';
  received_by: string;
  assigned_to: string | null;
  site: string | null;
  department: string | null;
  attachment_url: string | null;
  attachment_name: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;
  modified_by: string | null;
};

export type ComplaintRootCauseAnalysis = {
  id: string;
  complaint_id: string;
  root_cause: string;
  analysis_method: '5why' | 'fishbone' | 'pareto' | 'fault_tree' | 'other' | null;
  analysis_details: string;
  analyzed_by: string;
  analysis_date: string;
  created_at: string;
};

export type ComplaintCorrectiveAction = {
  id: string;
  complaint_id: string;
  corrective_action: string;
  preventive_action: string | null;
  responsible_person_id: string;
  target_date: string;
  completion_date: string | null;
  status: 'open' | 'in_progress' | 'completed' | 'verified';
  effectiveness_review: string | null;
  review_date: string | null;
  verified_by: string | null;
  verification_date: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;
  modified_by: string | null;
};

export type Employee = {
  id: string;
  employee_number: string;
  profile_id: string | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  designation: string;
  department: string;
  site: string;
  employment_type: 'permanent' | 'contract' | 'temporary' | 'intern';
  date_of_joining: string;
  date_of_leaving: string | null;
  status: 'active' | 'inactive' | 'on_leave' | 'terminated';
  reporting_manager_id: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  blood_group: string | null;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  modified_by: string | null;
};

export type EmployeeCertification = {
  id: string;
  employee_id: string;
  certification_name: string;
  certification_type: 'safety' | 'technical' | 'professional' | 'trade' | 'other';
  issuing_authority: string;
  issue_date: string;
  expiry_date: string | null;
  status: 'valid' | 'expiring_soon' | 'expired';
  certificate_number: string | null;
  certificate_url: string | null;
  certificate_name: string | null;
  created_at: string;
  updated_at: string;
};

export type Document = {
  id: string;
  title: string;
  category: 'policy' | 'procedure' | 'guideline' | 'form';
  document_type: 'safety' | 'quality' | 'environmental' | 'health' | 'general';
  version: string;
  file_url: string | null;
  uploaded_by: string;
  status: 'draft' | 'active' | 'archived';
  created_at: string;
  updated_at: string;
};
