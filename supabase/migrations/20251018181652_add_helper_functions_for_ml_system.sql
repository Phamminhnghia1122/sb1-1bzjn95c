/*
  # Helper Functions for ML System

  ## Overview
  Add helper functions for managing historical data and system operations.

  ## Functions
  
  ### `get_historical_data_summary`
  Returns summary statistics for available historical candle data grouped by symbol and timeframe.
  
  ### `cleanup_old_predictions`
  Cleanup function to remove old ML predictions (older than 90 days) to manage database size.
*/

-- Function to get summary of available historical data
CREATE OR REPLACE FUNCTION get_historical_data_summary()
RETURNS TABLE (
  symbol text,
  timeframe text,
  start_date text,
  end_date text,
  count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    hc.symbol,
    hc.timeframe,
    MIN(hc.open_time)::date::text as start_date,
    MAX(hc.open_time)::date::text as end_date,
    COUNT(*) as count
  FROM historical_candles hc
  GROUP BY hc.symbol, hc.timeframe
  ORDER BY hc.symbol, hc.timeframe;
END;
$$;

-- Function to cleanup old ML predictions
CREATE OR REPLACE FUNCTION cleanup_old_predictions(days_to_keep integer DEFAULT 90)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deleted_count integer;
BEGIN
  DELETE FROM ml_predictions
  WHERE prediction_time < NOW() - (days_to_keep || ' days')::interval;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  RETURN deleted_count;
END;
$$;

-- Function to update model metrics after new predictions
CREATE OR REPLACE FUNCTION update_model_metrics(p_model_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_total_predictions integer;
  v_correct_predictions integer;
  v_wins integer;
  v_losses integer;
  v_total_pnl numeric;
  v_win_rate numeric;
  v_accuracy numeric;
BEGIN
  -- Count total predictions
  SELECT COUNT(*) INTO v_total_predictions
  FROM ml_predictions
  WHERE model_id = p_model_id
  AND actual_outcome IS NOT NULL;
  
  IF v_total_predictions = 0 THEN
    RETURN;
  END IF;
  
  -- Count correct predictions
  SELECT COUNT(*) INTO v_correct_predictions
  FROM ml_predictions
  WHERE model_id = p_model_id
  AND was_correct = true;
  
  -- Count wins and losses
  SELECT 
    COUNT(*) FILTER (WHERE actual_outcome = 'win') as wins,
    COUNT(*) FILTER (WHERE actual_outcome = 'loss') as losses,
    SUM(profit_loss) as total_pnl
  INTO v_wins, v_losses, v_total_pnl
  FROM ml_predictions
  WHERE model_id = p_model_id
  AND actual_outcome IN ('win', 'loss');
  
  -- Calculate metrics
  v_accuracy := (v_correct_predictions::numeric / v_total_predictions::numeric) * 100;
  v_win_rate := CASE 
    WHEN (v_wins + v_losses) > 0 
    THEN (v_wins::numeric / (v_wins + v_losses)::numeric) * 100
    ELSE 0
  END;
  
  -- Update model
  UPDATE ml_models
  SET 
    accuracy = v_accuracy,
    win_rate = v_win_rate,
    updated_at = NOW()
  WHERE id = p_model_id;
END;
$$;

-- Create unique constraint on historical_candles to prevent duplicates
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'historical_candles_symbol_timeframe_open_time_key'
  ) THEN
    ALTER TABLE historical_candles 
    ADD CONSTRAINT historical_candles_symbol_timeframe_open_time_key 
    UNIQUE (symbol, timeframe, open_time);
  END IF;
END $$;

-- Add index for faster historical data queries
CREATE INDEX IF NOT EXISTS idx_historical_candles_symbol_timeframe_time 
ON historical_candles(symbol, timeframe, open_time DESC);

CREATE INDEX IF NOT EXISTS idx_ml_predictions_model_time 
ON ml_predictions(model_id, prediction_time DESC);

CREATE INDEX IF NOT EXISTS idx_ml_predictions_outcome 
ON ml_predictions(model_id, actual_outcome) 
WHERE actual_outcome IS NOT NULL;
