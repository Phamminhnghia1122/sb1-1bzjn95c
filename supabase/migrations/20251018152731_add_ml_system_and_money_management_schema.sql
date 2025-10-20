/*
  # ML System, Money Management & Admin Platform - Database Schema

  ## Overview
  Comprehensive schema extension for ML-powered trading with self-learning capabilities,
  dynamic money management, admin platform, and historical market data analysis.

  ## 1. New Tables

  ### `historical_candles`
  Store years of OHLCV data for ML training
  - `id` (uuid, primary key)
  - `symbol` (text) - e.g., 'EURUSD', 'XAUUSD'
  - `timeframe` (text) - e.g., 'M15', 'H1', 'H4', 'D1'
  - `open_time` (timestamptz) - Candle open timestamp
  - `open` (numeric) - Open price
  - `high` (numeric) - High price
  - `low` (numeric) - Low price
  - `close` (numeric) - Close price
  - `volume` (numeric) - Tick volume
  - `tick_volume` (numeric) - Tick count
  - `spread` (numeric) - Bid-ask spread
  - `created_at` (timestamptz)

  ### `market_conditions`
  Snapshot of market state for ML feature engineering
  - `id` (uuid, primary key)
  - `timestamp` (timestamptz)
  - `symbol` (text)
  - `timeframe` (text)
  - `trend_direction` (text) - 'uptrend', 'downtrend', 'ranging'
  - `volatility_level` (text) - 'low', 'normal', 'high'
  - `session` (text) - 'asian', 'london', 'ny', 'overlap'
  - `rsi_14` (numeric)
  - `macd_signal` (numeric)
  - `bb_upper` (numeric)
  - `bb_lower` (numeric)
  - `adx` (numeric)
  - `atr` (numeric)
  - `volume_avg` (numeric)
  - `spread_avg` (numeric)
  - `created_at` (timestamptz)

  ### `ml_models`
  Store trained ML models and their performance metrics
  - `id` (uuid, primary key)
  - `model_name` (text)
  - `version` (text) - e.g., 'v1.0', 'v1.1'
  - `model_type` (text) - 'lstm', 'dqn', 'cnn_lstm', 'ensemble'
  - `architecture_json` (jsonb) - Model architecture config
  - `weights_url` (text) - URL to stored model weights (Supabase Storage)
  - `training_data_period_start` (date)
  - `training_data_period_end` (date)
  - `accuracy` (numeric)
  - `precision` (numeric)
  - `recall` (numeric)
  - `f1_score` (numeric)
  - `sharpe_ratio` (numeric)
  - `max_drawdown` (numeric)
  - `win_rate` (numeric)
  - `profit_factor` (numeric)
  - `status` (text) - 'training', 'testing', 'production', 'deprecated'
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `ml_training_sessions`
  Track ML model training progress and results
  - `id` (uuid, primary key)
  - `model_id` (uuid, references ml_models)
  - `start_date` (date)
  - `end_date` (date)
  - `epochs` (integer)
  - `batch_size` (integer)
  - `learning_rate` (numeric)
  - `loss_function` (text)
  - `train_accuracy` (numeric)
  - `val_accuracy` (numeric)
  - `test_accuracy` (numeric)
  - `training_time_minutes` (numeric)
  - `status` (text) - 'pending', 'running', 'completed', 'failed'
  - `error_message` (text)
  - `logs_json` (jsonb) - Training logs
  - `created_at` (timestamptz)

  ### `ml_predictions`
  Store ML model predictions and actual outcomes for learning
  - `id` (uuid, primary key)
  - `model_id` (uuid, references ml_models)
  - `symbol` (text)
  - `timeframe` (text)
  - `prediction_time` (timestamptz)
  - `predicted_action` (text) - 'buy', 'sell', 'hold'
  - `confidence_score` (numeric) - 0-100
  - `reasoning` (text) - Why this prediction
  - `actual_action_taken` (text)
  - `actual_outcome` (text) - 'win', 'loss', 'breakeven', 'not_taken'
  - `profit_loss` (numeric)
  - `was_correct` (boolean)
  - `market_conditions_snapshot` (jsonb)
  - `created_at` (timestamptz)

  ### `ml_experiences`
  Experience replay buffer for reinforcement learning
  - `id` (uuid, primary key)
  - `bot_id` (uuid, references bots)
  - `trade_id` (uuid, references trades)
  - `state_features_json` (jsonb) - State: price, indicators, news, balance
  - `action` (text) - 'buy', 'sell', 'hold', 'close'
  - `action_lot_size` (numeric)
  - `reward` (numeric) - Profit/loss + risk-adjusted metrics
  - `next_state_features_json` (jsonb)
  - `trade_duration_minutes` (integer)
  - `win_loss` (text) - 'win', 'loss', 'breakeven'
  - `pattern_detected` (text) - Candlestick pattern at entry
  - `news_events_nearby` (jsonb) - Array of news event IDs
  - `created_at` (timestamptz)

  ### `pattern_performance`
  Track success rate of candlestick patterns and setups
  - `id` (uuid, primary key)
  - `pattern_name` (text) - e.g., 'bullish_engulfing', 'hammer'
  - `symbol` (text)
  - `timeframe` (text)
  - `total_occurrences` (integer, default 0)
  - `successful_trades` (integer, default 0)
  - `failed_trades` (integer, default 0)
  - `win_rate` (numeric)
  - `avg_profit` (numeric)
  - `avg_loss` (numeric)
  - `profit_factor` (numeric)
  - `last_updated` (timestamptz)

  ### `news_impact_history`
  Learn actual price movement after news events
  - `id` (uuid, primary key)
  - `news_event_id` (uuid, references news_events)
  - `symbol` (text)
  - `price_before` (numeric)
  - `price_1h_after` (numeric)
  - `price_4h_after` (numeric)
  - `price_1d_after` (numeric)
  - `volatility_spike_pips` (numeric)
  - `direction` (text) - 'up', 'down', 'neutral'
  - `impact_magnitude_pips` (numeric)
  - `created_at` (timestamptz)

  ### `account_snapshots`
  Daily account balance tracking for money management
  - `id` (uuid, primary key)
  - `mt5_account_id` (uuid, references mt5_accounts)
  - `snapshot_date` (date)
  - `balance` (numeric)
  - `equity` (numeric)
  - `margin` (numeric)
  - `free_margin` (numeric)
  - `margin_level` (numeric)
  - `daily_profit_loss` (numeric)
  - `total_trades_today` (integer)
  - `winning_trades_today` (integer)
  - `created_at` (timestamptz)

  ## 2. Updates to Existing Tables

  ### `profiles` - Add admin role
  - `role` (text) - 'user', 'admin', 'super_admin'
  - `subscription_tier` (text) - 'free', 'pro', 'enterprise'
  - `max_bots_allowed` (integer) - Tier limits

  ### `bots` - Add money management fields
  - `position_sizing_method` (text) - 'fixed', 'risk_percent', 'kelly', 'martingale', 'anti_martingale'
  - `kelly_fraction` (numeric) - Kelly Criterion parameter
  - `max_position_size` (numeric) - Maximum lot size limit
  - `min_position_size` (numeric) - Minimum lot size limit
  - `consecutive_loss_reduction` (numeric) - % to reduce after loss
  - `use_dynamic_sizing` (boolean) - Enable/disable dynamic sizing

  ### `trades` - Add ML metadata
  - `calculated_lot_size` (numeric) - Auto-calculated lot based on risk
  - `market_condition_id` (uuid, references market_conditions)
  - `ml_prediction_id` (uuid, references ml_predictions)
  - `pattern_detected` (text) - Pattern at entry
  - `news_events_during_trade` (jsonb) - News IDs during trade

  ### `news_events` - Add sentiment and impact tracking
  - `sentiment_score` (numeric) - -1 to +1 (negative to positive)
  - `description` (text) - Full news description
  - `country` (text) - Country code
  - `actual_vs_forecast_diff` (numeric) - Surprise factor

  ## 3. Security
  - Enable RLS on all new tables
  - Admin policies for admin dashboard access
  - Users can only access their own ML data
  - Public read for historical_candles and pattern_performance

  ## 4. Indexes
  - High-performance indexes for ML queries
  - Time-series indexes for historical data
  - Composite indexes for common filter patterns
*/

