/*
  # Fix RLS Infinite Recursion Error on Profiles Table

  ## Problem
  The "Admins can view all user data" policy on the profiles table causes infinite recursion
  because it queries the profiles table itself to check admin role, creating a circular dependency.

  ## Solution
  1. Drop the problematic "Admins can view all user data" policy
  2. Keep the simple "Users can view own profile" policy for regular users
  3. Admin access to all profiles will be handled at the application level or through service role

  ## Changes
  - Remove circular RLS policy that references profiles table within profiles table policy
  - Maintain security by ensuring users can only view their own profiles by default
  - Admins will need to use service role key for administrative queries

  ## Security Notes
  - Users can still only view their own profile data
  - Admin functionality should use service role or edge functions with elevated permissions
  - This maintains data isolation while preventing infinite recursion
*/

-- Drop the problematic admin policy that causes infinite recursion
DROP POLICY IF EXISTS "Admins can view all user data" ON profiles;

-- The existing "Users can view own profile" policy is sufficient for regular users
-- Admin access should be handled through service role or edge functions
