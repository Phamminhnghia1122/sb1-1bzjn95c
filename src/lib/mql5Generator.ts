import type { Database } from './database.types';

type Bot = Database['public']['Tables']['bots']['Row'];

export function generateMQL5Code(bot: Bot): string {
  const config = bot.config_json as any;

  switch (bot.strategy_type) {
    case 'ema_crossover':
      return generateEMACrossover(bot, config);
    case 'scalping':
      return generateScalping(bot, config);
    case 'mean_reversion':
      return generateMeanReversion(bot, config);
    default:
      return generateBasicTemplate(bot);
  }
}

function generateBasicTemplate(bot: Bot): string {
  return `//+------------------------------------------------------------------+
//| ${bot.name}.mq5
//| Bot được tạo tự động bởi MT5 Bot Builder
//| Symbol: ${bot.symbol} | Timeframe: ${bot.timeframe}
//+------------------------------------------------------------------+
#property copyright "MT5 Bot Builder"
#property version   "1.00"
#property strict

// Tham số đầu vào
input double LotSize = ${bot.lot_size};           // Khối lượng giao dịch
input int StopLossPips = ${bot.stop_loss_pips};   // Stop Loss (pips)
input int TakeProfitPips = ${bot.take_profit_pips}; // Take Profit (pips)
input int MaxTrades = ${bot.max_trades};          // Số lệnh tối đa
input bool UseNewsFilter = ${bot.use_news_filter ? 'true' : 'false'}; // Bộ lọc tin tức

// Biến toàn cục
int consecutiveLosses = 0;
double initialBalance = 0;

//+------------------------------------------------------------------+
//| Hàm khởi tạo Expert Advisor
//+------------------------------------------------------------------+
int OnInit()
{
    initialBalance = AccountInfoDouble(ACCOUNT_BALANCE);
    Print("Bot khởi động - Symbol: ${bot.symbol}, Timeframe: ${bot.timeframe}");
    return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Hàm xử lý mỗi tick
//+------------------------------------------------------------------+
void OnTick()
{
    // Kiểm tra điều kiện giao dịch
    if(!IsTradeAllowed()) return;

    // Kiểm tra số lệnh hiện tại
    if(CountOpenPositions() >= MaxTrades) return;

    // Kiểm tra auto-stop
    if(CheckAutoStop()) return;

    // Logic giao dịch
    CheckForSignals();
}

//+------------------------------------------------------------------+
//| Kiểm tra tín hiệu giao dịch
//+------------------------------------------------------------------+
void CheckForSignals()
{
    // TODO: Implement strategy logic here
    Print("Checking for signals...");
}

//+------------------------------------------------------------------+
//| Đếm số lệnh đang mở
//+------------------------------------------------------------------+
int CountOpenPositions()
{
    int count = 0;
    for(int i = PositionsTotal() - 1; i >= 0; i--)
    {
        if(PositionSelectByTicket(PositionGetTicket(i)))
        {
            if(PositionGetString(POSITION_SYMBOL) == _Symbol)
                count++;
        }
    }
    return count;
}

//+------------------------------------------------------------------+
//| Kiểm tra điều kiện auto-stop
//+------------------------------------------------------------------+
bool CheckAutoStop()
{
    ${bot.auto_stop_enabled ? `
    // Kiểm tra thua liên tiếp
    if(consecutiveLosses >= ${bot.auto_stop_consecutive_losses})
    {
        Print("Bot dừng: Thua ", consecutiveLosses, " lần liên tiếp");
        ExpertRemove();
        return true;
    }

    // Kiểm tra drawdown
    double currentBalance = AccountInfoDouble(ACCOUNT_BALANCE);
    double drawdownPercent = ((initialBalance - currentBalance) / initialBalance) * 100;

    if(drawdownPercent >= ${bot.auto_stop_drawdown_percent})
    {
        Print("Bot dừng: Drawdown ", drawdownPercent, "%");
        ExpertRemove();
        return true;
    }
    ` : '// Auto-stop không được bật'}

    return false;
}

//+------------------------------------------------------------------+
//| Mở lệnh Buy
//+------------------------------------------------------------------+
bool OpenBuy()
{
    MqlTradeRequest request;
    MqlTradeResult result;
    ZeroMemory(request);
    ZeroMemory(result);

    double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
    double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
    int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);

    request.action = TRADE_ACTION_DEAL;
    request.symbol = _Symbol;
    request.volume = LotSize;
    request.type = ORDER_TYPE_BUY;
    request.price = ask;
    request.sl = NormalizeDouble(ask - StopLossPips * point * 10, digits);
    request.tp = NormalizeDouble(ask + TakeProfitPips * point * 10, digits);
    request.deviation = 10;
    request.magic = ${Math.floor(Math.random() * 1000000)};
    request.comment = "${bot.name}";

    if(OrderSend(request, result))
    {
        Print("Lệnh BUY mở thành công - Ticket: ", result.order);
        return true;
    }
    else
    {
        Print("Lỗi mở lệnh BUY: ", GetLastError());
        return false;
    }
}

//+------------------------------------------------------------------+
//| Mở lệnh Sell
//+------------------------------------------------------------------+
bool OpenSell()
{
    MqlTradeRequest request;
    MqlTradeResult result;
    ZeroMemory(request);
    ZeroMemory(result);

    double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
    double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
    int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);

    request.action = TRADE_ACTION_DEAL;
    request.symbol = _Symbol;
    request.volume = LotSize;
    request.type = ORDER_TYPE_SELL;
    request.price = bid;
    request.sl = NormalizeDouble(bid + StopLossPips * point * 10, digits);
    request.tp = NormalizeDouble(bid - TakeProfitPips * point * 10, digits);
    request.deviation = 10;
    request.magic = ${Math.floor(Math.random() * 1000000)};
    request.comment = "${bot.name}";

    if(OrderSend(request, result))
    {
        Print("Lệnh SELL mở thành công - Ticket: ", result.order);
        return true;
    }
    else
    {
        Print("Lỗi mở lệnh SELL: ", GetLastError());
        return false;
    }
}

//+------------------------------------------------------------------+
//| Kiểm tra cho phép giao dịch
//+------------------------------------------------------------------+
bool IsTradeAllowed()
{
    ${bot.use_news_filter ? `
    // Kiểm tra bộ lọc tin tức (ví dụ)
    MqlDateTime dt;
    TimeToStruct(TimeCurrent(), dt);

    // Chặn giao dịch vào thứ 6 19:30-20:00 UTC (NFP)
    if(dt.day_of_week == 5 && dt.hour == 19 && dt.min >= 30)
        return false;

    // Chặn giao dịch vào thứ 4 12:30-13:00 UTC (CPI)
    if(dt.day_of_week == 3 && dt.hour == 12 && dt.min >= 30)
        return false;
    ` : '// Bộ lọc tin tức không được bật'}

    return true;
}

//+------------------------------------------------------------------+
`;
}

