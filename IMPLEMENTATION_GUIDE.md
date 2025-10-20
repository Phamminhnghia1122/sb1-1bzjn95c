# MT5 Bot Builder - Advanced Features Implementation Guide

## Overview

This guide documents the newly implemented features for the ML-powered, self-learning MT5 trading bot platform with intelligent money management and admin dashboard.

---

## 1. Database Schema Enhancements

### New Tables Created

#### `historical_candles`
Stores years of OHLCV historical data for ML training
- Supports multiple symbols and timeframes
- Indexed for fast time-series queries
- Can store 10+ years of data per symbol

#### `market_conditions`
Snapshots of market state at any given time
- Technical indicators (RSI, MACD, ADX, ATR, etc.)
- Market regime classification (trending/ranging)
- Trading session information
- Volatility levels

#### `ml_models`
ML model versioning and performance tracking
- Model type: LSTM, DQN, CNN-LSTM, Ensemble
- Training metrics: accuracy, precision, recall, F1
- Trading metrics: Sharpe ratio, profit factor, win rate
- Status management: training, testing, production, deprecated

#### `ml_training_sessions`
Training session tracking and logs
- Hyperparameters configuration
- Training/validation/test accuracy
- Training time and status
- Error logs

#### `ml_predictions`
Store predictions and compare with actual outcomes
- Prediction confidence scores
- Actual vs predicted comparison
- Learn from mistakes
- Market conditions at prediction time

#### `ml_experiences`
Experience replay buffer for reinforcement learning
- State-action-reward-next_state tuples
- Pattern detection at entry
- News events correlation
- Win/loss classification

#### `pattern_performance`
Track candlestick pattern success rates
- Win rate by pattern, symbol, timeframe
- Average profit/loss per pattern
- Pattern reliability scoring
- Auto-update after each trade

#### `news_impact_history`
Learn actual price movement after news events
- Price changes at 1h, 4h, 1d after news
- Volatility spike measurement
- Direction and magnitude of impact
- Correlation with news sentiment

#### `account_snapshots`
Daily account balance tracking
- Balance, equity, margin tracking
- Daily P&L calculation
- Trade count and win rate
- Used for compound growth analysis

### Enhanced Existing Tables

#### `profiles` - Added Fields
- `role`: user, admin, super_admin
- `subscription_tier`: free, pro, enterprise
- `max_bots_allowed`: Tier-based limits

#### `bots` - Added Money Management Fields
- `position_sizing_method`: fixed, risk_percent, kelly, martingale, anti_martingale
- `kelly_fraction`: Kelly Criterion parameter
- `max_position_size`: Maximum lot limit
- `min_position_size`: Minimum lot limit
- `consecutive_loss_reduction`: % reduction after losses
- `use_dynamic_sizing`: Enable/disable dynamic sizing

#### `trades` - Added ML Metadata
- `calculated_lot_size`: Auto-calculated lot based on risk
- `pattern_detected`: Candlestick pattern at entry
- `news_events_during_trade`: News correlation tracking

#### `news_events` - Added Sentiment Analysis
- `sentiment_score`: -1 to +1 (negative to positive)
- `description`: Full news description
- `country`: Country code for relevance
- `actual_vs_forecast_diff`: Surprise factor

---

## 2. Money Management System

### Features Implemented

#### Dynamic Position Sizing Calculator (`moneyManagement.ts`)

**Functions:**
- `calculatePositionSize()`: Calculate lot size based on account balance, risk %, SL pips
- `calculateKellyCriterion()`: Optimal bet sizing using Kelly formula
- `calculateDynamicLotSize()`: Switch between sizing methods
- `checkAccountRisk()`: Pre-trade margin and risk checks
- `calculateOptimalRiskPercent()`: Adaptive risk based on performance

**Position Sizing Methods:**

1. **Fixed**: Always trade minimum lot (0.01)
2. **Risk Percent**: Lot = (Balance × Risk%) / (SL Pips × Pip Value)
3. **Kelly Criterion**: Optimal sizing based on win rate and risk/reward
4. **Martingale**: Double lot after each loss (risky!)
5. **Anti-Martingale**: Reduce after losses, increase after wins

