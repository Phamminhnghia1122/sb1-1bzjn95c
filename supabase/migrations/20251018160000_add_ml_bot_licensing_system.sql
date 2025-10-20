/*
  # ML Bot Licensing & Monetization System

  ## Overview
  Complete licensing system for ML-Powered bots with trial mechanism,
  payment tracking, and subscription management.

  ## 1. New Tables

  ### `ml_bot_licenses`
  License tracking for ML-powered bots with trial and paid status
  - `id` (uuid, primary key)
  - `bot_id` (uuid, references bots) - The ML bot
  - `user_id` (uuid, references profiles) - Bot owner
  - `license_type` (text) - 'trial', 'monthly', 'yearly', 'lifetime'
  - `status` (text) - 'trial_active', 'trial_expired', 'paid_active', 'paid_expired', 'cancelled'
  - `trial_first_win_completed` (boolean) - Has first winning trade happened?
  - `trial_winning_trade_id` (uuid, nullable) - Reference to the winning trade
  - `trial_completed_at` (timestamptz, nullable) - When trial ended
  - `payment_required` (boolean) - Is payment needed to continue?
  - `paid_at` (timestamptz, nullable) - When license was purchased
  - `expires_at` (timestamptz, nullable) - Expiry date for subscriptions
  - `price_paid` (numeric, nullable) - Amount paid
  - `payment_method` (text, nullable) - Payment method used
  - `auto_renew` (boolean) - Auto-renewal enabled?
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `ml_bot_pricing`
  Pricing plans for ML bot licenses
  - `id` (uuid, primary key)
  - `plan_name` (text) - 'monthly', 'yearly', 'lifetime'
  - `display_name` (text) - Human-readable name
  - `price` (numeric) - Price in USD
  - `billing_cycle` (text) - 'month', 'year', 'once'
  - `features_json` (jsonb) - List of features included
  - `is_active` (boolean) - Is this plan available?
  - `discount_percent` (numeric) - Discount percentage
  - `sort_order` (integer) - Display order
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `ml_bot_payments`
  Payment transaction records
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `license_id` (uuid, references ml_bot_licenses)
  - `amount` (numeric) - Payment amount
  - `currency` (text) - Currency code
  - `payment_method` (text) - 'stripe', 'paypal', 'crypto'
  - `payment_provider_id` (text) - External transaction ID
  - `status` (text) - 'pending', 'completed', 'failed', 'refunded'
  - `payment_date` (timestamptz) - When payment was made
  - `metadata_json` (jsonb) - Additional payment data
  - `created_at` (timestamptz)

  ### `ml_bot_usage_logs`
  Usage tracking for analytics and debugging
  - `id` (uuid, primary key)
  - `bot_id` (uuid, references bots)
  - `user_id` (uuid, references profiles)
  - `action` (text) - Action type
  - `details_json` (jsonb) - Action details
  - `created_at` (timestamptz)

  ## 2. Security
  - Enable RLS on all tables
  - Users can only access their own licenses and payments
  - Usage logs accessible by owner only
  - Admin role for management access

  ## 3. Triggers & Functions
  - Auto-create trial license when ML bot is created
  - Monitor first winning trade and update license
  - Auto-pause bot when trial expires
  - Calculate license expiry dates

  ## 4. Important Notes
  - Trial allows unlimited predictions but bot pauses after first winning trade
  - Payment required modal shows pricing and upgrade options
  - Subscriptions auto-renew unless cancelled
  - Lifetime licenses never expire
*/

