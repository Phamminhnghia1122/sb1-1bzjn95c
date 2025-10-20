/*
  # Set First User as Admin

  ## Overview
  Sets the first registered user as admin for system management

  ## Changes
  - Update first user's role to 'admin'
*/

-- Set first user as admin
UPDATE profiles
SET role = 'admin'
WHERE id = 'a08ea52c-e003-46e2-b589-7e4fae127ca1';