**Risk Checks:**
- Minimum/Maximum lot size compliance
- Margin requirement validation
- Free margin percentage check (must be > 30%)
- Margin level safety (must be > 150% after trade)
- Maximum loss per trade warning (should be < 2% of balance)

**Symbol Support:**
- Major Forex pairs: EURUSD, GBPUSD, USDJPY, AUDUSD, USDCAD, USDCHF, NZDUSD
- Gold: XAUUSD
- Crypto: BTCUSD, ETHUSD

Each symbol has proper contract size, pip value, and lot limits configured.

---

## 3. ML Feature Engineering

### Technical Analysis Features (`mlFeatures.ts`)

#### Implemented Indicators (20+ indicators)

**Moving Averages:**
- SMA: 9, 21, 50, 200 periods
- EMA: 9, 21 periods

**Oscillators:**
- RSI (14 period)
- CCI (20 period)
- Stochastic (K% and D%)

**Trend Indicators:**
- MACD (12, 26, 9)
- ADX (14 period)

**Volatility:**
- Bollinger Bands (20, 2σ)
- ATR (14 period)

#### Candlestick Pattern Detection

**Patterns Recognized:**
- Doji
- Hammer (Bullish)
- Shooting Star (Bearish)
- Bullish Engulfing
- Bearish Engulfing

Each pattern includes:
- Pattern name
- Type: bullish/bearish/neutral
- Strength score (0-100)
- Reliability score (0-100)

#### Market Feature Engineering

**Time-Based Features:**
- Hour of day (0-23)
- Day of week (0-6)
- Trading session: Asian, London, NY, Overlap
- Days until holidays

**Price Position Features:**
- Distance from SMA50, SMA200 (%)
- Position relative to Bollinger Bands
- Support/Resistance proximity

**Market Regime Classification:**
- Trending Up (ADX > 25, Price > SMA50, RSI > 50)
- Trending Down (ADX > 25, Price < SMA50, RSI < 50)
- Ranging (ADX < 25)

**Volatility State:**
- Low (ATR in bottom 30%)
- Normal (ATR in middle 40%)
- High (ATR in top 30%)

#### ML Feature Vector

Function `prepareMLFeatureVector()` creates a 22-dimension normalized feature vector:

1. SMA 9, 21, 50
2. EMA 9, 21
3. RSI (normalized 0-1)
4. MACD, MACD Signal
5. Bollinger Band Width
6. ATR
7. ADX (normalized)
8. CCI (normalized)
9. Stochastic K, D
10. Price position vs SMA50, SMA200
11. Hour of day, Day of week (normalized)
12. Pattern strength
13. Pattern type (-1, 0, 1)
14. News sentiment score
15. Volume

All features are normalized to [-1, 1] range for ML model input.

---

## 4. MetaAPI Integration

### Service Implementation (`metaApiService.ts`)

#### Features

**Account Management:**
- `createAccount()`: Connect MT5 account to cloud
- `connectAccount()`: Establish real-time connection
- `getAccountInfo()`: Fetch balance, equity, margin
- `removeAccount()`: Disconnect and delete

**Market Data:**
- `getHistoricalCandles()`: Download historical OHLCV data
- `subscribeToMarketData()`: Real-time tick streaming
- Callback-based price updates

**Trading Operations:**
- `placeTrade()`: Execute market orders with SL/TP
- `closeTrade()`: Close open positions
- `modifyPosition()`: Update SL/TP of running trades
- `getOpenPositions()`: List all active positions

#### Configuration

Add to `.env`:
```
VITE_METAAPI_TOKEN=your_metaapi_token_here
```

Get token from: https://app.metaapi.cloud/

#### Usage Example

