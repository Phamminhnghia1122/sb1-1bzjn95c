import type { Database } from './database.types';

type MT5Account = Database['public']['Tables']['mt5_accounts']['Row'];

interface PositionSizeParams {
  accountBalance: number;
  riskPercent: number;
  stopLossPips: number;
  symbol: string;
  accountCurrency?: string;
  leverage?: number;
}

interface PositionSizeResult {
  recommendedLotSize: number;
  riskAmount: number;
  pipValue: number;
  marginRequired: number;
  maxLossAmount: number;
  warnings: string[];
}

interface KellyParams {
  winRate: number;
  avgWin: number;
  avgLoss: number;
  accountBalance: number;
  stopLossPips: number;
  symbol: string;
}

const SYMBOL_SPECS: Record<string, {
  contractSize: number;
  pipValue: number;
  tickSize: number;
  minLot: number;
  maxLot: number;
  lotStep: number;
}> = {
  EURUSD: { contractSize: 100000, pipValue: 10, tickSize: 0.00001, minLot: 0.01, maxLot: 100, lotStep: 0.01 },
  GBPUSD: { contractSize: 100000, pipValue: 10, tickSize: 0.00001, minLot: 0.01, maxLot: 100, lotStep: 0.01 },
  USDJPY: { contractSize: 100000, pipValue: 9.09, tickSize: 0.001, minLot: 0.01, maxLot: 100, lotStep: 0.01 },
  AUDUSD: { contractSize: 100000, pipValue: 10, tickSize: 0.00001, minLot: 0.01, maxLot: 100, lotStep: 0.01 },
  USDCAD: { contractSize: 100000, pipValue: 8.33, tickSize: 0.00001, minLot: 0.01, maxLot: 100, lotStep: 0.01 },
  USDCHF: { contractSize: 100000, pipValue: 11.11, tickSize: 0.00001, minLot: 0.01, maxLot: 100, lotStep: 0.01 },
  NZDUSD: { contractSize: 100000, pipValue: 10, tickSize: 0.00001, minLot: 0.01, maxLot: 100, lotStep: 0.01 },
  XAUUSD: { contractSize: 100, pipValue: 1, tickSize: 0.01, minLot: 0.01, maxLot: 100, lotStep: 0.01 },
  BTCUSD: { contractSize: 1, pipValue: 1, tickSize: 0.01, minLot: 0.01, maxLot: 100, lotStep: 0.01 },
  ETHUSD: { contractSize: 1, pipValue: 1, tickSize: 0.01, minLot: 0.01, maxLot: 100, lotStep: 0.01 },
};

export function calculatePositionSize(params: PositionSizeParams): PositionSizeResult {
  const {
    accountBalance,
    riskPercent,
    stopLossPips,
    symbol,
    leverage = 100
  } = params;

  const warnings: string[] = [];
  const symbolSpec = SYMBOL_SPECS[symbol] || SYMBOL_SPECS.EURUSD;

  const riskAmount = (accountBalance * riskPercent) / 100;

  const pipValue = symbolSpec.pipValue;
  const totalRiskInPips = stopLossPips * pipValue;

  let lotSize = riskAmount / totalRiskInPips;

  lotSize = Math.max(symbolSpec.minLot, Math.min(symbolSpec.maxLot, lotSize));
  lotSize = Math.round(lotSize / symbolSpec.lotStep) * symbolSpec.lotStep;

  const marginRequired = (lotSize * symbolSpec.contractSize) / leverage;
  const maxLossAmount = lotSize * totalRiskInPips;

  if (maxLossAmount > accountBalance * 0.02) {
    warnings.push(`Risk amount (${maxLossAmount.toFixed(2)}) exceeds 2% of account balance`);
  }

  if (marginRequired > accountBalance * 0.3) {
    warnings.push(`Margin required (${marginRequired.toFixed(2)}) exceeds 30% of account balance`);
  }

  if (lotSize === symbolSpec.minLot) {
    warnings.push(`Position size at minimum limit (${symbolSpec.minLot})`);
  }

  if (lotSize === symbolSpec.maxLot) {
    warnings.push(`Position size at maximum limit (${symbolSpec.maxLot})`);
  }

  return {
    recommendedLotSize: parseFloat(lotSize.toFixed(2)),
    riskAmount: parseFloat(riskAmount.toFixed(2)),
    pipValue: parseFloat(pipValue.toFixed(2)),
    marginRequired: parseFloat(marginRequired.toFixed(2)),
    maxLossAmount: parseFloat(maxLossAmount.toFixed(2)),
    warnings
  };
}

