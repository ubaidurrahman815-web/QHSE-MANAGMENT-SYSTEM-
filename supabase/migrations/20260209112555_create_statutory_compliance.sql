/*
  # Create Statutory Compliance Module
  
  ## Overview
  Adds statutory compliance tracking with certificate attachment support
  
  ## New Tables
  
  ### statutory_compliance
  - `id` (uuid, primary key)
  - `certificate_name` (text) - Name of the certificate/compliance item
  - `certificate_number` (text) - Certificate/license number
  - `issuing_authority` (text) - Organization that issued certificate
  - `issue_date` (date) - Date certificate was issued
  - `expiry_date` (date) - Expiration date
  - `status` (text) - valid, expiring_soon, expired
  - `category` (text) - license, permit, certificate, registration
  - `responsible_person_id` (uuid, references profiles)
  - `certificate_file_url` (text) - URL to certificate PDF/image
  - `certificate_file_name` (text) - Original filename
  - `notes` (text) - Additional notes
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ## Security
  - Enable RLS on statutory_compliance table
  - All authenticated users can view compliance records
  - Only admins and managers can create/update records
*/

CREATE TABLE IF NOT EXISTS statutory_compliance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_name text NOT NULL,
  certificate_number text,
  issuing_authority text NOT NULL,
  issue_date date NOT NULL,
  expiry_date date NOT NULL,
  status text NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'expiring_soon', 'expired')),
  category text NOT NULL CHECK (category IN ('license', 'permit', 'certificate', 'registration', 'insurance', 'other')),
  responsible_person_id uuid REFERENCES profiles(id),
  certificate_file_url text,
  certificate_file_name text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE statutory_compliance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all compliance records"
  ON statutory_compliance FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers and admins can manage compliance records"
  ON statutory_compliance FOR ALL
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

CREATE INDEX IF NOT EXISTS idx_compliance_status ON statutory_compliance(status);
CREATE INDEX IF NOT EXISTS idx_compliance_expiry ON statutory_compliance(expiry_date);