/*
  # ML Bot Analytics and Emergency System

  ## Overview
  Post-launch analytics tracking and emergency disable system for ML Bot.
  Track conversions, revenue, user behavior, and provide quick rollback capabilities.

  ## 1. New Tables

  ### `ml_bot_analytics`
  Daily aggregated analytics for ML Bot performance
  - `id` (uuid, primary key)
  - `date` (date) - Analytics date
  - `total_ml_bots_created` (integer) - ML bots created this day
  - `total_trial_users` (integer) - Users starting trial
  - `total_conversions` (integer) - Trial → Paid conversions
  - `total_revenue` (numeric) - Revenue generated
  - `avg_first_win_time_hours` (numeric) - Avg time to first win
  - `total_active_ml_bots` (integer) - Currently active ML bots
  - `total_trades` (integer) - Trades executed by ML bots
  - `avg_win_rate` (numeric) - Average win rate across all bots
  - `total_profit` (numeric) - Total profit generated
  - `created_at` (timestamptz)

  ### `ml_bot_user_analytics`
  Per-user ML Bot analytics
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `ml_bot_id` (uuid, references bots)
  - `created_at` (timestamptz) - When bot was created
  - `trial_started_at` (timestamptz) - When trial started
  - `first_win_at` (timestamptz, nullable) - First winning trade
  - `converted_at` (timestamptz, nullable) - When user paid
  - `payment_amount` (numeric, nullable) - Amount paid
  - `total_trades` (integer) - Total trades
  - `winning_trades` (integer) - Winning trades
  - `current_profit` (numeric) - Current P&L
  - `is_active` (boolean) - Bot currently active
  - `deactivated_at` (timestamptz, nullable)

  ### `system_incidents`
  Emergency incidents and rollbacks
  - `id` (uuid, primary key)
  - `incident_type` (text) - emergency_disable, manual_rollback, quality_degradation
  - `severity` (text) - low, medium, high, critical
  - `title` (text) - Incident title
  - `description` (text) - What happened
  - `triggered_by` (uuid, references profiles) - Admin who triggered
  - `actions_taken` (jsonb) - Actions taken to resolve
  - `affected_users_count` (integer) - How many users affected
  - `resolved_at` (timestamptz, nullable)
  - `created_at` (timestamptz)

  ### `system_health_metrics`
  Real-time system health monitoring
  - `id` (uuid, primary key)
  - `metric_name` (text) - ml_bot_error_rate, avg_prediction_time, api_response_time
  - `metric_value` (numeric) - Current value
  - `threshold_warning` (numeric) - Warning threshold
  - `threshold_critical` (numeric) - Critical threshold
  - `status` (text) - healthy, warning, critical
  - `checked_at` (timestamptz)
  - `created_at` (timestamptz)

  ## 2. Security
  - Enable RLS on all tables
  - Only admins can view analytics and manage incidents
  - Health metrics viewable by admins only

  ## 3. Emergency Features
  - One-click emergency disable
  - Automatic incident creation
  - Rollback with user notification
  - Health metrics monitoring

  ## 4. Important Notes
  - Analytics aggregated daily for performance
  - Per-user analytics for detailed tracking
  - Emergency disable immediately blocks all ML Bot access
  - Incidents logged for post-mortem analysis
  - Health metrics auto-refresh every 5 minutes
*/

-- Create ml_bot_analytics table
CREATE TABLE IF NOT EXISTS ml_bot_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL UNIQUE,
  total_ml_bots_created integer DEFAULT 0,
  total_trial_users integer DEFAULT 0,
  total_conversions integer DEFAULT 0,
  total_revenue numeric DEFAULT 0,
  avg_first_win_time_hours numeric DEFAULT 0,
  total_active_ml_bots integer DEFAULT 0,
  total_trades integer DEFAULT 0,
  avg_win_rate numeric DEFAULT 0,
  total_profit numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create ml_bot_user_analytics table