-- Create ml_bot_licenses table
CREATE TABLE IF NOT EXISTS ml_bot_licenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id uuid NOT NULL REFERENCES bots(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  license_type text NOT NULL DEFAULT 'trial' CHECK (license_type IN ('trial', 'monthly', 'yearly', 'lifetime')),
  status text NOT NULL DEFAULT 'trial_active' CHECK (status IN ('trial_active', 'trial_expired', 'paid_active', 'paid_expired', 'cancelled')),
  trial_first_win_completed boolean DEFAULT false,
  trial_winning_trade_id uuid REFERENCES trades(id) ON DELETE SET NULL,
  trial_completed_at timestamptz,
  payment_required boolean DEFAULT false,
  paid_at timestamptz,
  expires_at timestamptz,
  price_paid numeric,
  payment_method text,
  auto_renew boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create ml_bot_pricing table
CREATE TABLE IF NOT EXISTS ml_bot_pricing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_name text NOT NULL UNIQUE,
  display_name text NOT NULL,
  price numeric NOT NULL,
  billing_cycle text NOT NULL CHECK (billing_cycle IN ('month', 'year', 'once')),
  features_json jsonb DEFAULT '[]'::jsonb,
  is_active boolean DEFAULT true,
  discount_percent numeric DEFAULT 0,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create ml_bot_payments table
CREATE TABLE IF NOT EXISTS ml_bot_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  license_id uuid NOT NULL REFERENCES ml_bot_licenses(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  currency text DEFAULT 'USD',
  payment_method text NOT NULL,
  payment_provider_id text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  payment_date timestamptz DEFAULT now(),
  metadata_json jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create ml_bot_usage_logs table
CREATE TABLE IF NOT EXISTS ml_bot_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id uuid NOT NULL REFERENCES bots(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  action text NOT NULL,
  details_json jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE ml_bot_licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_bot_pricing ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_bot_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_bot_usage_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for ml_bot_licenses
CREATE POLICY "Users can view own licenses"
  ON ml_bot_licenses FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own licenses"
  ON ml_bot_licenses FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own licenses"
  ON ml_bot_licenses FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for ml_bot_pricing (public read)
CREATE POLICY "Anyone can view active pricing plans"
  ON ml_bot_pricing FOR SELECT
  TO authenticated
  USING (is_active = true);

-- RLS Policies for ml_bot_payments
CREATE POLICY "Users can view own payments"
  ON ml_bot_payments FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own payments"
  ON ml_bot_payments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for ml_bot_usage_logs
CREATE POLICY "Users can view own usage logs"
  ON ml_bot_usage_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own usage logs"
  ON ml_bot_usage_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Function to auto-create trial license for new ML bots
CREATE OR REPLACE FUNCTION create_trial_license_for_ml_bot()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.strategy_type = 'ml_powered' THEN
    INSERT INTO ml_bot_licenses (bot_id, user_id, license_type, status)
    VALUES (NEW.id, NEW.user_id, 'trial', 'trial_active');

    INSERT INTO ml_bot_usage_logs (bot_id, user_id, action, details_json)
    VALUES (NEW.id, NEW.user_id, 'trial_started', json_build_object('bot_name', NEW.name)::jsonb);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create trial license
DROP TRIGGER IF EXISTS trigger_create_trial_license ON bots;
CREATE TRIGGER trigger_create_trial_license
  AFTER INSERT ON bots
  FOR EACH ROW
  EXECUTE FUNCTION create_trial_license_for_ml_bot();

-- Function to monitor first winning trade
CREATE OR REPLACE FUNCTION monitor_ml_bot_first_win()
RETURNS TRIGGER AS $$
DECLARE
  bot_strategy text;
  license_record RECORD;
BEGIN
  IF NEW.status = 'closed' AND NEW.profit > 0 THEN
    SELECT strategy_type INTO bot_strategy FROM bots WHERE id = NEW.bot_id;

    IF bot_strategy = 'ml_powered' THEN
      SELECT * INTO license_record
      FROM ml_bot_licenses
      WHERE bot_id = NEW.bot_id
        AND status = 'trial_active'
        AND trial_first_win_completed = false
      LIMIT 1;

      IF FOUND THEN
        UPDATE ml_bot_licenses
        SET
          trial_first_win_completed = true,
          trial_winning_trade_id = NEW.id,
          trial_completed_at = now(),
          status = 'trial_expired',
          payment_required = true,
          updated_at = now()
        WHERE id = license_record.id;

        UPDATE bots
        SET status = 'paused'
        WHERE id = NEW.bot_id;

        INSERT INTO ml_bot_usage_logs (bot_id, user_id, action, details_json)
        SELECT NEW.bot_id, b.user_id, 'trial_completed',
               json_build_object('trade_id', NEW.id, 'profit', NEW.profit)::jsonb
        FROM bots b WHERE b.id = NEW.bot_id;

        INSERT INTO alerts (user_id, bot_id, trade_id, alert_type, title, message, severity)
        SELECT b.user_id, NEW.bot_id, NEW.id, 'bot_stopped',
               'ML Bot Trial Completed!',
               'Congratulations! Your ML bot made its first winning trade (+$' || NEW.profit || '). Upgrade to continue unlimited trading.',
               'warning'
        FROM bots b WHERE b.id = NEW.bot_id;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to monitor first winning trade
DROP TRIGGER IF EXISTS trigger_monitor_first_win ON trades;
CREATE TRIGGER trigger_monitor_first_win
  AFTER UPDATE ON trades
  FOR EACH ROW
  EXECUTE FUNCTION monitor_ml_bot_first_win();

-- Function to check ML bot access
CREATE OR REPLACE FUNCTION check_ml_bot_access(p_bot_id uuid)
RETURNS boolean AS $$
DECLARE
  license_status text;
  payment_req boolean;
BEGIN
  SELECT l.status, l.payment_required
  INTO license_status, payment_req
  FROM ml_bot_licenses l
  WHERE l.bot_id = p_bot_id
  ORDER BY l.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN true;
  END IF;

  IF license_status IN ('paid_active', 'trial_active') THEN
    RETURN true;
  END IF;

  IF payment_req = true THEN
    RETURN false;
  END IF;

  RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Insert default pricing plans
INSERT INTO ml_bot_pricing (plan_name, display_name, price, billing_cycle, features_json, sort_order) VALUES
  ('monthly', 'Monthly Pro', 79, 'month',
   '["Unlimited ML predictions", "All AI models", "Real-time trading", "Priority support", "Advanced analytics"]'::jsonb, 1),
  ('yearly', 'Yearly Pro', 599, 'year',
   '["Unlimited ML predictions", "All AI models", "Real-time trading", "Priority support", "Advanced analytics", "Save 37%", "Early access to new models"]'::jsonb, 2),
  ('lifetime', 'Lifetime Access', 1299, 'once',
   '["Unlimited ML predictions", "All AI models", "Real-time trading", "VIP support", "Advanced analytics", "All future updates", "Forever access", "Beta features"]'::jsonb, 3)
ON CONFLICT (plan_name) DO NOTHING;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_ml_bot_licenses_bot_id ON ml_bot_licenses(bot_id);
CREATE INDEX IF NOT EXISTS idx_ml_bot_licenses_user_id ON ml_bot_licenses(user_id);
CREATE INDEX IF NOT EXISTS idx_ml_bot_licenses_status ON ml_bot_licenses(status);
CREATE INDEX IF NOT EXISTS idx_ml_bot_payments_user_id ON ml_bot_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_ml_bot_payments_license_id ON ml_bot_payments(license_id);
CREATE INDEX IF NOT EXISTS idx_ml_bot_usage_logs_bot_id ON ml_bot_usage_logs(bot_id);
CREATE INDEX IF NOT EXISTS idx_ml_bot_usage_logs_created_at ON ml_bot_usage_logs(created_at DESC);
