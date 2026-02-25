/*
  # Update Incident Types
  
  ## Changes
  - Drop old incident_type constraint on incidents table
  - Add new constraint with 10 specific incident types as requested:
    1. Near Miss
    2. First Aid Injury
    3. Medical Treatment Injury
    4. Lost Time Injury (LTI)
    5. Fatality
    6. Property Damage
    7. Environmental Incident
    8. Fire / Explosion
    9. Unsafe Act
    10. Unsafe Condition
  
  ## Security
  - No changes to RLS policies
*/

-- Drop the old constraint
ALTER TABLE incidents DROP CONSTRAINT IF EXISTS incidents_incident_type_check;

-- Add new constraint with updated incident types
ALTER TABLE incidents ADD CONSTRAINT incidents_incident_type_check 
  CHECK (incident_type IN (
    'near_miss',
    'first_aid_injury',
    'medical_treatment_injury',
    'lost_time_injury',
    'fatality',
    'property_damage',
    'environmental_incident',
    'fire_explosion',
    'unsafe_act',
    'unsafe_condition'
  ));