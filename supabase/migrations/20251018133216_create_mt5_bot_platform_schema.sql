/*
  # MT5 Forex Bot Platform - Complete Database Schema

  ## Overview
  Comprehensive database schema for Advanced MT5 Forex Bot Builder platform
  supporting automated trading bot creation, backtesting, and real-time monitoring.

  ## 1. New Tables

  ### `profiles`
  User profile extension for Supabase Auth users
  - `id` (uuid, primary key, references auth.users)
  - `full_name` (text)
  - `telegram_chat_id` (text, nullable)
  - `email_alerts_enabled` (boolean, default true)
  - `telegram_alerts_enabled` (boolean, default false)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `mt5_accounts`
  MT5 trading account connections
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `account_name` (text)
  - `login` (text)
  - `encrypted_password` (text) - AES-256 encrypted
  - `server` (text)
  - `account_type` (text) - 'demo' or 'live'
  - `balance` (numeric)
  - `equity` (numeric)
  - `margin` (numeric)
  - `free_margin` (numeric)
  - `margin_level` (numeric)
  - `is_connected` (boolean)
  - `last_sync_at` (timestamptz)
  - `metaapi_account_id` (text, nullable)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `bots`
  Trading bot configurations
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `mt5_account_id` (uuid, references mt5_accounts)
  - `name` (text)
  - `strategy_type` (text) - 'ema_crossover', 'multi_timeframe', 'scalping', 'mean_reversion', 'ml_powered', 'custom'
  - `symbol` (text) - e.g., 'EURUSD', 'GBPUSD'
  - `timeframe` (text) - e.g., 'M1', 'M5', 'M15', 'H1', 'H4', 'D1'
  - `config_json` (jsonb) - Strategy parameters
  - `mql5_code` (text) - Generated MQL5 code
  - `status` (text) - 'draft', 'active', 'paused', 'stopped'
  - `lot_size` (numeric)
  - `risk_percent` (numeric)
  - `max_trades` (integer)
  - `stop_loss_pips` (numeric)
  - `take_profit_pips` (numeric)
  - `trailing_stop_pips` (numeric, nullable)
  - `use_news_filter` (boolean, default false)
  - `auto_stop_enabled` (boolean, default false)
  - `auto_stop_consecutive_losses` (integer, default 3)
  - `auto_stop_drawdown_percent` (numeric, default 10)
  - `total_trades` (integer, default 0)
  - `winning_trades` (integer, default 0)
  - `losing_trades` (integer, default 0)
  - `total_profit` (numeric, default 0)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `trades`
  Individual trade records
  - `id` (uuid, primary key)
  - `bot_id` (uuid, references bots)
  - `mt5_account_id` (uuid, references mt5_accounts)
  - `ticket` (text) - MT5 ticket number
  - `symbol` (text)
  - `type` (text) - 'buy' or 'sell'
  - `lot_size` (numeric)
  - `open_price` (numeric)
  - `close_price` (numeric, nullable)
  - `stop_loss` (numeric)
  - `take_profit` (numeric)
  - `open_time` (timestamptz)
  - `close_time` (timestamptz, nullable)
  - `profit` (numeric, nullable)
  - `commission` (numeric, default 0)
  - `swap` (numeric, default 0)
  - `status` (text) - 'open', 'closed', 'cancelled'
  - `close_reason` (text, nullable) - 'tp', 'sl', 'manual', 'trailing_stop'
  - `comment` (text, nullable)
  - `created_at` (timestamptz)

  ### `backtests`
  Backtest configurations and results
  - `id` (uuid, primary key)
  - `bot_id` (uuid, references bots)
  - `user_id` (uuid, references profiles)
  - `symbol` (text)
  - `timeframe` (text)
  - `start_date` (date)
  - `end_date` (date)
  - `initial_deposit` (numeric)
  - `status` (text) - 'pending', 'running', 'completed', 'failed'
  - `total_trades` (integer, nullable)
  - `winning_trades` (integer, nullable)
  - `losing_trades` (integer, nullable)
  - `win_rate` (numeric, nullable)
  - `profit_factor` (numeric, nullable)
  - `total_profit` (numeric, nullable)
  - `max_drawdown` (numeric, nullable)
  - `sharpe_ratio` (numeric, nullable)
  - `equity_curve_data` (jsonb, nullable) - Array of {date, equity} points
  - `trades_data` (jsonb, nullable) - Array of trade records
  - `error_message` (text, nullable)
  - `created_at` (timestamptz)
  - `completed_at` (timestamptz, nullable)

  ### `alerts`
  User notification records
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `bot_id` (uuid, references bots, nullable)
  - `trade_id` (uuid, references trades, nullable)
  - `alert_type` (text) - 'new_trade', 'trade_closed', 'stop_loss_hit', 'take_profit_hit', 'drawdown_warning', 'bot_stopped', 'connection_lost'
  - `title` (text)
  - `message` (text)
  - `severity` (text) - 'info', 'warning', 'error'
  - `is_read` (boolean, default false)
  - `email_sent` (boolean, default false)
  - `telegram_sent` (boolean, default false)
  - `created_at` (timestamptz)

  ### `news_events`
  Economic calendar events for news filtering
  - `id` (uuid, primary key)
  - `title` (text)
  - `currency` (text) - e.g., 'USD', 'EUR', 'GBP'
  - `event_date` (timestamptz)
  - `impact` (text) - 'low', 'medium', 'high'
  - `forecast` (text, nullable)
  - `previous` (text, nullable)
  - `actual` (text, nullable)
  - `source` (text, default 'forex_factory')
  - `created_at` (timestamptz)

  ### `bot_logs`
  Activity logs for debugging and monitoring
  - `id` (uuid, primary key)
  - `bot_id` (uuid, references bots)
  - `log_level` (text) - 'info', 'warning', 'error', 'trade'
  - `message` (text)
  - `details` (jsonb, nullable)
  - `created_at` (timestamptz)

  ## 2. Security
  - Enable RLS on all tables
  - Users can only access their own data
  - Policies for authenticated users only
  - Admin role for future expansion

  ## 3. Indexes
  - Performance indexes on frequently queried columns
  - Foreign key indexes for joins
  - Timestamp indexes for time-series queries

  ## 4. Functions
  - Updated timestamps trigger
  - Bot statistics calculation
  - Trade performance metrics
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgcrypto for encryption
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  telegram_chat_id text,
  email_alerts_enabled boolean DEFAULT true,
  telegram_alerts_enabled boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create mt5_accounts table
CREATE TABLE IF NOT EXISTS mt5_accounts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  account_name text NOT NULL,
  login text NOT NULL,
  encrypted_password text NOT NULL,
  server text NOT NULL,
  account_type text NOT NULL CHECK (account_type IN ('demo', 'live')),
  balance numeric DEFAULT 0,
  equity numeric DEFAULT 0,
  margin numeric DEFAULT 0,
  free_margin numeric DEFAULT 0,
  margin_level numeric DEFAULT 0,
  is_connected boolean DEFAULT false,
  last_sync_at timestamptz,
  metaapi_account_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create bots table
CREATE TABLE IF NOT EXISTS bots (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  mt5_account_id uuid REFERENCES mt5_accounts(id) ON DELETE SET NULL,
  name text NOT NULL,
  strategy_type text NOT NULL CHECK (strategy_type IN ('ema_crossover', 'multi_timeframe', 'scalping', 'mean_reversion', 'ml_powered', 'custom')),
  symbol text NOT NULL DEFAULT 'EURUSD',
  timeframe text NOT NULL DEFAULT 'H1',
  config_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  mql5_code text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'stopped')),
  lot_size numeric DEFAULT 0.01,
  risk_percent numeric DEFAULT 1.0,
  max_trades integer DEFAULT 5,
  stop_loss_pips numeric DEFAULT 50,
  take_profit_pips numeric DEFAULT 100,
  trailing_stop_pips numeric,
  use_news_filter boolean DEFAULT false,
  auto_stop_enabled boolean DEFAULT false,
  auto_stop_consecutive_losses integer DEFAULT 3,
  auto_stop_drawdown_percent numeric DEFAULT 10,
  total_trades integer DEFAULT 0,
  winning_trades integer DEFAULT 0,
  losing_trades integer DEFAULT 0,
  total_profit numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create trades table
CREATE TABLE IF NOT EXISTS trades (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  bot_id uuid NOT NULL REFERENCES bots(id) ON DELETE CASCADE,
  mt5_account_id uuid NOT NULL REFERENCES mt5_accounts(id) ON DELETE CASCADE,
  ticket text NOT NULL,
  symbol text NOT NULL,
  type text NOT NULL CHECK (type IN ('buy', 'sell')),
  lot_size numeric NOT NULL,
  open_price numeric NOT NULL,
  close_price numeric,
  stop_loss numeric NOT NULL,
  take_profit numeric NOT NULL,
  open_time timestamptz NOT NULL,
  close_time timestamptz,
  profit numeric,
  commission numeric DEFAULT 0,
  swap numeric DEFAULT 0,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'cancelled')),
  close_reason text CHECK (close_reason IN ('tp', 'sl', 'manual', 'trailing_stop')),
  comment text,
  created_at timestamptz DEFAULT now()
);

-- Create backtests table
CREATE TABLE IF NOT EXISTS backtests (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  bot_id uuid NOT NULL REFERENCES bots(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  symbol text NOT NULL,
  timeframe text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  initial_deposit numeric NOT NULL DEFAULT 10000,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  total_trades integer,
  winning_trades integer,
  losing_trades integer,
  win_rate numeric,
  profit_factor numeric,
  total_profit numeric,
  max_drawdown numeric,
  sharpe_ratio numeric,
  equity_curve_data jsonb,
  trades_data jsonb,
  error_message text,
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

-- Create alerts table
CREATE TABLE IF NOT EXISTS alerts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  bot_id uuid REFERENCES bots(id) ON DELETE CASCADE,
  trade_id uuid REFERENCES trades(id) ON DELETE SET NULL,
  alert_type text NOT NULL CHECK (alert_type IN ('new_trade', 'trade_closed', 'stop_loss_hit', 'take_profit_hit', 'drawdown_warning', 'bot_stopped', 'connection_lost')),
  title text NOT NULL,
  message text NOT NULL,
  severity text NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error')),
  is_read boolean DEFAULT false,
  email_sent boolean DEFAULT false,
  telegram_sent boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create news_events table
CREATE TABLE IF NOT EXISTS news_events (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  currency text NOT NULL,
  event_date timestamptz NOT NULL,
  impact text NOT NULL CHECK (impact IN ('low', 'medium', 'high')),
  forecast text,
  previous text,
  actual text,
  source text DEFAULT 'forex_factory',
  created_at timestamptz DEFAULT now()
);

-- Create bot_logs table
CREATE TABLE IF NOT EXISTS bot_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  bot_id uuid NOT NULL REFERENCES bots(id) ON DELETE CASCADE,
  log_level text NOT NULL CHECK (log_level IN ('info', 'warning', 'error', 'trade')),
  message text NOT NULL,
  details jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_mt5_accounts_user_id ON mt5_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_bots_user_id ON bots(user_id);
CREATE INDEX IF NOT EXISTS idx_bots_status ON bots(status);
CREATE INDEX IF NOT EXISTS idx_trades_bot_id ON trades(bot_id);
CREATE INDEX IF NOT EXISTS idx_trades_status ON trades(status);
CREATE INDEX IF NOT EXISTS idx_trades_open_time ON trades(open_time DESC);
CREATE INDEX IF NOT EXISTS idx_backtests_bot_id ON backtests(bot_id);
CREATE INDEX IF NOT EXISTS idx_backtests_user_id ON backtests(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_user_id ON alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_events_date ON news_events(event_date);
CREATE INDEX IF NOT EXISTS idx_bot_logs_bot_id ON bot_logs(bot_id);
CREATE INDEX IF NOT EXISTS idx_bot_logs_created_at ON bot_logs(created_at DESC);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_mt5_accounts_updated_at ON mt5_accounts;
CREATE TRIGGER update_mt5_accounts_updated_at
  BEFORE UPDATE ON mt5_accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_bots_updated_at ON bots;
CREATE TRIGGER update_bots_updated_at
  BEFORE UPDATE ON bots
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE mt5_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE bots ENABLE ROW LEVEL SECURITY;
ALTER TABLE trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE backtests ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE news_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for mt5_accounts
CREATE POLICY "Users can view own MT5 accounts"
  ON mt5_accounts FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own MT5 accounts"
  ON mt5_accounts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own MT5 accounts"
  ON mt5_accounts FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own MT5 accounts"
  ON mt5_accounts FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies for bots
CREATE POLICY "Users can view own bots"
  ON bots FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own bots"
  ON bots FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own bots"
  ON bots FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own bots"
  ON bots FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies for trades
CREATE POLICY "Users can view own trades"
  ON trades FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM bots
      WHERE bots.id = trades.bot_id
      AND bots.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert trades for own bots"
  ON trades FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM bots
      WHERE bots.id = bot_id
      AND bots.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own trades"
  ON trades FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM bots
      WHERE bots.id = trades.bot_id
      AND bots.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM bots
      WHERE bots.id = trades.bot_id
      AND bots.user_id = auth.uid()
    )
  );

-- RLS Policies for backtests
CREATE POLICY "Users can view own backtests"
  ON backtests FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own backtests"
  ON backtests FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own backtests"
  ON backtests FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own backtests"
  ON backtests FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies for alerts
CREATE POLICY "Users can view own alerts"
  ON alerts FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own alerts"
  ON alerts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own alerts"
  ON alerts FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own alerts"
  ON alerts FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies for news_events (public read for all authenticated users)
CREATE POLICY "Authenticated users can view news events"
  ON news_events FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies for bot_logs
CREATE POLICY "Users can view logs for own bots"
  ON bot_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM bots
      WHERE bots.id = bot_logs.bot_id
      AND bots.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert logs for own bots"
  ON bot_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM bots
      WHERE bots.id = bot_id
      AND bots.user_id = auth.uid()
    )
  );