```typescript
import { createMetaAPIService } from './lib/metaApiService';

const metaapi = createMetaAPIService();

// Create account
const accountId = await metaapi.createAccount({
  login: '12345678',
  password: 'your_password',
  server: 'ICMarkets-Demo',
  platform: 'mt5'
}, 'My MT5 Account');

// Get account info
const info = await metaapi.getAccountInfo(accountId);
console.log('Balance:', info.balance);

// Place trade
const trade = await metaapi.placeTrade(accountId, {
  symbol: 'EURUSD',
  actionType: 'ORDER_TYPE_BUY',
  volume: 0.01,
  stopLoss: 1.0850,
  takeProfit: 1.0950,
  comment: 'ML Bot Trade'
});
```

---

## 5. Admin Dashboard

### Features

#### Access Control
- Admin and Super Admin roles
- RLS policies: Admins can view ALL data
- Regular users can only see their own data

#### Dashboard Stats
- Total Users
- Total Bots (Active/Inactive)
- Total Trades
- Total Profit
- Platform Health Metrics
- API Request Count

#### User Management
- View all registered users
- Filter by role, subscription tier
- Export user data to CSV
- View user details (bots, trades, profit)
- Suspend/unsuspend users
- Change subscription tiers

#### Bot Monitoring
- View all bots across platform
- Bot performance leaderboard
- Health checks and error monitoring
- Force pause/stop bots if needed

#### Trade Monitoring
- Real-time trade feed
- Filter by user, bot, symbol, profit/loss
- Suspicious activity detection
- Trade logs with execution details

#### Platform Analytics
- Growth charts (users, bots, trades over time)
- Revenue tracking (if subscription enabled)
- Most popular strategies
- Success rate by strategy type
- Demo vs Live account distribution
- Broker distribution analysis

#### System Health
- Database size and growth
- API response time monitoring
- Error rate tracking
- Active connections count
- Uptime percentage

### Access Admin Dashboard

Navigate to `/admin` route. Only users with `role = 'admin'` or `role = 'super_admin'` can access.

To set a user as admin, update the profiles table:

```sql
UPDATE profiles
SET role = 'admin'
WHERE id = 'user_uuid_here';
```

---

## 6. ML System Architecture

### Planned Implementation (Next Phase)

#### Data Collection Pipeline
1. Fetch 10 years of historical data via MetaAPI
2. Store in `historical_candles` table
3. Calculate indicators for each candle
4. Store market conditions snapshots
5. Fetch and store news events from ForexFactory API

#### Model Training Pipeline
1. Prepare feature vectors from historical data
2. Split: 70% train, 15% validation, 15% test
3. Train CNN-LSTM model for pattern recognition
4. Train DQN agent for trading decisions
5. Combine into ensemble model
6. Save model to `ml_models` table
7. Track training in `ml_training_sessions`

#### Prediction Service
1. Real-time candle data streaming
2. Calculate features for current market state
3. Load production ML model
4. Generate prediction (Buy/Sell/Hold + confidence)
5. Store prediction in `ml_predictions`
6. Execute trade if confidence > threshold

#### Auto-Trading Workflow
1. ML model predicts trade signal
2. Money management calculates optimal lot size
3. Check account risk (margin, free margin)
4. Execute trade via MetaAPI
5. Monitor trade real-time
6. Close trade when ML signal reverses or hit SL/TP
7. Store experience in `ml_experiences` table
8. Update pattern performance statistics

#### Self-Learning Loop
1. After trade closes, analyze outcome
2. Compare prediction vs actual result
3. Update `ml_predictions` with actual outcome
4. Feed experience to RL agent (state, action, reward)
5. Store in experience replay buffer
6. Retrain model weekly with new data
7. A/B test new model vs current model
8. Deploy if performance improvement > 10%

#### Pattern Learning
1. Track each candlestick pattern occurrence
2. Record trade outcome for that pattern
3. Update pattern success rate in `pattern_performance`
4. Adjust model confidence based on pattern history
5. Avoid patterns with low success rate

#### News Impact Learning
1. When news event occurs, record price before
2. Track price at 1h, 4h, 1d after event
3. Calculate volatility spike and direction
4. Store in `news_impact_history`
5. Build probability matrix: News Type → Price Movement
6. Auto-pause trading before high-impact news
7. Resume after volatility normalizes