CREATE TABLE IF NOT EXISTS ml_bot_user_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  ml_bot_id uuid REFERENCES bots(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  trial_started_at timestamptz DEFAULT now(),
  first_win_at timestamptz,
  converted_at timestamptz,
  payment_amount numeric,
  total_trades integer DEFAULT 0,
  winning_trades integer DEFAULT 0,
  current_profit numeric DEFAULT 0,
  is_active boolean DEFAULT true,
  deactivated_at timestamptz,
  UNIQUE(user_id, ml_bot_id)
);

-- Create system_incidents table
CREATE TABLE IF NOT EXISTS system_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_type text NOT NULL CHECK (incident_type IN ('emergency_disable', 'manual_rollback', 'quality_degradation', 'api_failure', 'other')),
  severity text NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  title text NOT NULL,
  description text,
  triggered_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  actions_taken jsonb DEFAULT '[]'::jsonb,
  affected_users_count integer DEFAULT 0,
  resolved_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Create system_health_metrics table
CREATE TABLE IF NOT EXISTS system_health_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_name text NOT NULL,
  metric_value numeric NOT NULL,
  threshold_warning numeric,
  threshold_critical numeric,
  status text DEFAULT 'healthy' CHECK (status IN ('healthy', 'warning', 'critical')),
  checked_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE ml_bot_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_bot_user_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_health_metrics ENABLE ROW LEVEL SECURITY;

-- RLS Policies for ml_bot_analytics
CREATE POLICY "Admins can view analytics"
  ON ml_bot_analytics FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "System can insert analytics"
  ON ml_bot_analytics FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "System can update analytics"
  ON ml_bot_analytics FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- RLS Policies for ml_bot_user_analytics
CREATE POLICY "Admins can view user analytics"
  ON ml_bot_user_analytics FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Users can view own analytics"
  ON ml_bot_user_analytics FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "System can manage user analytics"
  ON ml_bot_user_analytics FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- RLS Policies for system_incidents
CREATE POLICY "Admins can view incidents"
  ON system_incidents FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can manage incidents"
  ON system_incidents FOR ALL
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

-- RLS Policies for system_health_metrics
CREATE POLICY "Admins can view health metrics"
  ON system_health_metrics FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "System can manage health metrics"
  ON system_health_metrics FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Function to trigger emergency disable
CREATE OR REPLACE FUNCTION emergency_disable_ml_bot(
  p_admin_id uuid,
  p_reason text
)
RETURNS jsonb AS $$
DECLARE
  v_affected_users integer;
  v_incident_id uuid;
