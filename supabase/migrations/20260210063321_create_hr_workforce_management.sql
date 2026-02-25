/*
  # Create HR & Workforce Management Module

  ## Overview
  Comprehensive HR and workforce management with employee master records, department and site
  assignments, training and certification linkage, and workforce summary reports.

  ## New Tables

  ### 1. employees
  - `id` (uuid, primary key)
  - `employee_number` (text) - Unique employee ID
  - `profile_id` (uuid) - References profiles (optional, for system users)
  - `full_name` (text) - Employee full name
  - `email` (text) - Email address
  - `phone` (text) - Contact number
  - `designation` (text) - Job title
  - `department` (text) - Department
  - `site` (text) - Work site/location
  - `employment_type` (text) - permanent, contract, temporary
  - `date_of_joining` (date) - Joining date
  - `date_of_leaving` (date) - Leaving date (if applicable)
  - `status` (text) - active, inactive, on_leave, terminated
  - `reporting_manager_id` (uuid) - References employees
  - `emergency_contact_name` (text)
  - `emergency_contact_phone` (text)
  - `blood_group` (text)
  - `photo_url` (text) - Employee photo
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  - `created_by` (uuid)
  - `modified_by` (uuid)

  ### 2. employee_certifications
  - `id` (uuid, primary key)
  - `employee_id` (uuid) - References employees
  - `certification_name` (text) - Name of certification
  - `certification_type` (text) - safety, technical, professional, trade
  - `issuing_authority` (text) - Organization that issued
  - `issue_date` (date) - Date issued
  - `expiry_date` (date) - Expiration date
  - `status` (text) - valid, expiring_soon, expired
  - `certificate_number` (text) - Certificate number
  - `certificate_url` (text) - Certificate document
  - `certificate_name` (text) - Filename
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 3. employee_training_matrix
  - `id` (uuid, primary key)
  - `employee_id` (uuid) - References employees
  - `training_record_id` (uuid) - References training_records
  - `competency_level` (text) - beginner, intermediate, advanced, expert
  - `trainer_comments` (text)
  - `created_at` (timestamptz)

  ## Security
  - Enable RLS on all tables
  - All authenticated users can view employee information
  - Only HR, admins, and managers can create/update employee records
*/

-- Employees table
CREATE TABLE IF NOT EXISTS employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_number text UNIQUE NOT NULL,
  profile_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  email text,
  phone text,
  designation text NOT NULL,
  department text NOT NULL,
  site text NOT NULL,
  employment_type text NOT NULL DEFAULT 'permanent' CHECK (employment_type IN ('permanent', 'contract', 'temporary', 'intern')),
  date_of_joining date NOT NULL,
  date_of_leaving date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'on_leave', 'terminated')),
  reporting_manager_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  emergency_contact_name text,
  emergency_contact_phone text,
  blood_group text CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  photo_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id),
  modified_by uuid REFERENCES profiles(id)
);

ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all employees"
  ON employees FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers and admins can manage employees"
  ON employees FOR ALL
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

-- Employee Certifications table
CREATE TABLE IF NOT EXISTS employee_certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  certification_name text NOT NULL,
  certification_type text NOT NULL CHECK (certification_type IN ('safety', 'technical', 'professional', 'trade', 'other')),
  issuing_authority text NOT NULL,
  issue_date date NOT NULL,
  expiry_date date,
  status text NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'expiring_soon', 'expired')),
  certificate_number text,
  certificate_url text,
  certificate_name text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE employee_certifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all certifications"
  ON employee_certifications FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers and admins can manage certifications"
  ON employee_certifications FOR ALL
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

-- Employee Training Matrix table
CREATE TABLE IF NOT EXISTS employee_training_matrix (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  training_record_id uuid REFERENCES training_records(id) ON DELETE CASCADE NOT NULL,
  competency_level text CHECK (competency_level IN ('beginner', 'intermediate', 'advanced', 'expert')),
  trainer_comments text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(employee_id, training_record_id)
);

ALTER TABLE employee_training_matrix ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view training matrix"
  ON employee_training_matrix FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers and admins can manage training matrix"
  ON employee_training_matrix FOR ALL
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status);
CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department);
CREATE INDEX IF NOT EXISTS idx_employees_site ON employees(site);
CREATE INDEX IF NOT EXISTS idx_employees_profile ON employees(profile_id);
CREATE INDEX IF NOT EXISTS idx_employee_certifications_employee ON employee_certifications(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_certifications_status ON employee_certifications(status);
CREATE INDEX IF NOT EXISTS idx_training_matrix_employee ON employee_training_matrix(employee_id);
CREATE INDEX IF NOT EXISTS idx_training_matrix_training ON employee_training_matrix(training_record_id);