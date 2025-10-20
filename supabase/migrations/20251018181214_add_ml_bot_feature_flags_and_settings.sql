/*
  # ML Bot Feature Flags and System Settings

  ## Overview
  Add system-wide feature flags to control ML Bot availability and internal testing capabilities.

  ## 1. New Tables
  
  ### `system_settings`
  Global system configuration and feature flags
  - `key` (text, primary key) - Setting identifier
  - `value` (jsonb) - Setting value with flexible JSON structure
  - `description` (text) - Human-readable description
  - `updated_by` (uuid) - Admin who last updated
  - `updated_at` (timestamptz) - Last update timestamp
  
  ## 2. Schema Updates
  
  ### `profiles` table additions
  - `is_beta_tester` (boolean) - Flag for beta testing access
  - `beta_tester_since` (timestamptz) - When user became beta tester
  
  ### `bots` table additions
  - `is_test_bot` (boolean) - Flag for internal testing bots
  - `ml_model_version` (text) - Track which ML model version is used
  
  ### `ml_models` table additions
  - `is_production` (boolean) - Flag for production-ready models
  - `quality_score` (numeric) - Overall quality score (0-100)
  - `meets_threshold` (boolean) - Whether model meets launch thresholds
  
  ## 3. Security
  - Enable RLS on system_settings table
  - Only super_admin can modify system settings
  - All users can read settings (for feature checks)
  
  ## 4. Default Settings
  - ML Bot feature disabled by default
  - Quality thresholds for production launch
  - Beta testing mode enabled
*/

-- Create system_settings table
CREATE TABLE IF NOT EXISTS system_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  description text,
  updated_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at timestamptz DEFAULT now()
);

-- Add beta tester columns to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'is_beta_tester'
  ) THEN
    ALTER TABLE profiles ADD COLUMN is_beta_tester boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'beta_tester_since'
  ) THEN
    ALTER TABLE profiles ADD COLUMN beta_tester_since timestamptz;
  END IF;
END $$;

-- Add test bot and model version columns to bots
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bots' AND column_name = 'is_test_bot'
  ) THEN
    ALTER TABLE bots ADD COLUMN is_test_bot boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bots' AND column_name = 'ml_model_version'
  ) THEN
    ALTER TABLE bots ADD COLUMN ml_model_version text;
  END IF;
END $$;

-- Add production and quality columns to ml_models
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ml_models' AND column_name = 'is_production'
  ) THEN
    ALTER TABLE ml_models ADD COLUMN is_production boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ml_models' AND column_name = 'quality_score'
  ) THEN
    ALTER TABLE ml_models ADD COLUMN quality_score numeric DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ml_models' AND column_name = 'meets_threshold'
  ) THEN
    ALTER TABLE ml_models ADD COLUMN meets_threshold boolean DEFAULT false;
  END IF;
END $$;

-- Enable RLS on system_settings
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- Policy: All authenticated users can read settings
CREATE POLICY "Users can read system settings"
  ON system_settings
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Only super_admin can update settings
CREATE POLICY "Super admins can update system settings"
  ON system_settings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'super_admin'
    )
  );

-- Policy: Only super_admin can insert settings
CREATE POLICY "Super admins can insert system settings"
  ON system_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'super_admin'
    )
  );

-- Policy: Only super_admin can delete settings
CREATE POLICY "Super admins can delete system settings"
  ON system_settings
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'super_admin'
    )
  );

-- Insert default system settings
INSERT INTO system_settings (key, value, description, updated_at)
VALUES
  (
    'ml_bot_enabled',
    'false'::jsonb,
    'Global flag to enable/disable ML bot creation for public users',
    now()
  ),
  (
    'ml_bot_quality_thresholds',
    '{
      "min_win_rate": 65,
      "min_sharpe_ratio": 1.5,
      "max_drawdown": 15,
      "min_profit_factor": 2.0,
      "min_backtest_trades": 1000,
      "min_data_years": 2
    }'::jsonb,
    'Quality thresholds that ML models must meet before public launch',
    now()
  ),
  (
    'beta_testing_enabled',
    'true'::jsonb,
    'Allow beta testers to create ML bots even when ml_bot_enabled is false',
    now()
  ),
  (
    'ml_bot_max_per_user',
    '{"free": 0, "pro": 2, "enterprise": 10}'::jsonb,
    'Maximum number of ML bots allowed per subscription tier',
    now()
  ),
  (
    'ml_bot_launch_message',
    '{
      "vi": "Đang nâng cấp hệ thống ML để đảm bảo hiệu suất tốt nhất. Sắp ra mắt!",
      "en": "ML system is being upgraded to ensure best performance. Coming soon!"
    }'::jsonb,
    'Message to show users when ML bots are disabled',
    now()
  )
