/*
  # ML Bot Launch Control System
  
  ## Overview
  Feature flags and control system to manage ML Bot launch and availability.
  Allows admin to enable/disable ML Bot features with granular control.
  
  ## 1. New Tables
  
  ### `system_settings`
  System-wide configuration and feature flags
  - `key` (text, primary key) - Setting identifier
  - `value` (jsonb) - Setting value (flexible structure)
  - `description` (text) - What this setting controls
  - `updated_by` (uuid, references profiles) - Admin who made change
  - `updated_at` (timestamptz) - When setting was updated
  - `created_at` (timestamptz)
  
  ### `launch_waitlist`
  Users waiting for ML Bot launch notification
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles, nullable) - Registered user
  - `email` (text) - Email for notification
  - `notified` (boolean) - Has been notified about launch
  - `notified_at` (timestamptz, nullable) - When notification was sent
  - `created_at` (timestamptz)
  
  ### `ml_quality_checks`
  Track model quality checks over time
  - `id` (uuid, primary key)
  - `model_id` (uuid, references ml_models)
  - `check_type` (text) - Type of check performed
  - `passed` (boolean) - Did it pass the check
  - `metrics_json` (jsonb) - Detailed metrics
  - `checked_by` (uuid, references profiles) - Admin who ran check
  - `created_at` (timestamptz)
  
  ## 2. Security
  - Enable RLS on all tables
  - Only admins can modify system_settings
  - Users can add themselves to waitlist
  - Only admins can view quality checks
  
  ## 3. Default Feature Flags
  - ml_bot_enabled: false (ML Bot disabled by default)
  - ml_bot_trial_enabled: true (Trial system ready but gated by ml_bot_enabled)
  - ml_bot_payment_required: false (For future paid-only mode)
  - beta_testing_enabled: false (Beta testing group feature)
  - ml_bot_quality_thresholds: JSON with min requirements
  - ml_bot_max_per_user: JSON with limits by tier
  - ml_bot_launch_message: JSON with i18n messages
  
  ## 4. Important Notes
  - When ml_bot_enabled = false, users cannot create ML bots
  - Trial system remains functional, just gated
  - Admin can toggle flags anytime via Admin dashboard
  - Quality checks ensure system readiness before launch
*/

-- Create system_settings table
CREATE TABLE IF NOT EXISTS system_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  description text,
  updated_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create launch_waitlist table
CREATE TABLE IF NOT EXISTS launch_waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  email text NOT NULL,
  notified boolean DEFAULT false,
  notified_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(email)
);

-- Create ml_quality_checks table
CREATE TABLE IF NOT EXISTS ml_quality_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id uuid REFERENCES ml_models(id) ON DELETE CASCADE,
  check_type text NOT NULL,
  passed boolean NOT NULL,
  metrics_json jsonb DEFAULT '{}'::jsonb,
  checked_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE launch_waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_quality_checks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for system_settings (admin only write, everyone read)
CREATE POLICY "Anyone can view system settings"
  ON system_settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admins can modify system settings"
  ON system_settings FOR ALL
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

-- RLS Policies for launch_waitlist
CREATE POLICY "Users can view own waitlist entry"
  ON launch_waitlist FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR email IN (
    SELECT email FROM auth.users WHERE id = auth.uid()
  ));

CREATE POLICY "Anyone can add to waitlist"
  ON launch_waitlist FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can view all waitlist"
  ON launch_waitlist FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can update waitlist"
  ON launch_waitlist FOR UPDATE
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

-- RLS Policies for ml_quality_checks (admin only)
CREATE POLICY "Admins can view quality checks"
  ON ml_quality_checks FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can insert quality checks"
  ON ml_quality_checks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