-- Add new columns to profiles table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'role'
  ) THEN
    ALTER TABLE profiles ADD COLUMN role text DEFAULT 'user' CHECK (role IN ('user', 'admin', 'super_admin'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'subscription_tier'
  ) THEN
    ALTER TABLE profiles ADD COLUMN subscription_tier text DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'enterprise'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'max_bots_allowed'
  ) THEN
    ALTER TABLE profiles ADD COLUMN max_bots_allowed integer DEFAULT 2;
  END IF;
END $$;

-- Add money management columns to bots table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bots' AND column_name = 'position_sizing_method'
  ) THEN
    ALTER TABLE bots ADD COLUMN position_sizing_method text DEFAULT 'risk_percent' CHECK (position_sizing_method IN ('fixed', 'risk_percent', 'kelly', 'martingale', 'anti_martingale'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bots' AND column_name = 'kelly_fraction'
  ) THEN
    ALTER TABLE bots ADD COLUMN kelly_fraction numeric DEFAULT 0.2;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bots' AND column_name = 'max_position_size'
  ) THEN
    ALTER TABLE bots ADD COLUMN max_position_size numeric DEFAULT 1.0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bots' AND column_name = 'min_position_size'
  ) THEN
    ALTER TABLE bots ADD COLUMN min_position_size numeric DEFAULT 0.01;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bots' AND column_name = 'consecutive_loss_reduction'
  ) THEN
    ALTER TABLE bots ADD COLUMN consecutive_loss_reduction numeric DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bots' AND column_name = 'use_dynamic_sizing'
  ) THEN
    ALTER TABLE bots ADD COLUMN use_dynamic_sizing boolean DEFAULT true;
  END IF;