ON CONFLICT (key) DO NOTHING;

-- Create function to check if ML bots are enabled for a user
CREATE OR REPLACE FUNCTION check_ml_bot_access_for_user(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_ml_enabled boolean;
  v_beta_testing_enabled boolean;
  v_is_beta_tester boolean;
  v_is_admin boolean;
BEGIN
  -- Get system settings
  SELECT (value::text)::boolean INTO v_ml_enabled
  FROM system_settings
  WHERE key = 'ml_bot_enabled';

  SELECT (value::text)::boolean INTO v_beta_testing_enabled
  FROM system_settings
  WHERE key = 'beta_testing_enabled';

  -- Check if user is beta tester or admin
  SELECT 
    COALESCE(is_beta_tester, false),
    role IN ('admin', 'super_admin')
  INTO v_is_beta_tester, v_is_admin
  FROM profiles
  WHERE id = p_user_id;

  -- Return true if:
  -- 1. ML bots globally enabled, OR
  -- 2. User is admin, OR
  -- 3. Beta testing enabled AND user is beta tester
  RETURN v_ml_enabled 
    OR v_is_admin 
    OR (v_beta_testing_enabled AND v_is_beta_tester);
END;
$$;

-- Create function to calculate model quality score
CREATE OR REPLACE FUNCTION calculate_model_quality_score(p_model_id uuid)
RETURNS numeric
LANGUAGE plpgsql
AS $$
DECLARE
  v_model RECORD;
  v_thresholds jsonb;
  v_score numeric := 0;
  v_weight numeric := 100.0 / 6.0; -- 6 metrics
BEGIN
  -- Get model data
  SELECT * INTO v_model
  FROM ml_models
  WHERE id = p_model_id;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  -- Get thresholds
  SELECT value INTO v_thresholds
  FROM system_settings
  WHERE key = 'ml_bot_quality_thresholds';

  -- Calculate score based on each metric
  -- Win rate
  IF v_model.win_rate >= (v_thresholds->>'min_win_rate')::numeric THEN
    v_score := v_score + v_weight;
  ELSE
    v_score := v_score + (v_weight * v_model.win_rate / (v_thresholds->>'min_win_rate')::numeric);
  END IF;

  -- Sharpe ratio
  IF v_model.sharpe_ratio >= (v_thresholds->>'min_sharpe_ratio')::numeric THEN
    v_score := v_score + v_weight;
  ELSE
    v_score := v_score + (v_weight * v_model.sharpe_ratio / (v_thresholds->>'min_sharpe_ratio')::numeric);
  END IF;

  -- Max drawdown (inverted - lower is better)
  IF v_model.max_drawdown <= (v_thresholds->>'max_drawdown')::numeric THEN
    v_score := v_score + v_weight;
  ELSE
    v_score := v_score + (v_weight * (v_thresholds->>'max_drawdown')::numeric / v_model.max_drawdown);
  END IF;

  -- Profit factor
  IF v_model.profit_factor >= (v_thresholds->>'min_profit_factor')::numeric THEN
    v_score := v_score + v_weight;
  ELSE
    v_score := v_score + (v_weight * v_model.profit_factor / (v_thresholds->>'min_profit_factor')::numeric);
  END IF;

  -- Accuracy
  IF v_model.accuracy >= 60 THEN
    v_score := v_score + v_weight;
  ELSE
    v_score := v_score + (v_weight * v_model.accuracy / 60);
  END IF;

  -- F1 score
  IF v_model.f1_score >= 0.65 THEN
    v_score := v_score + v_weight;
  ELSE
    v_score := v_score + (v_weight * v_model.f1_score / 0.65);
  END IF;

  RETURN LEAST(v_score, 100); -- Cap at 100
END;
$$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_beta_tester ON profiles(is_beta_tester) WHERE is_beta_tester = true;
CREATE INDEX IF NOT EXISTS idx_bots_test_bot ON bots(is_test_bot) WHERE is_test_bot = true;
CREATE INDEX IF NOT EXISTS idx_bots_ml_model_version ON bots(ml_model_version) WHERE ml_model_version IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ml_models_production ON ml_models(is_production) WHERE is_production = true;
CREATE INDEX IF NOT EXISTS idx_ml_models_quality ON ml_models(quality_score DESC, meets_threshold);