function generateEMACrossover(bot: Bot, config: any): string {
  const emaFast = config.ema_fast || 9;
  const emaSlow = config.ema_slow || 21;
  const rsiPeriod = config.rsi_period || 14;
  const rsiOversold = config.rsi_oversold || 30;
  const rsiOverbought = config.rsi_overbought || 70;

  return `//+------------------------------------------------------------------+
//| ${bot.name}.mq5
//| Chiến lược: EMA Crossover với RSI Filter
//| Symbol: ${bot.symbol} | Timeframe: ${bot.timeframe}
//+------------------------------------------------------------------+
#property copyright "MT5 Bot Builder"
#property version   "1.00"

// Tham số chiến lược
input int EMAFastPeriod = ${emaFast};          // EMA nhanh
input int EMASlowPeriod = ${emaSlow};          // EMA chậm
input int RSIPeriod = ${rsiPeriod};            // Chu kỳ RSI
input double RSIOversold = ${rsiOversold};     // RSI quá bán
input double RSIOverbought = ${rsiOverbought}; // RSI quá mua

// Tham số giao dịch
input double LotSize = ${bot.lot_size};
input int StopLossPips = ${bot.stop_loss_pips};
input int TakeProfitPips = ${bot.take_profit_pips};
input int MaxTrades = ${bot.max_trades};

// Handles cho indicators
int emaFastHandle;
int emaSlowHandle;
int rsiHandle;

//+------------------------------------------------------------------+
//| Khởi tạo
//+------------------------------------------------------------------+
int OnInit()
{
    // Tạo indicators
    emaFastHandle = iMA(_Symbol, PERIOD_CURRENT, EMAFastPeriod, 0, MODE_EMA, PRICE_CLOSE);
    emaSlowHandle = iMA(_Symbol, PERIOD_CURRENT, EMASlowPeriod, 0, MODE_EMA, PRICE_CLOSE);
    rsiHandle = iRSI(_Symbol, PERIOD_CURRENT, RSIPeriod, PRICE_CLOSE);

    if(emaFastHandle == INVALID_HANDLE || emaSlowHandle == INVALID_HANDLE || rsiHandle == INVALID_HANDLE)
    {
        Print("Lỗi tạo indicators");
        return(INIT_FAILED);
    }

    Print("Bot EMA Crossover khởi động thành công");
    return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Xử lý mỗi tick
//+------------------------------------------------------------------+
void OnTick()
{
    // Kiểm tra nến mới
    static datetime lastBarTime = 0;
    datetime currentBarTime = iTime(_Symbol, PERIOD_CURRENT, 0);

    if(currentBarTime == lastBarTime)
        return;

    lastBarTime = currentBarTime;

    // Kiểm tra số lệnh
    if(CountOpenPositions() >= MaxTrades)
        return;

    // Lấy giá trị indicators
    double emaFast[], emaSlow[], rsi[];
    ArraySetAsSeries(emaFast, true);
    ArraySetAsSeries(emaSlow, true);
    ArraySetAsSeries(rsi, true);

    if(CopyBuffer(emaFastHandle, 0, 0, 3, emaFast) <= 0) return;
    if(CopyBuffer(emaSlowHandle, 0, 0, 3, emaSlow) <= 0) return;
    if(CopyBuffer(rsiHandle, 0, 0, 1, rsi) <= 0) return;

    // Kiểm tra tín hiệu BUY
    // EMA nhanh cắt lên EMA chậm + RSI < quá bán
    if(emaFast[1] > emaSlow[1] && emaFast[2] <= emaSlow[2] && rsi[0] < RSIOversold)
    {
        Print("Tín hiệu BUY - EMA Fast: ", emaFast[1], ", EMA Slow: ", emaSlow[1], ", RSI: ", rsi[0]);
        OpenBuy();
    }

    // Kiểm tra tín hiệu SELL
    // EMA nhanh cắt xuống EMA chậm + RSI > quá mua
    if(emaFast[1] < emaSlow[1] && emaFast[2] >= emaSlow[2] && rsi[0] > RSIOverbought)
    {
        Print("Tín hiệu SELL - EMA Fast: ", emaFast[1], ", EMA Slow: ", emaSlow[1], ", RSI: ", rsi[0]);
        OpenSell();
    }
}

//+------------------------------------------------------------------+
//| Đếm số lệnh đang mở
//+------------------------------------------------------------------+
int CountOpenPositions()
{
    int count = 0;
    for(int i = PositionsTotal() - 1; i >= 0; i--)
    {
        if(PositionSelectByTicket(PositionGetTicket(i)))
        {
            if(PositionGetString(POSITION_SYMBOL) == _Symbol)
                count++;
        }
    }
    return count;
}

//+------------------------------------------------------------------+
//| Mở lệnh Buy
//+------------------------------------------------------------------+
bool OpenBuy()
{
    MqlTradeRequest request;
    MqlTradeResult result;
    ZeroMemory(request);
    ZeroMemory(result);

    double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
    double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
    int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);

    request.action = TRADE_ACTION_DEAL;
    request.symbol = _Symbol;
    request.volume = LotSize;
    request.type = ORDER_TYPE_BUY;
    request.price = ask;
    request.sl = NormalizeDouble(ask - StopLossPips * point * 10, digits);
    request.tp = NormalizeDouble(ask + TakeProfitPips * point * 10, digits);
    request.deviation = 10;
    request.magic = ${Math.floor(Math.random() * 1000000)};
    request.comment = "${bot.name}";

    if(OrderSend(request, result))
    {
        Print("Lệnh BUY mở - Ticket: ", result.order, ", Giá: ", ask);
        return true;
    }

    Print("Lỗi mở BUY: ", GetLastError());
    return false;
}

//+------------------------------------------------------------------+
//| Mở lệnh Sell
//+------------------------------------------------------------------+
bool OpenSell()
{
    MqlTradeRequest request;
    MqlTradeResult result;
    ZeroMemory(request);
    ZeroMemory(result);

    double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
    double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
    int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);

    request.action = TRADE_ACTION_DEAL;
    request.symbol = _Symbol;
    request.volume = LotSize;
    request.type = ORDER_TYPE_SELL;
    request.price = bid;
    request.sl = NormalizeDouble(bid + StopLossPips * point * 10, digits);
    request.tp = NormalizeDouble(bid - TakeProfitPips * point * 10, digits);
    request.deviation = 10;
    request.magic = ${Math.floor(Math.random() * 1000000)};
    request.comment = "${bot.name}";

    if(OrderSend(request, result))
    {
        Print("Lệnh SELL mở - Ticket: ", result.order, ", Giá: ", bid);
        return true;
    }

    Print("Lỗi mở SELL: ", GetLastError());
    return false;
}
//+------------------------------------------------------------------+
`;
}

