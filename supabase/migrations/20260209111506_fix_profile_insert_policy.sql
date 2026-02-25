/*
  # Fix Profile Insert Policy
  
  ## Changes
  - Drop the restrictive admin-only insert policy on profiles
  - Add new policy that allows users to insert their own profile during signup
  
  ## Security
  - Users can only insert a profile with their own auth.uid()
  - This allows the signup process to work correctly
*/

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;

-- Create new policy that allows users to create their own profile
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);