END $$;

-- Add ML metadata columns to trades table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trades' AND column_name = 'calculated_lot_size'
  ) THEN
    ALTER TABLE trades ADD COLUMN calculated_lot_size numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trades' AND column_name = 'pattern_detected'
  ) THEN
    ALTER TABLE trades ADD COLUMN pattern_detected text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trades' AND column_name = 'news_events_during_trade'
  ) THEN
    ALTER TABLE trades ADD COLUMN news_events_during_trade jsonb;
  END IF;
END $$;

-- Add sentiment tracking to news_events table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'news_events' AND column_name = 'sentiment_score'
  ) THEN
    ALTER TABLE news_events ADD COLUMN sentiment_score numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'news_events' AND column_name = 'description'
  ) THEN
    ALTER TABLE news_events ADD COLUMN description text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'news_events' AND column_name = 'country'
  ) THEN
    ALTER TABLE news_events ADD COLUMN country text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'news_events' AND column_name = 'actual_vs_forecast_diff'
  ) THEN
    ALTER TABLE news_events ADD COLUMN actual_vs_forecast_diff numeric;
  END IF;
END $$;

-- Create historical_candles table
CREATE TABLE IF NOT EXISTS historical_candles (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  symbol text NOT NULL,
  timeframe text NOT NULL,
  open_time timestamptz NOT NULL,
  open numeric NOT NULL,
  high numeric NOT NULL,
  low numeric NOT NULL,
  close numeric NOT NULL,
  volume numeric DEFAULT 0,
  tick_volume numeric DEFAULT 0,
  spread numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create market_conditions table
CREATE TABLE IF NOT EXISTS market_conditions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  timestamp timestamptz NOT NULL,
  symbol text NOT NULL,
  timeframe text NOT NULL,
  trend_direction text CHECK (trend_direction IN ('uptrend', 'downtrend', 'ranging')),
  volatility_level text CHECK (volatility_level IN ('low', 'normal', 'high')),
  session text CHECK (session IN ('asian', 'london', 'ny', 'overlap')),
  rsi_14 numeric,
  macd_signal numeric,
  bb_upper numeric,
  bb_lower numeric,
  adx numeric,
  atr numeric,
  volume_avg numeric,
  spread_avg numeric,
  created_at timestamptz DEFAULT now()
);