function generateScalping(bot: Bot, config: any): string {
  const atrPeriod = config.atr_period || 14;
  const atrMultiplierSL = config.atr_multiplier_sl || 1.5;
  const atrMultiplierTP = config.atr_multiplier_tp || 3;

  return `//+------------------------------------------------------------------+
//| ${bot.name}.mq5
//| Chiến lược: Scalping với ATR
//| Symbol: ${bot.symbol} | Timeframe: ${bot.timeframe}
//+------------------------------------------------------------------+
#property copyright "MT5 Bot Builder"
#property version   "1.00"

// Tham số chiến lược
input int ATRPeriod = ${atrPeriod};                    // Chu kỳ ATR
input double ATRMultiplierSL = ${atrMultiplierSL};     // ATR multiplier cho SL
input double ATRMultiplierTP = ${atrMultiplierTP};     // ATR multiplier cho TP

// Tham số giao dịch
input double LotSize = ${bot.lot_size};
input int MaxTrades = ${bot.max_trades};

// Handles
int atrHandle;

//+------------------------------------------------------------------+
//| Khởi tạo
//+------------------------------------------------------------------+
int OnInit()
{
    atrHandle = iATR(_Symbol, PERIOD_CURRENT, ATRPeriod);

    if(atrHandle == INVALID_HANDLE)
    {
        Print("Lỗi tạo ATR indicator");
        return(INIT_FAILED);
    }

    Print("Bot Scalping khởi động");
    return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Xử lý mỗi tick
//+------------------------------------------------------------------+
void OnTick()
{
    if(CountOpenPositions() >= MaxTrades)
        return;

    // Lấy ATR
    double atr[];
    ArraySetAsSeries(atr, true);

    if(CopyBuffer(atrHandle, 0, 0, 1, atr) <= 0)
        return;

    double currentATR = atr[0];

    // Logic scalping đơn giản: trade theo momentum
    double ma[], close[];
    int maHandle = iMA(_Symbol, PERIOD_CURRENT, 20, 0, MODE_SMA, PRICE_CLOSE);

    ArraySetAsSeries(ma, true);
    ArraySetAsSeries(close, true);

    if(CopyBuffer(maHandle, 0, 0, 1, ma) <= 0) return;
    if(CopyClose(_Symbol, PERIOD_CURRENT, 0, 1, close) <= 0) return;

    // BUY nếu giá trên MA
    if(close[0] > ma[0])
    {
        OpenBuyWithATR(currentATR);
    }
    // SELL nếu giá dưới MA
    else if(close[0] < ma[0])
    {
        OpenSellWithATR(currentATR);
    }
}

//+------------------------------------------------------------------+
//| Đếm số lệnh
//+------------------------------------------------------------------+
int CountOpenPositions()
{
    int count = 0;
    for(int i = PositionsTotal() - 1; i >= 0; i--)
    {
        if(PositionSelectByTicket(PositionGetTicket(i)))
        {
            if(PositionGetString(POSITION_SYMBOL) == _Symbol)
                count++;
        }
    }
    return count;
}

//+------------------------------------------------------------------+
//| Mở lệnh Buy với ATR
//+------------------------------------------------------------------+
bool OpenBuyWithATR(double atr)
{
    MqlTradeRequest request;
    MqlTradeResult result;
    ZeroMemory(request);
    ZeroMemory(result);

    double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
    int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);

    request.action = TRADE_ACTION_DEAL;
    request.symbol = _Symbol;
    request.volume = LotSize;
    request.type = ORDER_TYPE_BUY;
    request.price = ask;
    request.sl = NormalizeDouble(ask - atr * ATRMultiplierSL, digits);
    request.tp = NormalizeDouble(ask + atr * ATRMultiplierTP, digits);
    request.deviation = 10;
    request.magic = ${Math.floor(Math.random() * 1000000)};
    request.comment = "${bot.name}";

    if(OrderSend(request, result))
    {
        Print("BUY - ATR SL: ", atr * ATRMultiplierSL, ", TP: ", atr * ATRMultiplierTP);
        return true;
    }

    return false;
}

//+------------------------------------------------------------------+
//| Mở lệnh Sell với ATR
//+------------------------------------------------------------------+
bool OpenSellWithATR(double atr)
{
    MqlTradeRequest request;
    MqlTradeResult result;
    ZeroMemory(request);
    ZeroMemory(result);

    double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
    int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);

    request.action = TRADE_ACTION_DEAL;
    request.symbol = _Symbol;
    request.volume = LotSize;
    request.type = ORDER_TYPE_SELL;
    request.price = bid;
    request.sl = NormalizeDouble(bid + atr * ATRMultiplierSL, digits);
    request.tp = NormalizeDouble(bid - atr * ATRMultiplierTP, digits);
    request.deviation = 10;
    request.magic = ${Math.floor(Math.random() * 1000000)};
    request.comment = "${bot.name}";

    if(OrderSend(request, result))
    {
        Print("SELL - ATR SL: ", atr * ATRMultiplierSL, ", TP: ", atr * ATRMultiplierTP);
        return true;
    }

    return false;
}
//+------------------------------------------------------------------+
`;
}

