export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          telegram_chat_id: string | null
          email_alerts_enabled: boolean
          telegram_alerts_enabled: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          telegram_chat_id?: string | null
          email_alerts_enabled?: boolean
          telegram_alerts_enabled?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          telegram_chat_id?: string | null
          email_alerts_enabled?: boolean
          telegram_alerts_enabled?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      mt5_accounts: {
        Row: {
          id: string
          user_id: string
          account_name: string
          login: string
          encrypted_password: string
          server: string
          account_type: 'demo' | 'live'
          balance: number
          equity: number
          margin: number
          free_margin: number
          margin_level: number
          is_connected: boolean
          last_sync_at: string | null
          metaapi_account_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          account_name: string
          login: string
          encrypted_password: string
          server: string
          account_type: 'demo' | 'live'
          balance?: number
          equity?: number
          margin?: number
          free_margin?: number
          margin_level?: number
          is_connected?: boolean
          last_sync_at?: string | null
          metaapi_account_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          account_name?: string
          login?: string
          encrypted_password?: string
          server?: string
          account_type?: 'demo' | 'live'
          balance?: number
          equity?: number
          margin?: number
          free_margin?: number
          margin_level?: number
          is_connected?: boolean
          last_sync_at?: string | null
          metaapi_account_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      bots: {
        Row: {
          id: string
          user_id: string
          mt5_account_id: string | null
          name: string
          strategy_type: 'ema_crossover' | 'multi_timeframe' | 'scalping' | 'mean_reversion' | 'ml_powered' | 'custom'
          symbol: string
          timeframe: string
          config_json: Json
          mql5_code: string | null
          status: 'draft' | 'active' | 'paused' | 'stopped'
          lot_size: number
          risk_percent: number
          max_trades: number
          stop_loss_pips: number
          take_profit_pips: number
          trailing_stop_pips: number | null
          use_news_filter: boolean
          auto_stop_enabled: boolean
          auto_stop_consecutive_losses: number
          auto_stop_drawdown_percent: number
          total_trades: number
          winning_trades: number
          losing_trades: number
          total_profit: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          mt5_account_id?: string | null
          name: string
          strategy_type: 'ema_crossover' | 'multi_timeframe' | 'scalping' | 'mean_reversion' | 'ml_powered' | 'custom'
          symbol?: string
          timeframe?: string
          config_json?: Json
          mql5_code?: string | null
          status?: 'draft' | 'active' | 'paused' | 'stopped'
          lot_size?: number
          risk_percent?: number
          max_trades?: number
          stop_loss_pips?: number
          take_profit_pips?: number
          trailing_stop_pips?: number | null
          use_news_filter?: boolean
          auto_stop_enabled?: boolean
          auto_stop_consecutive_losses?: number
          auto_stop_drawdown_percent?: number
          total_trades?: number
          winning_trades?: number
          losing_trades?: number
          total_profit?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          mt5_account_id?: string | null
          name?: string
          strategy_type?: 'ema_crossover' | 'multi_timeframe' | 'scalping' | 'mean_reversion' | 'ml_powered' | 'custom'
          symbol?: string
          timeframe?: string
          config_json?: Json
          mql5_code?: string | null
          status?: 'draft' | 'active' | 'paused' | 'stopped'
          lot_size?: number
          risk_percent?: number
          max_trades?: number
          stop_loss_pips?: number
          take_profit_pips?: number
          trailing_stop_pips?: number | null
          use_news_filter?: boolean
          auto_stop_enabled?: boolean
          auto_stop_consecutive_losses?: number
          auto_stop_drawdown_percent?: number
          total_trades?: number
          winning_trades?: number
          losing_trades?: number
          total_profit?: number
          created_at?: string
          updated_at?: string
        }
      }
      trades: {
        Row: {
          id: string
          bot_id: string
          mt5_account_id: string
          ticket: string
          symbol: string
          type: 'buy' | 'sell'
          lot_size: number
          open_price: number
          close_price: number | null
          stop_loss: number
          take_profit: number
          open_time: string
          close_time: string | null
          profit: number | null
          commission: number
          swap: number
          status: 'open' | 'closed' | 'cancelled'
          close_reason: 'tp' | 'sl' | 'manual' | 'trailing_stop' | null
          comment: string | null
          created_at: string
        }
        Insert: {
          id?: string
          bot_id: string
          mt5_account_id: string
          ticket: string
          symbol: string
          type: 'buy' | 'sell'
          lot_size: number
          open_price: number
          close_price?: number | null
          stop_loss: number
          take_profit: number
          open_time: string
          close_time?: string | null
          profit?: number | null
          commission?: number
          swap?: number
          status?: 'open' | 'closed' | 'cancelled'
          close_reason?: 'tp' | 'sl' | 'manual' | 'trailing_stop' | null
          comment?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          bot_id?: string
          mt5_account_id?: string
          ticket?: string
          symbol?: string
          type?: 'buy' | 'sell'
          lot_size?: number
          open_price?: number
          close_price?: number | null
          stop_loss?: number
          take_profit?: number
          open_time?: string
          close_time?: string | null
          profit?: number | null
          commission?: number
          swap?: number
          status?: 'open' | 'closed' | 'cancelled'
          close_reason?: 'tp' | 'sl' | 'manual' | 'trailing_stop' | null
          comment?: string | null
          created_at?: string
        }
      }
      backtests: {
        Row: {
          id: string
          bot_id: string
          user_id: string
          symbol: string
          timeframe: string
          start_date: string
          end_date: string
          initial_deposit: number
          status: 'pending' | 'running' | 'completed' | 'failed'
          total_trades: number | null
          winning_trades: number | null
          losing_trades: number | null
          win_rate: number | null
          profit_factor: number | null
          total_profit: number | null
          max_drawdown: number | null
          sharpe_ratio: number | null
          equity_curve_data: Json | null
          trades_data: Json | null
          error_message: string | null
          created_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          bot_id: string
          user_id: string
          symbol: string
          timeframe: string
          start_date: string
          end_date: string
          initial_deposit?: number
          status?: 'pending' | 'running' | 'completed' | 'failed'
          total_trades?: number | null
          winning_trades?: number | null
          losing_trades?: number | null
          win_rate?: number | null
          profit_factor?: number | null
          total_profit?: number | null
          max_drawdown?: number | null
          sharpe_ratio?: number | null
          equity_curve_data?: Json | null
          trades_data?: Json | null
          error_message?: string | null
          created_at?: string
          completed_at?: string | null
        }
        Update: {
          id?: string
          bot_id?: string
          user_id?: string
          symbol?: string
          timeframe?: string
          start_date?: string
          end_date?: string
          initial_deposit?: number
          status?: 'pending' | 'running' | 'completed' | 'failed'
          total_trades?: number | null
          winning_trades?: number | null
          losing_trades?: number | null
          win_rate?: number | null
          profit_factor?: number | null
          total_profit?: number | null
          max_drawdown?: number | null
          sharpe_ratio?: number | null
          equity_curve_data?: Json | null
          trades_data?: Json | null
          error_message?: string | null
          created_at?: string
          completed_at?: string | null
        }
      }
      alerts: {
        Row: {
          id: string
          user_id: string
          bot_id: string | null
          trade_id: string | null
          alert_type: 'new_trade' | 'trade_closed' | 'stop_loss_hit' | 'take_profit_hit' | 'drawdown_warning' | 'bot_stopped' | 'connection_lost'
          title: string
          message: string
          severity: 'info' | 'warning' | 'error'
          is_read: boolean
          email_sent: boolean
          telegram_sent: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          bot_id?: string | null
          trade_id?: string | null
          alert_type: 'new_trade' | 'trade_closed' | 'stop_loss_hit' | 'take_profit_hit' | 'drawdown_warning' | 'bot_stopped' | 'connection_lost'
          title: string
          message: string
          severity?: 'info' | 'warning' | 'error'
          is_read?: boolean
          email_sent?: boolean
          telegram_sent?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          bot_id?: string | null
          trade_id?: string | null
          alert_type?: 'new_trade' | 'trade_closed' | 'stop_loss_hit' | 'take_profit_hit' | 'drawdown_warning' | 'bot_stopped' | 'connection_lost'
          title?: string
          message?: string
          severity?: 'info' | 'warning' | 'error'
          is_read?: boolean
          email_sent?: boolean
          telegram_sent?: boolean
          created_at?: string
        }
      }
      news_events: {
        Row: {
          id: string
          title: string
          currency: string
          event_date: string
          impact: 'low' | 'medium' | 'high'
          forecast: string | null
          previous: string | null
          actual: string | null
          source: string
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          currency: string
          event_date: string
          impact: 'low' | 'medium' | 'high'
          forecast?: string | null
          previous?: string | null
          actual?: string | null
          source?: string
          created_at?: string
        }
        Update: {
          id?: string
          title?: string
          currency?: string
          event_date?: string
          impact?: 'low' | 'medium' | 'high'
          forecast?: string | null
          previous?: string | null
          actual?: string | null
          source?: string
          created_at?: string
        }
      }
      bot_logs: {
        Row: {
          id: string
          bot_id: string
          log_level: 'info' | 'warning' | 'error' | 'trade'
          message: string
          details: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          bot_id: string
          log_level: 'info' | 'warning' | 'error' | 'trade'
          message: string
          details?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          bot_id?: string
          log_level?: 'info' | 'warning' | 'error' | 'trade'
          message?: string
          details?: Json | null
          created_at?: string
        }
      }
      ml_bot_licenses: {
        Row: {
          id: string
          bot_id: string
          user_id: string
          license_type: 'trial' | 'monthly' | 'yearly' | 'lifetime'
          status: 'trial_active' | 'trial_expired' | 'paid_active' | 'paid_expired' | 'cancelled'
          trial_first_win_completed: boolean
          trial_winning_trade_id: string | null
          trial_completed_at: string | null
          payment_required: boolean
          paid_at: string | null
          expires_at: string | null
          price_paid: number | null
          payment_method: string | null
          auto_renew: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          bot_id: string
          user_id: string
          license_type?: 'trial' | 'monthly' | 'yearly' | 'lifetime'
          status?: 'trial_active' | 'trial_expired' | 'paid_active' | 'paid_expired' | 'cancelled'
          trial_first_win_completed?: boolean
          trial_winning_trade_id?: string | null
          trial_completed_at?: string | null
          payment_required?: boolean
          paid_at?: string | null
          expires_at?: string | null
          price_paid?: number | null
          payment_method?: string | null
          auto_renew?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          bot_id?: string
          user_id?: string
          license_type?: 'trial' | 'monthly' | 'yearly' | 'lifetime'
          status?: 'trial_active' | 'trial_expired' | 'paid_active' | 'paid_expired' | 'cancelled'
          trial_first_win_completed?: boolean
          trial_winning_trade_id?: string | null
          trial_completed_at?: string | null
          payment_required?: boolean
          paid_at?: string | null
          expires_at?: string | null
          price_paid?: number | null
          payment_method?: string | null
          auto_renew?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      ml_bot_pricing: {
        Row: {
          id: string
          plan_name: string
          display_name: string
          price: number
          billing_cycle: 'month' | 'year' | 'once'
          features_json: Json
          is_active: boolean
          discount_percent: number
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          plan_name: string
          display_name: string
          price: number
          billing_cycle: 'month' | 'year' | 'once'
          features_json?: Json
          is_active?: boolean
          discount_percent?: number
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          plan_name?: string
          display_name?: string
          price?: number
          billing_cycle?: 'month' | 'year' | 'once'
          features_json?: Json
          is_active?: boolean
          discount_percent?: number
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
      }
      ml_bot_payments: {
        Row: {
          id: string
          user_id: string
          license_id: string
          amount: number
          currency: string
          payment_method: string
          payment_provider_id: string | null
          status: 'pending' | 'completed' | 'failed' | 'refunded'
          payment_date: string
          metadata_json: Json
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          license_id: string
          amount: number
          currency?: string
          payment_method: string
          payment_provider_id?: string | null
          status?: 'pending' | 'completed' | 'failed' | 'refunded'
          payment_date?: string
          metadata_json?: Json
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          license_id?: string
          amount?: number
          currency?: string
          payment_method?: string
          payment_provider_id?: string | null
          status?: 'pending' | 'completed' | 'failed' | 'refunded'
          payment_date?: string
          metadata_json?: Json
          created_at?: string
        }
      }
      ml_bot_usage_logs: {
        Row: {
          id: string
          bot_id: string
          user_id: string
          action: string
          details_json: Json
          created_at: string
        }
        Insert: {
          id?: string
          bot_id: string
          user_id: string
          action: string
          details_json?: Json
          created_at?: string
        }
        Update: {
          id?: string
          bot_id?: string
          user_id?: string
          action?: string
          details_json?: Json
          created_at?: string
        }
      }
      system_settings: {
        Row: {
          key: string
          value: Json
          description: string | null
          updated_by: string | null
          updated_at: string
          created_at: string
        }
        Insert: {
          key: string
          value: Json
          description?: string | null
          updated_by?: string | null
          updated_at?: string
          created_at?: string
        }
        Update: {
          key?: string
          value?: Json
          description?: string | null
          updated_by?: string | null
          updated_at?: string
          created_at?: string
        }
      }
      launch_waitlist: {
        Row: {
          id: string
          user_id: string | null
          email: string
          notified: boolean
          notified_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          email: string
          notified?: boolean
          notified_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          email?: string
          notified?: boolean
          notified_at?: string | null
          created_at?: string
        }
      }
      ml_quality_checks: {
        Row: {
          id: string
          model_id: string
          check_type: string
          passed: boolean
          metrics_json: Json
          checked_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          model_id: string
          check_type: string
          passed: boolean
          metrics_json?: Json
          checked_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          model_id?: string
          check_type?: string
          passed?: boolean
          metrics_json?: Json
          checked_by?: string | null
          created_at?: string
        }
      }
      beta_testers: {
        Row: {
          id: string
          user_id: string
          invited_by: string | null
          invited_at: string
          activated_at: string | null
          status: string
          feedback_json: Json
          notes: string | null
          expires_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          invited_by?: string | null
          invited_at?: string
          activated_at?: string | null
          status?: string
          feedback_json?: Json
          notes?: string | null
          expires_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          invited_by?: string | null
          invited_at?: string
          activated_at?: string | null
          status?: string
          feedback_json?: Json
          notes?: string | null
          expires_at?: string | null
        }
      }
      beta_test_activity: {
        Row: {
          id: string
          beta_tester_id: string
          user_id: string
          activity_type: string
          details_json: Json
          created_at: string
        }
        Insert: {
          id?: string
          beta_tester_id: string
          user_id: string
          activity_type: string
          details_json?: Json
          created_at?: string
        }
        Update: {
          id?: string
          beta_tester_id?: string
          user_id?: string
          activity_type?: string
          details_json?: Json
          created_at?: string
        }
      }
      launch_checklist: {
        Row: {
          id: string
          category: string
          item_name: string
          description: string | null
          is_required: boolean
          is_completed: boolean
          completed_by: string | null
          completed_at: string | null
          evidence_url: string | null
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          category: string
          item_name: string
          description?: string | null
          is_required?: boolean
          is_completed?: boolean
          completed_by?: string | null
          completed_at?: string | null
          evidence_url?: string | null
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          category?: string
          item_name?: string
          description?: string | null
          is_required?: boolean
          is_completed?: boolean
          completed_by?: string | null
          completed_at?: string | null
          evidence_url?: string | null
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
      }
      ml_bot_analytics: {
        Row: {
          id: string
          date: string
          total_ml_bots_created: number
          total_trial_users: number
          total_conversions: number
          total_revenue: number
          avg_first_win_time_hours: number
          total_active_ml_bots: number
          total_trades: number
          avg_win_rate: number
          total_profit: number
          created_at: string
        }
        Insert: {
          id?: string
          date: string
          total_ml_bots_created?: number
          total_trial_users?: number
          total_conversions?: number
          total_revenue?: number
          avg_first_win_time_hours?: number
          total_active_ml_bots?: number
          total_trades?: number
          avg_win_rate?: number
          total_profit?: number
          created_at?: string
        }
        Update: {
          id?: string
          date?: string
          total_ml_bots_created?: number
          total_trial_users?: number
          total_conversions?: number
          total_revenue?: number
          avg_first_win_time_hours?: number
          total_active_ml_bots?: number
          total_trades?: number
          avg_win_rate?: number
          total_profit?: number
          created_at?: string
        }
      }
      ml_bot_user_analytics: {
        Row: {
          id: string
          user_id: string
          ml_bot_id: string
          created_at: string
          trial_started_at: string
          first_win_at: string | null
          converted_at: string | null
          payment_amount: number | null
          total_trades: number
          winning_trades: number
          current_profit: number
          is_active: boolean
          deactivated_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          ml_bot_id: string
          created_at?: string
          trial_started_at?: string
          first_win_at?: string | null
          converted_at?: string | null
          payment_amount?: number | null
          total_trades?: number
          winning_trades?: number
          current_profit?: number
          is_active?: boolean
          deactivated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          ml_bot_id?: string
          created_at?: string
          trial_started_at?: string
          first_win_at?: string | null
          converted_at?: string | null
          payment_amount?: number | null
          total_trades?: number
          winning_trades?: number
          current_profit?: number
          is_active?: boolean
          deactivated_at?: string | null
        }
      }
      system_incidents: {
        Row: {
          id: string
          incident_type: string
          severity: string
          title: string
          description: string | null
          triggered_by: string | null
          actions_taken: Json
          affected_users_count: number
          resolved_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          incident_type: string
          severity: string
          title: string
          description?: string | null
          triggered_by?: string | null
          actions_taken?: Json
          affected_users_count?: number
          resolved_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          incident_type?: string
          severity?: string
          title?: string
          description?: string | null
          triggered_by?: string | null
          actions_taken?: Json
          affected_users_count?: number
          resolved_at?: string | null
          created_at?: string
        }
      }
      system_health_metrics: {
        Row: {
          id: string
          metric_name: string
          metric_value: number
          threshold_warning: number | null
          threshold_critical: number | null
          status: string
          checked_at: string
          created_at: string
        }
        Insert: {
          id?: string
          metric_name: string
          metric_value: number
          threshold_warning?: number | null
          threshold_critical?: number | null
          status?: string
          checked_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          metric_name?: string
          metric_value?: number
          threshold_warning?: number | null
          threshold_critical?: number | null
          status?: string
          checked_at?: string
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_ml_bot_access: {
        Args: {
          p_bot_id: string
        }
        Returns: boolean
      }
      check_ml_bot_enabled_for_user: {
        Args: {
          p_user_id: string
        }
        Returns: boolean
      }
      get_ml_bot_launch_message: {
        Args: {
          p_language?: string
        }
        Returns: string
      }
      calculate_ml_readiness_score: {
        Args: {}
        Returns: number
      }
      is_beta_tester: {
        Args: {
          p_user_id: string
        }
        Returns: boolean
      }
      log_beta_activity: {
        Args: {
          p_user_id: string
          p_activity_type: string
          p_details?: Json
        }
        Returns: void
      }
      get_launch_readiness_percentage: {
        Args: {}
        Returns: number
      }
      emergency_disable_ml_bot: {
        Args: {
          p_admin_id: string
          p_reason: string
        }
        Returns: Json
      }
      log_ml_bot_creation: {
        Args: {
          p_user_id: string
          p_bot_id: string
        }
        Returns: void
      }
      log_ml_bot_conversion: {
        Args: {
          p_user_id: string
          p_bot_id: string
          p_amount: number
        }
        Returns: void
      }
      update_health_metric: {
        Args: {
          p_metric_name: string
          p_value: number
          p_warning_threshold?: number
          p_critical_threshold?: number
        }
        Returns: void
      }
      get_ml_bot_analytics_summary: {
        Args: {
          p_days?: number
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}