-- Insert default system settings
INSERT INTO system_settings (key, value, description) VALUES
  (
    'ml_bot_enabled',
    'false'::jsonb,
    'Master switch to enable/disable ML Bot feature for all users'
  ),
  (
    'ml_bot_trial_enabled',
    'true'::jsonb,
    'Enable trial system (free until first win) when ML Bot is enabled'
  ),
  (
    'ml_bot_payment_required',
    'false'::jsonb,
    'Require payment before allowing ML Bot creation (future feature)'
  ),
  (
    'beta_testing_enabled',
    'false'::jsonb,
    'Enable beta testing mode (allow specific users to access ML Bot before public launch)'
  ),
  (
    'ml_bot_quality_thresholds',
    '{"min_win_rate": 65, "min_sharpe_ratio": 1.5, "max_drawdown": 15, "min_profit_factor": 2.0, "min_backtest_trades": 1000, "min_data_years": 2}'::jsonb,
    'Quality thresholds that models must meet before production deployment'
  ),
  (
    'ml_bot_max_per_user',
    '{"free": 0, "pro": 2, "enterprise": 10}'::jsonb,
    'Maximum ML bots allowed per user by subscription tier'
  ),
  (
    'ml_bot_launch_message',
    '{"vi": "Đang nâng cấp hệ thống ML để đảm bảo hiệu suất tốt nhất. Sắp ra mắt!", "en": "ML system is being upgraded to ensure best performance. Coming soon!"}'::jsonb,
    'Message shown to users when ML Bot is not yet available'
  ),
  (
    'ml_bot_launch_readiness_score',
    '0'::jsonb,
    'Current readiness score (0-100) calculated from model quality and data availability'
  )
ON CONFLICT (key) DO NOTHING;

-- Function to check if ML Bot is enabled for a user
CREATE OR REPLACE FUNCTION check_ml_bot_enabled_for_user(p_user_id uuid)
RETURNS boolean AS $$
DECLARE
  ml_enabled boolean;
  beta_enabled boolean;
  is_beta_tester boolean;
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
  
  -- Check if user is in beta testers list
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = p_user_id
    AND (role IN ('admin', 'super_admin') OR subscription_tier IN ('pro', 'enterprise'))
  ) INTO is_beta_tester;
  
  RETURN is_beta_tester;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get ML Bot launch message
CREATE OR REPLACE FUNCTION get_ml_bot_launch_message(p_language text DEFAULT 'vi')
RETURNS text AS $$
DECLARE
  messages jsonb;
  message text;
BEGIN
  SELECT value INTO messages
  FROM system_settings
  WHERE key = 'ml_bot_launch_message';
  
  IF messages IS NULL THEN
    RETURN 'Coming soon!';
  END IF;
  
  message := messages->>p_language;
  
  IF message IS NULL THEN
    message := messages->>'vi';
  END IF;
  
  RETURN COALESCE(message, 'Coming soon!');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate ML system readiness score
CREATE OR REPLACE FUNCTION calculate_ml_readiness_score()
RETURNS integer AS $$
DECLARE
  production_models integer;
  models_passing_threshold integer;
  historical_data_sufficient boolean;
  readiness_score integer := 0;
BEGIN
  -- Count production models
  SELECT COUNT(*) INTO production_models
  FROM ml_models
  WHERE is_production = true;
  
  -- Count models passing quality threshold
  SELECT COUNT(*) INTO models_passing_threshold
  FROM ml_models
  WHERE quality_score >= 85 AND win_rate >= 65;
  
  -- Check historical data (placeholder - adjust based on your data structure)
  SELECT EXISTS (
    SELECT 1 FROM historical_data
    GROUP BY symbol, timeframe
    HAVING COUNT(*) >= 1000
  ) INTO historical_data_sufficient;
  
  -- Calculate score
  IF production_models >= 1 THEN
    readiness_score := readiness_score + 40;
  END IF;
  
  IF models_passing_threshold >= 1 THEN
    readiness_score := readiness_score + 30;
  END IF;
  
  IF historical_data_sufficient THEN
    readiness_score := readiness_score + 30;
  END IF;
  
  -- Update setting
  UPDATE system_settings
  SET value = to_jsonb(readiness_score),
      updated_at = now()
  WHERE key = 'ml_bot_launch_readiness_score';
  
  RETURN readiness_score;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_launch_waitlist_notified ON launch_waitlist(notified) WHERE notified = false;
CREATE INDEX IF NOT EXISTS idx_launch_waitlist_email ON launch_waitlist(email);
CREATE INDEX IF NOT EXISTS idx_ml_quality_checks_model_id ON ml_quality_checks(model_id);
CREATE INDEX IF NOT EXISTS idx_ml_quality_checks_created_at ON ml_quality_checks(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_settings_key ON system_settings(key);
