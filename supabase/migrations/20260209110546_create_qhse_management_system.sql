/*
  # QHSE Management System Database Schema
  
  ## Overview
  Complete database schema for Quality, Health, Safety, and Environment Management System
  for Marina Facilities Management LLC.
  
  ## New Tables
  
  ### 1. profiles
  - `id` (uuid, references auth.users)
  - `email` (text)
  - `full_name` (text)
  - `role` (text) - admin, manager, employee
  - `department` (text)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ### 2. incidents
  - `id` (uuid, primary key)
  - `title` (text)
  - `description` (text)
  - `incident_type` (text) - safety, environmental, quality, health
  - `severity` (text) - low, medium, high, critical
  - `status` (text) - open, investigating, resolved, closed
  - `location` (text)
  - `date_occurred` (timestamptz)
  - `reported_by` (uuid, references profiles)
  - `assigned_to` (uuid, references profiles)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ### 3. risk_assessments
  - `id` (uuid, primary key)
  - `title` (text)
  - `description` (text)
  - `area` (text)
  - `hazard_type` (text)
  - `likelihood` (integer) - 1-5 scale
  - `consequence` (integer) - 1-5 scale
  - `risk_level` (integer) - calculated: likelihood × consequence
  - `control_measures` (text)
  - `status` (text) - draft, active, archived
  - `assessed_by` (uuid, references profiles)
  - `review_date` (date)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ### 4. audits
  - `id` (uuid, primary key)
  - `title` (text)
  - `audit_type` (text) - internal, external, compliance
  - `area` (text)
  - `scheduled_date` (date)
  - `completed_date` (date)
  - `status` (text) - scheduled, in_progress, completed, overdue
  - `auditor_id` (uuid, references profiles)
  - `findings` (text)
  - `score` (integer)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ### 5. training_records
  - `id` (uuid, primary key)
  - `employee_id` (uuid, references profiles)
  - `training_name` (text)
  - `training_type` (text) - safety, quality, environmental, health
  - `completed_date` (date)
  - `expiry_date` (date)
  - `status` (text) - valid, expiring_soon, expired
  - `certificate_url` (text)
  - `trainer` (text)
  - `created_at` (timestamptz)
  
  ### 6. documents
  - `id` (uuid, primary key)
  - `title` (text)
  - `category` (text) - policy, procedure, guideline, form
  - `document_type` (text) - safety, quality, environmental, health
  - `version` (text)
  - `file_url` (text)
  - `uploaded_by` (uuid, references profiles)
  - `status` (text) - draft, active, archived
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ### 7. action_items
  - `id` (uuid, primary key)
  - `title` (text)
  - `description` (text)
  - `priority` (text) - low, medium, high, critical
  - `status` (text) - open, in_progress, completed, overdue
  - `due_date` (date)
  - `assigned_to` (uuid, references profiles)
  - `related_to_type` (text) - incident, audit, risk_assessment
  - `related_to_id` (uuid)
  - `created_by` (uuid, references profiles)
  - `completed_date` (date)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ### 8. equipment
  - `id` (uuid, primary key)
  - `name` (text)
  - `equipment_type` (text)
  - `serial_number` (text)
  - `location` (text)
  - `status` (text) - operational, maintenance, out_of_service
  - `last_inspection_date` (date)
  - `next_inspection_date` (date)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ## Security
  - Enable RLS on all tables
  - Authenticated users can read all data
  - Only admins and managers can modify most records
  - Users can create incidents and view their own training records
*/

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'employee' CHECK (role IN ('admin', 'manager', 'employee')),
  department text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can insert profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Incidents table
CREATE TABLE IF NOT EXISTS incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  incident_type text NOT NULL CHECK (incident_type IN ('safety', 'environmental', 'quality', 'health')),
  severity text NOT NULL DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'closed')),
  location text NOT NULL,
  date_occurred timestamptz NOT NULL,
  reported_by uuid REFERENCES profiles(id) NOT NULL,
  assigned_to uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all incidents"
  ON incidents FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create incidents"
  ON incidents FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reported_by);

