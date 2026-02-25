/*
  # Create Site Inspection Module

  ## Overview
  Complete site inspection module with checklist, photo attachments, non-conformance tracking,
  and CAPA (Corrective and Preventive Action) management.

  ## New Tables

  ### 1. site_inspections
  - `id` (uuid, primary key)
  - `inspection_title` (text) - Title of the inspection
  - `inspection_type` (text) - safety, quality, environmental, housekeeping
  - `site` (text) - Site/location being inspected
  - `department` (text) - Department responsible
  - `inspection_date` (date) - Date of inspection
  - `inspector_id` (uuid) - References profiles
  - `status` (text) - scheduled, in_progress, completed, closed
  - `overall_score` (integer) - Overall inspection score percentage
  - `remarks` (text) - General remarks
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  - `created_by` (uuid) - References profiles
  - `modified_by` (uuid) - References profiles

  ### 2. inspection_checklist_items
  - `id` (uuid, primary key)
  - `inspection_id` (uuid) - References site_inspections
  - `checkpoint` (text) - Checkpoint description
  - `requirement` (text) - Requirement or standard
  - `observation` (text) - Inspector's observation
  - `status` (text) - conformance, non_conformance, not_applicable
  - `photo_url` (text) - Photo attachment URL
  - `photo_name` (text) - Photo filename
  - `remarks` (text)
  - `created_at` (timestamptz)

  ### 3. inspection_non_conformances
  - `id` (uuid, primary key)
  - `inspection_id` (uuid) - References site_inspections
  - `checklist_item_id` (uuid) - References inspection_checklist_items
  - `nc_number` (text) - Non-conformance number (auto-generated)
  - `description` (text) - NC description
  - `severity` (text) - minor, major, critical
  - `identified_date` (date)
  - `status` (text) - open, in_progress, closed, verified
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 4. inspection_capa
  - `id` (uuid, primary key)
  - `non_conformance_id` (uuid) - References inspection_non_conformances
  - `corrective_action` (text) - Corrective action description
  - `preventive_action` (text) - Preventive action description
  - `root_cause` (text) - Root cause analysis
  - `responsible_person_id` (uuid) - References profiles
  - `target_date` (date) - Target completion date
  - `completion_date` (date) - Actual completion date
  - `status` (text) - open, in_progress, completed, verified
  - `effectiveness_review` (text) - Effectiveness review notes
  - `verified_by` (uuid) - References profiles
  - `verified_date` (date)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  - `created_by` (uuid)
  - `modified_by` (uuid)

  ## Security
  - Enable RLS on all tables
  - All authenticated users can view inspections
  - Managers and admins can create and update inspections
  - Assigned inspectors can update their inspections
*/

-- Site Inspections table
CREATE TABLE IF NOT EXISTS site_inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_title text NOT NULL,
  inspection_type text NOT NULL CHECK (inspection_type IN ('safety', 'quality', 'environmental', 'housekeeping', 'general')),
  site text NOT NULL,
  department text NOT NULL,
  inspection_date date NOT NULL,
  inspector_id uuid REFERENCES profiles(id) NOT NULL,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'closed')),
  overall_score integer CHECK (overall_score >= 0 AND overall_score <= 100),
  remarks text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id) NOT NULL,
  modified_by uuid REFERENCES profiles(id)
);

ALTER TABLE site_inspections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all inspections"
  ON site_inspections FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create inspections"
  ON site_inspections FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Inspectors and managers can update inspections"
  ON site_inspections FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = inspector_id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  )
  WITH CHECK (
    auth.uid() = inspector_id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  );

-- Inspection Checklist Items table
CREATE TABLE IF NOT EXISTS inspection_checklist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid REFERENCES site_inspections(id) ON DELETE CASCADE NOT NULL,
  checkpoint text NOT NULL,
  requirement text,
  observation text,
  status text NOT NULL DEFAULT 'conformance' CHECK (status IN ('conformance', 'non_conformance', 'not_applicable')),
  photo_url text,
  photo_name text,
  remarks text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE inspection_checklist_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all checklist items"
  ON inspection_checklist_items FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can manage checklist items for their inspections"
  ON inspection_checklist_items FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM site_inspections
      WHERE site_inspections.id = inspection_checklist_items.inspection_id
      AND (site_inspections.inspector_id = auth.uid() OR
           EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'manager')))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM site_inspections
      WHERE site_inspections.id = inspection_checklist_items.inspection_id
      AND (site_inspections.inspector_id = auth.uid() OR
           EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'manager')))
    )
  );

-- Inspection Non-Conformances table
CREATE TABLE IF NOT EXISTS inspection_non_conformances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid REFERENCES site_inspections(id) ON DELETE CASCADE NOT NULL,
  checklist_item_id uuid REFERENCES inspection_checklist_items(id) ON DELETE SET NULL,
  nc_number text UNIQUE NOT NULL,
  description text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('minor', 'major', 'critical')),
  identified_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'closed', 'verified')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE inspection_non_conformances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all non-conformances"
  ON inspection_non_conformances FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers can manage non-conformances"
  ON inspection_non_conformances FOR ALL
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

-- Inspection CAPA table
CREATE TABLE IF NOT EXISTS inspection_capa (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  non_conformance_id uuid REFERENCES inspection_non_conformances(id) ON DELETE CASCADE NOT NULL,
  corrective_action text NOT NULL,
  preventive_action text,
  root_cause text NOT NULL,
  responsible_person_id uuid REFERENCES profiles(id) NOT NULL,
  target_date date NOT NULL,
  completion_date date,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'verified')),
  effectiveness_review text,
  verified_by uuid REFERENCES profiles(id),
  verified_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id) NOT NULL,
  modified_by uuid REFERENCES profiles(id)
);

ALTER TABLE inspection_capa ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all CAPA"
  ON inspection_capa FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create CAPA"
  ON inspection_capa FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Responsible person and managers can update CAPA"
  ON inspection_capa FOR UPDATE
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
CREATE INDEX IF NOT EXISTS idx_site_inspections_status ON site_inspections(status);
CREATE INDEX IF NOT EXISTS idx_site_inspections_date ON site_inspections(inspection_date);
CREATE INDEX IF NOT EXISTS idx_site_inspections_inspector ON site_inspections(inspector_id);
CREATE INDEX IF NOT EXISTS idx_checklist_items_inspection ON inspection_checklist_items(inspection_id);
CREATE INDEX IF NOT EXISTS idx_non_conformances_inspection ON inspection_non_conformances(inspection_id);
CREATE INDEX IF NOT EXISTS idx_non_conformances_status ON inspection_non_conformances(status);
CREATE INDEX IF NOT EXISTS idx_capa_non_conformance ON inspection_capa(non_conformance_id);
CREATE INDEX IF NOT EXISTS idx_capa_responsible ON inspection_capa(responsible_person_id);
CREATE INDEX IF NOT EXISTS idx_capa_status ON inspection_capa(status);