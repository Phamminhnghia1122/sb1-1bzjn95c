/*
  # Finalize Time-Based Trial System v2

  ## Overview
  Complete the time-based trial system with proper function updates
*/

-- Add missing column
ALTER TABLE ml_bot_licenses ADD COLUMN IF NOT EXISTS live_trading_activated_at timestamptz;

-- Create index
CREATE INDEX IF NOT EXISTS idx_ml_bot_licenses_live_activated ON ml_bot_licenses(live_trading_activated_at);

-- Drop old triggers
DROP TRIGGER IF EXISTS trigger_create_trial_license ON bots;
DROP TRIGGER IF EXISTS trigger_monitor_first_win ON trades;
DROP TRIGGER IF EXISTS trigger_live_trading_activation ON bots;

-- Drop old functions to recreate them
DROP FUNCTION IF EXISTS get_trial_time_remaining(uuid);
DROP FUNCTION IF EXISTS check_ml_bot_access(uuid);
DROP FUNCTION IF EXISTS check_trial_expiration();
DROP FUNCTION IF EXISTS create_license_on_live_trading_activation();

-- Function: Create license when activating live trading
CREATE FUNCTION create_license_on_live_trading_activation()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.bot_mode = 'live_trading' 
     AND COALESCE(OLD.bot_mode, 'training') != 'live_trading'
     AND NEW.strategy_type = 'ml_powered' THEN
    
    IF NOT EXISTS (SELECT 1 FROM ml_bot_licenses WHERE bot_id = NEW.id) THEN
      INSERT INTO ml_bot_licenses (
        bot_id,
        user_id,
        license_type,
        status,
        live_trading_activated_at,
        trial_expires_at,
        payment_required,
        trial_first_win_completed
      ) VALUES (
        NEW.id,
        NEW.user_id,
        'trial',
        'trial_active',
        now(),
        now() + interval '3 days',
        false,
        false
      );

      INSERT INTO ml_bot_usage_logs (bot_id, user_id, action, details_json)
      VALUES (NEW.id, NEW.user_id, 'live_trading_activated', json_build_object(
        'bot_name', NEW.name,
        'trial_start', now(),
        'trial_expires', now() + interval '3 days'
      )::jsonb);

      INSERT INTO ml_bot_mode_history (bot_id, user_id, from_mode, to_mode, reason)
      VALUES (NEW.id, NEW.user_id, COALESCE(OLD.bot_mode, 'training'), NEW.bot_mode, 'User activated live trading');
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
CREATE TRIGGER trigger_live_trading_activation
  AFTER UPDATE OF bot_mode ON bots
  FOR EACH ROW
  WHEN (NEW.strategy_type = 'ml_powered')
  EXECUTE FUNCTION create_license_on_live_trading_activation();

-- Function: Check trial expiration
CREATE FUNCTION check_trial_expiration()
RETURNS void AS $$
BEGIN
  UPDATE bots
  SET status = 'paused', bot_mode = 'testing', updated_at = now()
  FROM ml_bot_licenses l
  WHERE bots.id = l.bot_id
    AND bots.strategy_type = 'ml_powered'
    AND bots.bot_mode = 'live_trading'
    AND bots.status = 'active'
    AND l.status = 'trial_active'
    AND l.trial_expires_at < now();

  UPDATE ml_bot_licenses
  SET status = 'trial_expired',
      payment_required = true,
      updated_at = now()
  WHERE status = 'trial_active'
    AND trial_expires_at < now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Check ML bot access
CREATE FUNCTION check_ml_bot_access(p_bot_id uuid)
RETURNS boolean AS $$
DECLARE
  bot_mode text;
  bot_strategy text;
  license_status text;
  trial_expires timestamptz;
BEGIN
  SELECT b.bot_mode, b.strategy_type
  INTO bot_mode, bot_strategy
  FROM bots b
  WHERE b.id = p_bot_id;

  IF bot_strategy != 'ml_powered' THEN
    RETURN true;
  END IF;

  IF bot_mode IN ('training', 'testing') THEN
    RETURN true;
  END IF;

  IF bot_mode = 'live_trading' THEN
    SELECT l.status, l.trial_expires_at
    INTO license_status, trial_expires
    FROM ml_bot_licenses l
    WHERE l.bot_id = p_bot_id
    ORDER BY l.created_at DESC
    LIMIT 1;

    IF NOT FOUND THEN
      RETURN false;
    END IF;

    IF license_status = 'paid_active' THEN
      RETURN true;
    END IF;

    IF license_status = 'trial_active' AND trial_expires > now() THEN
      RETURN true;
    END IF;

    RETURN false;
  END IF;

  RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get trial time remaining
CREATE FUNCTION get_trial_time_remaining(p_bot_id uuid)
RETURNS jsonb AS $$
DECLARE
  trial_expires timestamptz;
  license_stat text;
  bot_mode_val text;
BEGIN
  SELECT b.bot_mode INTO bot_mode_val FROM bots b WHERE b.id = p_bot_id;
  
  IF bot_mode_val != 'live_trading' THEN
    RETURN json_build_object('has_trial', false, 'mode', bot_mode_val)::jsonb;
  END IF;

  SELECT l.trial_expires_at, l.status
  INTO trial_expires, license_stat
  FROM ml_bot_licenses l
  WHERE l.bot_id = p_bot_id
  ORDER BY l.created_at DESC
  LIMIT 1;

  IF NOT FOUND OR license_stat != 'trial_active' THEN
    RETURN json_build_object('has_trial', false, 'mode', bot_mode_val)::jsonb;
  END IF;

  IF trial_expires < now() THEN
    RETURN json_build_object(
      'has_trial', true,
      'expired', true,
      'hours_remaining', 0,
      'days_remaining', 0,
      'expires_at', trial_expires,
      'mode', bot_mode_val
    )::jsonb;
  END IF;

  RETURN json_build_object(
    'has_trial', true,
    'expired', false,
    'hours_remaining', ROUND((EXTRACT(EPOCH FROM (trial_expires - now())) / 3600)::numeric, 2),
    'days_remaining', ROUND((EXTRACT(EPOCH FROM (trial_expires - now())) / 86400)::numeric, 2),
    'expires_at', trial_expires,
    'mode', bot_mode_val
  )::jsonb;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