function generateMeanReversion(bot: Bot, config: any): string {
  const bbPeriod = config.bb_period || 20;
  const bbDeviation = config.bb_deviation || 2;
  const rsiPeriod = config.rsi_period || 14;

  return `//+------------------------------------------------------------------+
//| ${bot.name}.mq5
//| Chiến lược: Mean Reversion với Bollinger Bands
//| Symbol: ${bot.symbol} | Timeframe: ${bot.timeframe}
//+------------------------------------------------------------------+
#property copyright "MT5 Bot Builder"
#property version   "1.00"

// Tham số chiến lược
input int BBPeriod = ${bbPeriod};           // Chu kỳ Bollinger Bands
input double BBDeviation = ${bbDeviation};  // Độ lệch chuẩn
input int RSIPeriod = ${rsiPeriod};         // Chu kỳ RSI

// Tham số giao dịch
input double LotSize = ${bot.lot_size};
input int StopLossPips = ${bot.stop_loss_pips};
input int TakeProfitPips = ${bot.take_profit_pips};
input int MaxTrades = ${bot.max_trades};

// Handles
int bbHandle;
int rsiHandle;

//+------------------------------------------------------------------+
//| Khởi tạo
//+------------------------------------------------------------------+
int OnInit()
{
    bbHandle = iBands(_Symbol, PERIOD_CURRENT, BBPeriod, 0, BBDeviation, PRICE_CLOSE);
    rsiHandle = iRSI(_Symbol, PERIOD_CURRENT, RSIPeriod, PRICE_CLOSE);

    if(bbHandle == INVALID_HANDLE || rsiHandle == INVALID_HANDLE)
    {
        Print("Lỗi tạo indicators");
        return(INIT_FAILED);
    }

    Print("Bot Mean Reversion khởi động");
    return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Xử lý mỗi tick
//+------------------------------------------------------------------+
void OnTick()
{
    static datetime lastBarTime = 0;
    datetime currentBarTime = iTime(_Symbol, PERIOD_CURRENT, 0);

    if(currentBarTime == lastBarTime)
        return;

    lastBarTime = currentBarTime;

    if(CountOpenPositions() >= MaxTrades)
        return;

    // Lấy giá trị Bollinger Bands
    double bbUpper[], bbMiddle[], bbLower[], rsi[], close[];
    ArraySetAsSeries(bbUpper, true);
    ArraySetAsSeries(bbMiddle, true);
    ArraySetAsSeries(bbLower, true);
    ArraySetAsSeries(rsi, true);
    ArraySetAsSeries(close, true);

    if(CopyBuffer(bbHandle, 1, 0, 1, bbUpper) <= 0) return;
    if(CopyBuffer(bbHandle, 0, 0, 1, bbMiddle) <= 0) return;
    if(CopyBuffer(bbHandle, 2, 0, 1, bbLower) <= 0) return;
    if(CopyBuffer(rsiHandle, 0, 0, 1, rsi) <= 0) return;
    if(CopyClose(_Symbol, PERIOD_CURRENT, 0, 1, close) <= 0) return;

    // Tín hiệu BUY: Giá chạm Lower Band + RSI < 30
    if(close[0] <= bbLower[0] && rsi[0] < 30)
    {
        Print("Mean Reversion BUY - Giá: ", close[0], ", Lower BB: ", bbLower[0], ", RSI: ", rsi[0]);
        OpenBuy();
    }

    // Tín hiệu SELL: Giá chạm Upper Band + RSI > 70
    if(close[0] >= bbUpper[0] && rsi[0] > 70)
    {
        Print("Mean Reversion SELL - Giá: ", close[0], ", Upper BB: ", bbUpper[0], ", RSI: ", rsi[0]);
        OpenSell();
    }
}

//+------------------------------------------------------------------+
//| Đếm số lệnh
//+------------------------------------------------------------------+
int CountOpenPositions()
{
    int count = 0;
    for(int i = PositionsTotal() - 1; i >= 0; i--)
    {
        if(PositionSelectByTicket(PositionGetTicket(i)))
        {
            if(PositionGetString(POSITION_SYMBOL) == _Symbol)
                count++;
        }
    }
    return count;
}

//+------------------------------------------------------------------+
//| Mở lệnh Buy
//+------------------------------------------------------------------+
bool OpenBuy()
{
    MqlTradeRequest request;
    MqlTradeResult result;
    ZeroMemory(request);
    ZeroMemory(result);

    double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
    double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
    int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);

    request.action = TRADE_ACTION_DEAL;
    request.symbol = _Symbol;
    request.volume = LotSize;
    request.type = ORDER_TYPE_BUY;
    request.price = ask;
    request.sl = NormalizeDouble(ask - StopLossPips * point * 10, digits);
    request.tp = NormalizeDouble(ask + TakeProfitPips * point * 10, digits);
    request.deviation = 10;
    request.magic = ${Math.floor(Math.random() * 1000000)};
    request.comment = "${bot.name}";

    return OrderSend(request, result);
}

//+------------------------------------------------------------------+
//| Mở lệnh Sell
//+------------------------------------------------------------------+
bool OpenSell()
{
    MqlTradeRequest request;
    MqlTradeResult result;
    ZeroMemory(request);
    ZeroMemory(result);

    double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
    double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
    int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);

    request.action = TRADE_ACTION_DEAL;
    request.symbol = _Symbol;
    request.volume = LotSize;
    request.type = ORDER_TYPE_SELL;
    request.price = bid;
    request.sl = NormalizeDouble(bid + StopLossPips * point * 10, digits);
    request.tp = NormalizeDouble(bid - TakeProfitPips * point * 10, digits);
    request.deviation = 10;
    request.magic = ${Math.floor(Math.random() * 1000000)};
    request.comment = "${bot.name}";

    return OrderSend(request, result);
}
//+------------------------------------------------------------------+
`;
}