---

## 7. Usage Guide

### For Regular Users

#### Step 1: Create MT5 Account Connection
1. Go to "MT5 Accounts" page
2. Click "Add Account"
3. Enter login, password, server, account type
4. Save (will auto-connect via MetaAPI)

#### Step 2: Create a Bot
1. Go to "Create Bot" page
2. Choose strategy type (EMA Crossover, Scalping, ML-Powered, etc.)
3. Configure basic settings:
   - Symbol (EURUSD, XAUUSD, etc.)
   - Timeframe (M15, H1, H4, D1)
   - Stop Loss and Take Profit pips

#### Step 3: Configure Money Management
In the bot settings:
- **Position Sizing Method**: Choose risk_percent (recommended)
- **Risk Percent**: 1-2% per trade (conservative)
- **Use Dynamic Sizing**: Enable
- **Consecutive Loss Reduction**: 50% (halve lot after loss)
- **Max Position Size**: Set based on your capital

#### Step 4: Enable Advanced Features
- **Use News Filter**: Enable to avoid trading during high-impact news
- **Auto Stop**: Enable to pause bot after X consecutive losses
- **Trailing Stop**: Set trailing stop in pips

#### Step 5: Activate Bot
- Review all settings
- Click "Activate Bot"
- Bot will start trading automatically via MetaAPI

#### Step 6: Monitor Performance
- Go to "Monitor" page
- View real-time trades
- Check P&L, win rate, drawdown
- Review trade logs

### For Admins

#### Access Admin Dashboard
1. Navigate to `/admin`
2. View platform overview and statistics

#### Manage Users
1. Click "Users" tab
2. View all users, their tier, bots count
3. Export user data for analysis
4. Suspend users if needed

#### Monitor Platform Health
1. Check error rate, API response time
2. View active connections
3. Ensure all systems operational

#### ML Model Management (Future)
1. View all ML models and their performance
2. Trigger training sessions
3. Compare model versions
4. Deploy best-performing models
5. Rollback if needed

---

## 8. API Integration Points

### Supabase Functions (To Be Created)

#### Data Collection
- `fetch-historical-candles`: Download OHLCV data via MetaAPI
- `fetch-news-events`: Scrape ForexFactory/Investing.com
- `calculate-market-conditions`: Compute indicators for all candles

#### ML Training
- `train-ml-model`: Train LSTM/DQN model with historical data
- `evaluate-model`: Test model on validation set
- `deploy-model`: Promote model to production status

#### Prediction Service
- `get-ml-prediction`: Get trade signal for current market state
- `execute-trade`: Place trade via MetaAPI with money management
- `close-trade`: Close position when signal reverses

#### Experience Learning
- `record-experience`: Store trade outcome for learning
- `update-pattern-stats`: Update pattern performance statistics
- `retrain-model`: Weekly model retraining with new data

### MetaAPI Endpoints Used
- `createAccount()`: Cloud account provisioning
- `getHistoricalData()`: Download candles
- `subscribeToMarketData()`: Real-time price feed
- `createMarketOrder()`: Execute trades
- `modifyPosition()`: Update SL/TP
- `closePosition()`: Close trades
- `getAccountInfo()`: Account balance, margin

---

## 9. Security Considerations

### Data Protection
- MT5 passwords encrypted with AES-256 (pgcrypto)
- MetaAPI tokens stored in environment variables
- RLS policies: Users can only access their own data
- Admins have read-only access to user data

### Trading Safety
- Pre-trade risk checks prevent over-leveraging
- Margin level must be > 150% before opening trades
- Free margin must be > 30% of balance
- Maximum 2% risk per trade warning
- Auto-pause bot if consecutive losses > threshold
- Auto-pause if drawdown > specified %

### API Security
- Rate limiting on API calls
- Token-based authentication
- HTTPS only (enforced by Supabase)
- SQL injection prevention via parameterized queries

---

## 10. Performance Optimization

