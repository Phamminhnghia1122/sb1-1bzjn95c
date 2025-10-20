/*
  # Beta Testing System
  
  ## Overview
  System to manage beta testers who get early access to ML Bot before public launch.
  Admin can invite users, track their activity, and collect feedback.
  
  ## 1. New Tables
  
  ### `beta_testers`
  Users invited to beta test ML Bot
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles) - User in beta program
  - `invited_by` (uuid, references profiles) - Admin who invited
  - `invited_at` (timestamptz) - When invited
  - `activated_at` (timestamptz, nullable) - When user started using ML Bot
  - `status` (text) - invited, active, suspended, completed
  - `feedback_json` (jsonb) - Feedback from beta tester
  - `notes` (text) - Admin notes about this tester
  - `expires_at` (timestamptz, nullable) - When beta access expires
  
  ### `beta_test_activity`
  Track beta tester activity and usage
  - `id` (uuid, primary key)
  - `beta_tester_id` (uuid, references beta_testers)
  - `user_id` (uuid, references profiles)
  - `activity_type` (text) - created_bot, first_trade, feedback_submitted, etc
  - `details_json` (jsonb) - Activity details
  - `created_at` (timestamptz)
  
  ### `launch_checklist`
  Pre-launch checklist items to track readiness
  - `id` (uuid, primary key)
  - `category` (text) - technical, business, legal, marketing
  - `item_name` (text) - Name of checklist item
  - `description` (text) - What needs to be done
  - `is_required` (boolean) - Must complete before launch
  - `is_completed` (boolean) - Completion status
  - `completed_by` (uuid, references profiles) - Who completed it
  - `completed_at` (timestamptz, nullable) - When completed
  - `evidence_url` (text, nullable) - Link to proof/documentation
  - `sort_order` (integer) - Display order
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ## 2. Security
  - Enable RLS on all tables
  - Only admins can manage beta testers
  - Beta testers can view own status and submit feedback
  - Only admins can view/manage checklist
  
  ## 3. Default Checklist Items
  - Technical: Model trained with 65%+ win rate, Backtest passed 1000+ trades
  - Business: Pricing configured, Payment gateway tested
  - Legal: Terms updated, Privacy policy reviewed
  - Marketing: Landing page ready, Email templates created
  
  ## 4. Important Notes
  - Beta testers get access even when ml_bot_enabled = false
  - Beta testing enabled via system_settings.beta_testing_enabled flag
  - Activity tracking helps measure engagement and success
  - Checklist ensures nothing is forgotten before launch
*/

-- Create beta_testers table
CREATE TABLE IF NOT EXISTS beta_testers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  invited_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  invited_at timestamptz DEFAULT now(),
  activated_at timestamptz,
  status text DEFAULT 'invited' CHECK (status IN ('invited', 'active', 'suspended', 'completed')),
  feedback_json jsonb DEFAULT '{}'::jsonb,
  notes text,
  expires_at timestamptz,
  UNIQUE(user_id)
);

-- Create beta_test_activity table
CREATE TABLE IF NOT EXISTS beta_test_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  beta_tester_id uuid REFERENCES beta_testers(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  activity_type text NOT NULL,
  details_json jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create launch_checklist table
CREATE TABLE IF NOT EXISTS launch_checklist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('technical', 'business', 'legal', 'marketing', 'other')),
  item_name text NOT NULL,
  description text,
  is_required boolean DEFAULT true,
  is_completed boolean DEFAULT false,
  completed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  completed_at timestamptz,
  evidence_url text,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE beta_testers ENABLE ROW LEVEL SECURITY;
ALTER TABLE beta_test_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE launch_checklist ENABLE ROW LEVEL SECURITY;

-- RLS Policies for beta_testers
CREATE POLICY "Admins can view all beta testers"
  ON beta_testers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can manage beta testers"
  ON beta_testers FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Users can view own beta tester status"
  ON beta_testers FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Beta testers can update own feedback"
  ON beta_testers FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for beta_test_activity
CREATE POLICY "Admins can view all beta activity"
  ON beta_test_activity FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "System can insert beta activity"
  ON beta_test_activity FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- RLS Policies for launch_checklist
CREATE POLICY "Admins can view checklist"
  ON launch_checklist FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can manage checklist"
  ON launch_checklist FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