CREATE POLICY "Admins and managers can update incidents"
  ON incidents FOR UPDATE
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

-- Risk Assessments table
CREATE TABLE IF NOT EXISTS risk_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  area text NOT NULL,
  hazard_type text NOT NULL,
  likelihood integer NOT NULL CHECK (likelihood >= 1 AND likelihood <= 5),
  consequence integer NOT NULL CHECK (consequence >= 1 AND consequence <= 5),
  risk_level integer GENERATED ALWAYS AS (likelihood * consequence) STORED,
  control_measures text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'archived')),
  assessed_by uuid REFERENCES profiles(id) NOT NULL,
  review_date date NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE risk_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view active risk assessments"
  ON risk_assessments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers and admins can insert risk assessments"
  ON risk_assessments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Managers and admins can update risk assessments"
  ON risk_assessments FOR UPDATE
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

-- Audits table
CREATE TABLE IF NOT EXISTS audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  audit_type text NOT NULL CHECK (audit_type IN ('internal', 'external', 'compliance')),
  area text NOT NULL,
  scheduled_date date NOT NULL,
  completed_date date,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'overdue')),
  auditor_id uuid REFERENCES profiles(id) NOT NULL,
  findings text,
  score integer CHECK (score >= 0 AND score <= 100),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE audits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all audits"
  ON audits FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers and admins can manage audits"
  ON audits FOR ALL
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

-- Training Records table
CREATE TABLE IF NOT EXISTS training_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES profiles(id) NOT NULL,
  training_name text NOT NULL,
  training_type text NOT NULL CHECK (training_type IN ('safety', 'quality', 'environmental', 'health')),
  completed_date date NOT NULL,
  expiry_date date,
  status text NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'expiring_soon', 'expired')),
  certificate_url text,
  trainer text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE training_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all training records"
  ON training_records FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers and admins can manage training records"
  ON training_records FOR ALL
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

-- Documents table
CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL CHECK (category IN ('policy', 'procedure', 'guideline', 'form')),
  document_type text NOT NULL CHECK (document_type IN ('safety', 'quality', 'environmental', 'health', 'general')),
  version text NOT NULL DEFAULT '1.0',
  file_url text,
  uploaded_by uuid REFERENCES profiles(id) NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'archived')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view active documents"
  ON documents FOR SELECT
  TO authenticated
  USING (status = 'active' OR uploaded_by = auth.uid());

CREATE POLICY "Managers and admins can manage documents"
  ON documents FOR ALL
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

-- Action Items table
CREATE TABLE IF NOT EXISTS action_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'overdue')),
  due_date date NOT NULL,
  assigned_to uuid REFERENCES profiles(id) NOT NULL,
  related_to_type text CHECK (related_to_type IN ('incident', 'audit', 'risk_assessment')),
  related_to_id uuid,
  created_by uuid REFERENCES profiles(id) NOT NULL,
  completed_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE action_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all action items"
  ON action_items FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create action items"
  ON action_items FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their assigned action items"
  ON action_items FOR UPDATE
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

-- Equipment table
CREATE TABLE IF NOT EXISTS equipment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  equipment_type text NOT NULL,
  serial_number text UNIQUE,
  location text NOT NULL,
  status text NOT NULL DEFAULT 'operational' CHECK (status IN ('operational', 'maintenance', 'out_of_service')),
  last_inspection_date date,
  next_inspection_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE equipment ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all equipment"
  ON equipment FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers and admins can manage equipment"
  ON equipment FOR ALL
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

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_severity ON incidents(severity);
CREATE INDEX IF NOT EXISTS idx_incidents_reported_by ON incidents(reported_by);
CREATE INDEX IF NOT EXISTS idx_risk_assessments_status ON risk_assessments(status);
CREATE INDEX IF NOT EXISTS idx_audits_status ON audits(status);
CREATE INDEX IF NOT EXISTS idx_training_employee ON training_records(employee_id);
CREATE INDEX IF NOT EXISTS idx_action_items_assigned ON action_items(assigned_to);
CREATE INDEX IF NOT EXISTS idx_action_items_status ON action_items(status);