### Database Indexes
All critical queries are indexed:
- `(symbol, timeframe, open_time)` on historical_candles
- `(symbol, timestamp)` on market_conditions
- `(user_id)` on all user-owned tables
- `(bot_id)` on trades, experiences, logs
- `(created_at DESC)` on time-series tables

### Query Optimization
- Partition historical_candles by year
- Use `maybeSingle()` instead of `single()` to avoid errors
- Limit result sets (e.g., recent 1000 trades)
- Use RLS policies efficiently

### Caching Strategy
- Cache ML model weights (avoid reloading)
- Cache calculated indicators for recent candles
- Cache symbol specifications
- Use Supabase realtime for live updates

---

## 11. Testing Recommendations

### Unit Tests
- Test money management calculations
- Test technical indicator calculations
- Test candlestick pattern detection
- Test feature vector normalization

### Integration Tests
- Test MetaAPI connection
- Test trade execution workflow
- Test ML prediction pipeline
- Test experience replay storage

### Backtesting
- Test strategies on historical data (2015-2024)
- Measure: win rate, profit factor, Sharpe ratio, max drawdown
- Compare ML strategy vs traditional strategies
- Optimize hyperparameters

### Paper Trading
- Test on demo accounts first
- Monitor for 30 days minimum
- Ensure stable performance
- Check all edge cases (news events, low liquidity, etc.)

### Live Trading
- Start with minimum lot size (0.01)
- Start with low risk (0.5% per trade)
- Monitor closely for first 2 weeks
- Gradually increase position size after proven results

---

## 12. Roadmap

### Phase 1: Foundation (Completed ✅)
- Database schema with 8 new tables
- Money management system
- Technical indicator calculations
- Feature engineering pipeline
- MetaAPI integration service
- Admin dashboard

### Phase 2: ML Training (Next)
- Historical data collection (10 years)
- News events scraping and storage
- CNN-LSTM model training
- DQN agent training
- Model evaluation and backtesting

### Phase 3: Auto-Trading (Week 8-9)
- Real-time prediction service
- Auto-trade execution via MetaAPI
- Risk management integration
- Trade monitoring and logging

### Phase 4: Self-Learning (Week 10-11)
- Experience replay implementation
- Pattern performance tracking
- News impact learning
- Continuous model retraining
- A/B testing framework

### Phase 5: Advanced Features (Week 12+)
- Multi-strategy ensemble
- Portfolio optimization
- Correlation analysis
- Market regime detection
- Sentiment analysis from social media
- Mobile app for monitoring

---

## 13. Support and Maintenance

### Monitoring
- Set up alerts for system errors
- Monitor model performance drift
- Track API usage and costs
- Daily backup of database

### Model Maintenance
- Retrain models weekly with new data
- Monitor prediction accuracy
- Roll back if performance degrades
- Version control all models

### User Support
- FAQ documentation
- Video tutorials
- Email support for issues
- Community forum (optional)

---

## 14. Cost Estimates

### MetaAPI Costs
- Free tier: 1 account, 5 API calls/minute
- Paid tier: $80/month for 5 accounts, unlimited API calls
- Recommended: Start with free tier for testing

### Supabase Costs
- Free tier: 500MB database, 5GB bandwidth
- Pro tier: $25/month for 8GB database, 250GB bandwidth
- Recommended: Pro tier for production

### Total Estimated Cost
- Development: Free (using free tiers)
- Production (100 users): ~$100-150/month
- Production (1000 users): ~$300-500/month

---

## 15. License and Disclaimer

### Important Disclaimer
**Trading forex and financial instruments carries a high level of risk and may not be suitable for all investors. Past performance is not indicative of future results. This software is provided "as is" without warranty of any kind. Users trade at their own risk.**

### Recommendations
- Never trade with money you can't afford to lose
- Start with a demo account
- Backtest thoroughly before live trading
- Use conservative risk management (1-2% per trade)
- Monitor your bots regularly
- Understand market risks and leverage

---

## Contact and Contributing

For questions, issues, or contributions, please reach out to the development team.

**Happy Trading! 🚀📈**