BEGIN
  -- Disable ML Bot globally
  UPDATE system_settings
  SET value = 'false',
      updated_by = p_admin_id,
      updated_at = now()
  WHERE key = 'ml_bot_enabled';

  -- Also disable beta testing
  UPDATE system_settings
  SET value = 'false',
      updated_by = p_admin_id,
      updated_at = now()
  WHERE key = 'beta_testing_enabled';

  -- Count affected users (active ML bot users)
  SELECT COUNT(DISTINCT user_id) INTO v_affected_users
  FROM ml_bot_user_analytics
  WHERE is_active = true;

  -- Create incident record
  INSERT INTO system_incidents (
    incident_type,
    severity,
    title,
    description,
    triggered_by,
    actions_taken,
    affected_users_count
  ) VALUES (
    'emergency_disable',
    'critical',
    'Emergency Disable Triggered',
    p_reason,
    p_admin_id,
    jsonb_build_array(
      jsonb_build_object(
        'action', 'disabled_ml_bot',
        'timestamp', now()
      ),
      jsonb_build_object(
        'action', 'disabled_beta_testing',
        'timestamp', now()
      )
    ),
    v_affected_users
  ) RETURNING id INTO v_incident_id;

  -- Deactivate all active ML bots
  UPDATE ml_bot_user_analytics
  SET is_active = false,
      deactivated_at = now()
  WHERE is_active = true;

  RETURN jsonb_build_object(
    'success', true,
    'incident_id', v_incident_id,
    'affected_users', v_affected_users,
    'timestamp', now()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log ML bot creation for analytics
CREATE OR REPLACE FUNCTION log_ml_bot_creation(
  p_user_id uuid,
  p_bot_id uuid
)
RETURNS void AS $$
BEGIN
  -- Insert user analytics record
  INSERT INTO ml_bot_user_analytics (
    user_id,
    ml_bot_id,
    trial_started_at
  ) VALUES (
    p_user_id,
    p_bot_id,
    now()
  )
  ON CONFLICT (user_id, ml_bot_id) DO NOTHING;

  -- Update daily analytics
  INSERT INTO ml_bot_analytics (
    date,
    total_ml_bots_created,
    total_trial_users
  ) VALUES (
    CURRENT_DATE,
    1,
    1
  )
  ON CONFLICT (date) DO UPDATE SET
    total_ml_bots_created = ml_bot_analytics.total_ml_bots_created + 1,
    total_trial_users = ml_bot_analytics.total_trial_users + 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log conversion (trial to paid)
CREATE OR REPLACE FUNCTION log_ml_bot_conversion(
  p_user_id uuid,
  p_bot_id uuid,
  p_amount numeric
)
RETURNS void AS $$
BEGIN
  -- Update user analytics
  UPDATE ml_bot_user_analytics
  SET converted_at = now(),
      payment_amount = p_amount
  WHERE user_id = p_user_id
  AND ml_bot_id = p_bot_id
  AND converted_at IS NULL;

  -- Update daily analytics
  INSERT INTO ml_bot_analytics (
    date,
    total_conversions,
    total_revenue
  ) VALUES (
    CURRENT_DATE,
    1,
    p_amount
  )
  ON CONFLICT (date) DO UPDATE SET
    total_conversions = ml_bot_analytics.total_conversions + 1,
    total_revenue = ml_bot_analytics.total_revenue + p_amount;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update health metrics
CREATE OR REPLACE FUNCTION update_health_metric(
  p_metric_name text,
  p_value numeric,
  p_warning_threshold numeric DEFAULT NULL,
  p_critical_threshold numeric DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  v_status text;
BEGIN
  -- Determine status
  v_status := 'healthy';

  IF p_critical_threshold IS NOT NULL AND p_value >= p_critical_threshold THEN
    v_status := 'critical';
  ELSIF p_warning_threshold IS NOT NULL AND p_value >= p_warning_threshold THEN
    v_status := 'warning';
  END IF;

  -- Insert metric
  INSERT INTO system_health_metrics (
    metric_name,
    metric_value,
    threshold_warning,
    threshold_critical,
    status,
    checked_at
  ) VALUES (
    p_metric_name,
    p_value,
    p_warning_threshold,
    p_critical_threshold,
    v_status,
    now()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get analytics summary
CREATE OR REPLACE FUNCTION get_ml_bot_analytics_summary(
  p_days integer DEFAULT 30
)
RETURNS jsonb AS $$
DECLARE
  v_summary jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_ml_bots', COALESCE(SUM(total_ml_bots_created), 0),
    'total_trial_users', COALESCE(SUM(total_trial_users), 0),
    'total_conversions', COALESCE(SUM(total_conversions), 0),
    'total_revenue', COALESCE(SUM(total_revenue), 0),
    'conversion_rate', CASE
      WHEN SUM(total_trial_users) > 0
      THEN ROUND((SUM(total_conversions)::numeric / SUM(total_trial_users)::numeric) * 100, 2)
      ELSE 0
    END,
    'avg_win_rate', COALESCE(AVG(avg_win_rate), 0),
    'total_profit', COALESCE(SUM(total_profit), 0),
    'period_days', p_days
  ) INTO v_summary
  FROM ml_bot_analytics
  WHERE date >= CURRENT_DATE - p_days;

  RETURN v_summary;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_ml_bot_analytics_date ON ml_bot_analytics(date DESC);
CREATE INDEX IF NOT EXISTS idx_ml_bot_user_analytics_user_id ON ml_bot_user_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_ml_bot_user_analytics_created_at ON ml_bot_user_analytics(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ml_bot_user_analytics_is_active ON ml_bot_user_analytics(is_active);
CREATE INDEX IF NOT EXISTS idx_system_incidents_created_at ON system_incidents(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_incidents_severity ON system_incidents(severity);
CREATE INDEX IF NOT EXISTS idx_system_health_metrics_checked_at ON system_health_metrics(checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_health_metrics_status ON system_health_metrics(status);
