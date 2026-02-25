/*
  # Create Customer Complaints & Corrective Actions Module

  ## Overview
  Complete customer complaints management module with complaint registration, categorization,
  root cause analysis, corrective and preventive actions, and effectiveness review.

  ## New Tables

  ### 1. customer_complaints
  - `id` (uuid, primary key)
  - `complaint_number` (text) - Auto-generated complaint number
  - `customer_name` (text) - Name of customer
  - `customer_contact` (text) - Contact details
  - `complaint_date` (date) - Date complaint received
  - `complaint_category` (text) - product_quality, service, delivery, other
  - `complaint_description` (text) - Detailed description
  - `severity` (text) - low, medium, high, critical
  - `status` (text) - open, investigating, action_taken, closed, verified
  - `received_by` (uuid) - References profiles
  - `assigned_to` (uuid) - References profiles
  - `site` (text) - Site where complaint originated
  - `department` (text) - Department responsible
  - `attachment_url` (text) - Supporting documents
  - `attachment_name` (text)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  - `created_by` (uuid)
  - `modified_by` (uuid)

  ### 2. complaint_root_cause_analysis
  - `id` (uuid, primary key)
  - `complaint_id` (uuid) - References customer_complaints
  - `root_cause` (text) - Identified root cause
  - `analysis_method` (text) - 5Why, Fishbone, etc.
  - `analysis_details` (text) - Detailed analysis
  - `analyzed_by` (uuid) - References profiles
  - `analysis_date` (date)
  - `created_at` (timestamptz)

  ### 3. complaint_corrective_actions
  - `id` (uuid, primary key)
  - `complaint_id` (uuid) - References customer_complaints
  - `corrective_action` (text) - Corrective action description
  - `preventive_action` (text) - Preventive action description
  - `responsible_person_id` (uuid) - References profiles
  - `target_date` (date) - Target completion date
  - `completion_date` (date) - Actual completion date
  - `status` (text) - open, in_progress, completed, verified
  - `effectiveness_review` (text) - Effectiveness review notes
  - `review_date` (date) - Date of effectiveness review
  - `verified_by` (uuid) - References profiles
  - `verification_date` (date)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  - `created_by` (uuid)
  - `modified_by` (uuid)

  ## Security
  - Enable RLS on all tables
  - All authenticated users can view complaints
  - Managers and admins can create and update complaints
  - Assigned persons can update their assigned items
*/

-- Customer Complaints table
CREATE TABLE IF NOT EXISTS customer_complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_number text UNIQUE NOT NULL,
  customer_name text NOT NULL,
  customer_contact text,
  complaint_date date NOT NULL DEFAULT CURRENT_DATE,
  complaint_category text NOT NULL CHECK (complaint_category IN ('product_quality', 'service', 'delivery', 'documentation', 'other')),
  complaint_description text NOT NULL,
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'action_taken', 'closed', 'verified')),
  received_by uuid REFERENCES profiles(id) NOT NULL,
  assigned_to uuid REFERENCES profiles(id),
  site text,
  department text,
  attachment_url text,
  attachment_name text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id) NOT NULL,
  modified_by uuid REFERENCES profiles(id)
);

ALTER TABLE customer_complaints ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all complaints"
  ON customer_complaints FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create complaints"
  ON customer_complaints FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Assigned users and managers can update complaints"
  ON customer_complaints FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = assigned_to OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  )
  WITH CHECK (
    auth.uid() = assigned_to OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  );

-- Complaint Root Cause Analysis table
CREATE TABLE IF NOT EXISTS complaint_root_cause_analysis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid REFERENCES customer_complaints(id) ON DELETE CASCADE NOT NULL,
  root_cause text NOT NULL,
  analysis_method text CHECK (analysis_method IN ('5why', 'fishbone', 'pareto', 'fault_tree', 'other')),
  analysis_details text NOT NULL,
  analyzed_by uuid REFERENCES profiles(id) NOT NULL,
  analysis_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE complaint_root_cause_analysis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all root cause analyses"
  ON complaint_root_cause_analysis FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers can manage root cause analyses"
  ON complaint_root_cause_analysis FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  );

-- Complaint Corrective Actions table
CREATE TABLE IF NOT EXISTS complaint_corrective_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid REFERENCES customer_complaints(id) ON DELETE CASCADE NOT NULL,
  corrective_action text NOT NULL,
  preventive_action text,
  responsible_person_id uuid REFERENCES profiles(id) NOT NULL,
  target_date date NOT NULL,
  completion_date date,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'verified')),
  effectiveness_review text,
  review_date date,
  verified_by uuid REFERENCES profiles(id),
  verification_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id) NOT NULL,
  modified_by uuid REFERENCES profiles(id)
);

ALTER TABLE complaint_corrective_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all complaint corrective actions"
  ON complaint_corrective_actions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create complaint corrective actions"
  ON complaint_corrective_actions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Responsible person and managers can update actions"
  ON complaint_corrective_actions FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = responsible_person_id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  )
  WITH CHECK (
    auth.uid() = responsible_person_id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_complaints_status ON customer_complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON customer_complaints(complaint_category);
CREATE INDEX IF NOT EXISTS idx_complaints_date ON customer_complaints(complaint_date);
CREATE INDEX IF NOT EXISTS idx_complaints_assigned ON customer_complaints(assigned_to);
CREATE INDEX IF NOT EXISTS idx_rca_complaint ON complaint_root_cause_analysis(complaint_id);
CREATE INDEX IF NOT EXISTS idx_complaint_actions_complaint ON complaint_corrective_actions(complaint_id);
CREATE INDEX IF NOT EXISTS idx_complaint_actions_responsible ON complaint_corrective_actions(responsible_person_id);
CREATE INDEX IF NOT EXISTS idx_complaint_actions_status ON complaint_corrective_actions(status);