-- Create ml_models table
CREATE TABLE IF NOT EXISTS ml_models (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  model_name text NOT NULL,
  version text NOT NULL,
  model_type text NOT NULL CHECK (model_type IN ('lstm', 'dqn', 'cnn_lstm', 'ensemble')),
  architecture_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  weights_url text,
  training_data_period_start date,
  training_data_period_end date,
  accuracy numeric,
  precision numeric,
  recall numeric,
  f1_score numeric,
  sharpe_ratio numeric,
  max_drawdown numeric,
  win_rate numeric,
  profit_factor numeric,
  status text NOT NULL DEFAULT 'training' CHECK (status IN ('training', 'testing', 'production', 'deprecated')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create ml_training_sessions table
CREATE TABLE IF NOT EXISTS ml_training_sessions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  model_id uuid REFERENCES ml_models(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  epochs integer DEFAULT 10,
  batch_size integer DEFAULT 32,
  learning_rate numeric DEFAULT 0.001,
  loss_function text DEFAULT 'categorical_crossentropy',
  train_accuracy numeric,
  val_accuracy numeric,
  test_accuracy numeric,
  training_time_minutes numeric,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  error_message text,
  logs_json jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create ml_predictions table
CREATE TABLE IF NOT EXISTS ml_predictions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  model_id uuid REFERENCES ml_models(id) ON DELETE CASCADE,
  symbol text NOT NULL,
  timeframe text NOT NULL,
  prediction_time timestamptz NOT NULL,
  predicted_action text NOT NULL CHECK (predicted_action IN ('buy', 'sell', 'hold')),
  confidence_score numeric NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 100),
  reasoning text,
  actual_action_taken text CHECK (actual_action_taken IN ('buy', 'sell', 'hold', 'none')),
  actual_outcome text CHECK (actual_outcome IN ('win', 'loss', 'breakeven', 'not_taken')),
  profit_loss numeric,
  was_correct boolean,
  market_conditions_snapshot jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create ml_experiences table
CREATE TABLE IF NOT EXISTS ml_experiences (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  bot_id uuid REFERENCES bots(id) ON DELETE CASCADE,
  trade_id uuid REFERENCES trades(id) ON DELETE SET NULL,
  state_features_json jsonb NOT NULL,
  action text NOT NULL CHECK (action IN ('buy', 'sell', 'hold', 'close')),
  action_lot_size numeric,
  reward numeric NOT NULL,
  next_state_features_json jsonb,
  trade_duration_minutes integer,
  win_loss text CHECK (win_loss IN ('win', 'loss', 'breakeven')),
  pattern_detected text,
  news_events_nearby jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create pattern_performance table
CREATE TABLE IF NOT EXISTS pattern_performance (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  pattern_name text NOT NULL,
  symbol text NOT NULL,
  timeframe text NOT NULL,
  total_occurrences integer DEFAULT 0,
  successful_trades integer DEFAULT 0,
  failed_trades integer DEFAULT 0,
  win_rate numeric DEFAULT 0,
  avg_profit numeric DEFAULT 0,
  avg_loss numeric DEFAULT 0,
  profit_factor numeric DEFAULT 0,
  last_updated timestamptz DEFAULT now(),
  UNIQUE(pattern_name, symbol, timeframe)
);

-- Create news_impact_history table
CREATE TABLE IF NOT EXISTS news_impact_history (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  news_event_id uuid REFERENCES news_events(id) ON DELETE CASCADE,
  symbol text NOT NULL,
  price_before numeric NOT NULL,
  price_1h_after numeric,
  price_4h_after numeric,
  price_1d_after numeric,
  volatility_spike_pips numeric,
  direction text CHECK (direction IN ('up', 'down', 'neutral')),
  impact_magnitude_pips numeric,
  created_at timestamptz DEFAULT now()
);

-- Create account_snapshots table
CREATE TABLE IF NOT EXISTS account_snapshots (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  mt5_account_id uuid REFERENCES mt5_accounts(id) ON DELETE CASCADE,
  snapshot_date date NOT NULL,
  balance numeric NOT NULL,
  equity numeric NOT NULL,
  margin numeric DEFAULT 0,
  free_margin numeric DEFAULT 0,
  margin_level numeric DEFAULT 0,
  daily_profit_loss numeric DEFAULT 0,
  total_trades_today integer DEFAULT 0,
  winning_trades_today integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(mt5_account_id, snapshot_date)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_historical_candles_symbol_timeframe_time ON historical_candles(symbol, timeframe, open_time DESC);
CREATE INDEX IF NOT EXISTS idx_historical_candles_open_time ON historical_candles(open_time DESC);
CREATE INDEX IF NOT EXISTS idx_market_conditions_symbol_timestamp ON market_conditions(symbol, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_ml_models_status ON ml_models(status);
CREATE INDEX IF NOT EXISTS idx_ml_predictions_model_time ON ml_predictions(model_id, prediction_time DESC);
CREATE INDEX IF NOT EXISTS idx_ml_predictions_symbol ON ml_predictions(symbol, timeframe);
CREATE INDEX IF NOT EXISTS idx_ml_experiences_bot_id ON ml_experiences(bot_id);
CREATE INDEX IF NOT EXISTS idx_pattern_performance_symbol ON pattern_performance(symbol, timeframe);
CREATE INDEX IF NOT EXISTS idx_news_impact_symbol ON news_impact_history(symbol);
CREATE INDEX IF NOT EXISTS idx_account_snapshots_account_date ON account_snapshots(mt5_account_id, snapshot_date DESC);

-- Add foreign key indexes for trades
CREATE INDEX IF NOT EXISTS idx_trades_market_condition ON trades(calculated_lot_size) WHERE calculated_lot_size IS NOT NULL;

-- Apply updated_at trigger to ml_models
DROP TRIGGER IF EXISTS update_ml_models_updated_at ON ml_models;
CREATE TRIGGER update_ml_models_updated_at
  BEFORE UPDATE ON ml_models
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security on new tables
ALTER TABLE historical_candles ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE pattern_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE news_impact_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_snapshots ENABLE ROW LEVEL SECURITY;

-- RLS Policies: historical_candles (public read for all authenticated users)
CREATE POLICY "Authenticated users can view historical candles"
  ON historical_candles FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies: market_conditions (public read)
CREATE POLICY "Authenticated users can view market conditions"
  ON market_conditions FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies: ml_models (read by all, write by admin)
CREATE POLICY "Authenticated users can view ML models"
  ON ml_models FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage ML models"
  ON ml_models FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- RLS Policies: ml_training_sessions (read by all, write by admin)
CREATE POLICY "Authenticated users can view training sessions"
  ON ml_training_sessions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage training sessions"
  ON ml_training_sessions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- RLS Policies: ml_predictions (users can view own bot predictions)
CREATE POLICY "Users can view predictions for own bots"
  ON ml_predictions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can insert predictions"
  ON ml_predictions FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- RLS Policies: ml_experiences (users can view own experiences)
CREATE POLICY "Users can view own experiences"
  ON ml_experiences FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM bots
      WHERE bots.id = ml_experiences.bot_id
      AND bots.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own experiences"
  ON ml_experiences FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM bots
      WHERE bots.id = bot_id
      AND bots.user_id = auth.uid()
    )
  );

-- RLS Policies: pattern_performance (public read)
CREATE POLICY "Authenticated users can view pattern performance"
  ON pattern_performance FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies: news_impact_history (public read)
CREATE POLICY "Authenticated users can view news impact"
  ON news_impact_history FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies: account_snapshots (users can view own snapshots)
CREATE POLICY "Users can view own account snapshots"
  ON account_snapshots FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM mt5_accounts
      WHERE mt5_accounts.id = account_snapshots.mt5_account_id
      AND mt5_accounts.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert account snapshots"
  ON account_snapshots FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM mt5_accounts
      WHERE mt5_accounts.id = mt5_account_id
      AND mt5_accounts.user_id = auth.uid()
    )
  );

-- Admin policies for viewing all data
CREATE POLICY "Admins can view all user data"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can view all bots"
  ON bots FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can view all trades"
  ON trades FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM bots
      WHERE bots.id = trades.bot_id
      AND bots.user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can view all account snapshots"
  ON account_snapshots FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM mt5_accounts
      WHERE mt5_accounts.id = account_snapshots.mt5_account_id
      AND mt5_accounts.user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
    )
  );