-- Insert default checklist items
INSERT INTO launch_checklist (category, item_name, description, is_required, sort_order) VALUES
  -- Technical items
  (
    'technical',
    'ML Models Trained',
    'At least one ML model trained with 65%+ win rate and 1000+ backtest trades',
    true,
    1
  ),
  (
    'technical',
    'Historical Data Sufficient',
    'Minimum 2 years of historical data fetched for major pairs',
    true,
    2
  ),
  (
    'technical',
    'Production Model Deployed',
    'At least one model set to production status and quality-checked',
    true,
    3
  ),
  (
    'technical',
    'MetaAPI Integration Tested',
    'MT5 connection tested and trades executing correctly',
    true,
    4
  ),
  (
    'technical',
    'Trial Payment System Tested',
    'Free trial and first-win payment trigger working correctly',
    true,
    5
  ),
  
  -- Business items
  (
    'business',
    'Pricing Plans Configured',
    'All pricing tiers set up with correct features and prices',
    true,
    10
  ),
  (
    'business',
    'Payment Gateway Integration',
    'Stripe/payment provider integrated and tested with test cards',
    true,
    11
  ),
  (
    'business',
    'Revenue Tracking Setup',
    'Analytics tracking conversions, revenue, and user metrics',
    false,
    12
  ),
  (
    'business',
    'Customer Support Ready',
    'Support email/chat system ready to handle inquiries',
    false,
    13
  ),
  
  -- Legal items
  (
    'legal',
    'Terms of Service Updated',
    'Terms updated to include ML Bot, trial system, and payment terms',
    true,
    20
  ),
  (
    'legal',
    'Privacy Policy Reviewed',
    'Privacy policy covers ML data usage and user information',
    true,
    21
  ),
  (
    'legal',
    'Risk Disclaimers Added',
    'Trading risks clearly disclosed, especially for AI-powered trading',
    true,
    22
  ),
  (
    'legal',
    'Refund Policy Defined',
    'Clear refund policy for trial users and paid subscribers',
    false,
    23
  ),
  
  -- Marketing items
  (
    'marketing',
    'Launch Announcement Ready',
    'Email template and announcement post prepared',
    false,
    30
  ),
  (
    'marketing',
    'Documentation Complete',
    'User guide and FAQ for ML Bot features',
    false,
    31
  ),
  (
    'marketing',
    'Demo Videos Created',
    'Tutorial videos showing how to use ML Bot',
    false,
    32
  ),
  (
    'marketing',
    'Social Media Posts Scheduled',
    'Launch posts ready for social media channels',
    false,
    33
  )
ON CONFLICT DO NOTHING;

-- Function to check if user is beta tester
CREATE OR REPLACE FUNCTION is_beta_tester(p_user_id uuid)
RETURNS boolean AS $$
DECLARE
  is_tester boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM beta_testers
    WHERE user_id = p_user_id
    AND status IN ('invited', 'active')
    AND (expires_at IS NULL OR expires_at > now())
  ) INTO is_tester;
  
  RETURN is_tester;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log beta activity
CREATE OR REPLACE FUNCTION log_beta_activity(
  p_user_id uuid,
  p_activity_type text,
  p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS void AS $$
DECLARE
  v_beta_tester_id uuid;
BEGIN
  -- Get beta tester id
  SELECT id INTO v_beta_tester_id
  FROM beta_testers
  WHERE user_id = p_user_id
  AND status IN ('invited', 'active');
  
  -- Only log if user is beta tester
  IF v_beta_tester_id IS NOT NULL THEN
    INSERT INTO beta_test_activity (
      beta_tester_id,
      user_id,
      activity_type,
      details_json
    ) VALUES (
      v_beta_tester_id,
      p_user_id,
      p_activity_type,
      p_details
    );
    
    -- Update activated_at if first activity
    UPDATE beta_testers
    SET activated_at = COALESCE(activated_at, now()),
        status = CASE WHEN status = 'invited' THEN 'active' ELSE status END
    WHERE id = v_beta_tester_id
    AND activated_at IS NULL;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get launch readiness percentage
CREATE OR REPLACE FUNCTION get_launch_readiness_percentage()
RETURNS integer AS $$
DECLARE
  total_required integer;
  completed_required integer;
  percentage integer;
BEGIN
  SELECT COUNT(*) INTO total_required
  FROM launch_checklist
  WHERE is_required = true;
  
  SELECT COUNT(*) INTO completed_required
  FROM launch_checklist
  WHERE is_required = true
  AND is_completed = true;
  
  IF total_required = 0 THEN
    RETURN 0;
  END IF;
  
  percentage := (completed_required * 100) / total_required;
  
  RETURN percentage;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update check_ml_bot_enabled_for_user to include beta tester check
CREATE OR REPLACE FUNCTION check_ml_bot_enabled_for_user(p_user_id uuid)
RETURNS boolean AS $$
DECLARE
  ml_enabled boolean;
  beta_enabled boolean;
  is_beta boolean;
  is_admin boolean;
BEGIN
  -- Get ml_bot_enabled flag
  SELECT (value::text)::boolean INTO ml_enabled
  FROM system_settings
  WHERE key = 'ml_bot_enabled';
  
  -- If ML Bot is globally enabled, allow everyone
  IF ml_enabled THEN
    RETURN true;
  END IF;
  
  -- Check if beta testing is enabled
  SELECT (value::text)::boolean INTO beta_enabled
  FROM system_settings
  WHERE key = 'beta_testing_enabled';
  
  -- If beta testing is not enabled, deny
  IF NOT beta_enabled THEN
    RETURN false;
  END IF;
  
  -- Check if user is admin
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = p_user_id
    AND role IN ('admin', 'super_admin')
  ) INTO is_admin;
  
  IF is_admin THEN
    RETURN true;
  END IF;
  
  -- Check if user is active beta tester
  SELECT is_beta_tester(p_user_id) INTO is_beta;
  
  RETURN is_beta;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_beta_testers_user_id ON beta_testers(user_id);
CREATE INDEX IF NOT EXISTS idx_beta_testers_status ON beta_testers(status);
CREATE INDEX IF NOT EXISTS idx_beta_test_activity_user_id ON beta_test_activity(user_id);
CREATE INDEX IF NOT EXISTS idx_beta_test_activity_created_at ON beta_test_activity(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_launch_checklist_category ON launch_checklist(category);
CREATE INDEX IF NOT EXISTS idx_launch_checklist_is_completed ON launch_checklist(is_completed);