export function calculateKellyCriterion(params: KellyParams): number {
  const { winRate, avgWin, avgLoss, accountBalance, stopLossPips, symbol } = params;

  if (winRate <= 0 || winRate >= 1 || avgLoss <= 0) {
    return 0.01;
  }

  const lossRate = 1 - winRate;
  const winLossRatio = avgWin / Math.abs(avgLoss);

  const kellyPercent = (winRate * winLossRatio - lossRate) / winLossRatio;

  const kellyFraction = 0.25;
  const adjustedKelly = Math.max(0, Math.min(kellyPercent * kellyFraction, 0.05));

  const positionSize = calculatePositionSize({
    accountBalance,
    riskPercent: adjustedKelly * 100,
    stopLossPips,
    symbol
  });

  return positionSize.recommendedLotSize;
}

export function calculateDynamicLotSize(
  method: string,
  accountBalance: number,
  riskPercent: number,
  stopLossPips: number,
  symbol: string,
  consecutiveLosses: number = 0,
  winRate?: number,
  avgWin?: number,
  avgLoss?: number
): number {
  const symbolSpec = SYMBOL_SPECS[symbol] || SYMBOL_SPECS.EURUSD;

  switch (method) {
    case 'fixed':
      return symbolSpec.minLot;

    case 'risk_percent':
      return calculatePositionSize({
        accountBalance,
        riskPercent,
        stopLossPips,
        symbol
      }).recommendedLotSize;

    case 'kelly':
      if (winRate && avgWin && avgLoss) {
        return calculateKellyCriterion({
          winRate,
          avgWin,
          avgLoss,
          accountBalance,
          stopLossPips,
          symbol
        });
      }
      return calculatePositionSize({
        accountBalance,
        riskPercent,
        stopLossPips,
        symbol
      }).recommendedLotSize;

    case 'martingale':
      const martingaleLot = symbolSpec.minLot * Math.pow(2, consecutiveLosses);
      return Math.min(martingaleLot, symbolSpec.maxLot);

    case 'anti_martingale':
      if (consecutiveLosses > 0) {
        const reducedRisk = riskPercent * Math.pow(0.5, consecutiveLosses);
        return calculatePositionSize({
          accountBalance,
          riskPercent: reducedRisk,
          stopLossPips,
          symbol
        }).recommendedLotSize;
      }
      return calculatePositionSize({
        accountBalance,
        riskPercent: riskPercent * 1.5,
        stopLossPips,
        symbol
      }).recommendedLotSize;

    default:
      return calculatePositionSize({
        accountBalance,
        riskPercent,
        stopLossPips,
        symbol
      }).recommendedLotSize;
  }
}

export function checkAccountRisk(account: MT5Account, newTradeMargin: number): {
  canTrade: boolean;
  reason?: string;
  marginLevel: number;
  freeMarginPercent: number;
} {
  const freeMarginPercent = (account.free_margin / account.balance) * 100;
  const newMarginLevel = account.equity / (account.margin + newTradeMargin) * 100;

  if (account.margin_level < 100 && account.margin > 0) {
    return {
      canTrade: false,
      reason: 'Margin level below 100%. Account at risk of stop out.',
      marginLevel: account.margin_level,
      freeMarginPercent
    };
  }

  if (newMarginLevel < 150) {
    return {
      canTrade: false,
      reason: 'New trade would bring margin level below 150%. Too risky.',
      marginLevel: newMarginLevel,
      freeMarginPercent
    };
  }

  if (freeMarginPercent < 30) {
    return {
      canTrade: false,
      reason: 'Free margin below 30% of balance. Insufficient funds.',
      marginLevel: account.margin_level,
      freeMarginPercent
    };
  }

  if (account.free_margin < newTradeMargin) {
    return {
      canTrade: false,
      reason: 'Insufficient free margin for this trade.',
      marginLevel: account.margin_level,
      freeMarginPercent
    };
  }

  return {
    canTrade: true,
    marginLevel: newMarginLevel,
    freeMarginPercent
  };
}

export function calculateOptimalRiskPercent(
  totalTrades: number,
  winningTrades: number,
  totalProfit: number,
  maxDrawdownPercent: number
): number {
  if (totalTrades < 10) {
    return 1.0;
  }

  const winRate = winningTrades / totalTrades;

  if (winRate < 0.4) {
    return 0.5;
  } else if (winRate < 0.5) {
    return 0.75;
  } else if (winRate < 0.6) {
    return 1.0;
  } else if (winRate < 0.7) {
    return 1.5;
  } else {
    return 2.0;
  }
}

export function formatLotSize(lotSize: number): number {
  return Math.round(lotSize * 100) / 100;
}

export function getSymbolInfo(symbol: string) {
  return SYMBOL_SPECS[symbol] || SYMBOL_SPECS.EURUSD;
}
