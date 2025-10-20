import MetaApi from 'metaapi.cloud-sdk';

interface MT5ConnectionConfig {
  login: string;
  password: string;
  server: string;
  platform: 'mt5';
}

interface TradeRequest {
  symbol: string;
  actionType: 'ORDER_TYPE_BUY' | 'ORDER_TYPE_SELL';
  volume: number;
  stopLoss?: number;
  takeProfit?: number;
  comment?: string;
}

interface AccountInfo {
  balance: number;
  equity: number;
  margin: number;
  freeMargin: number;
  marginLevel: number;
  currency: string;
}

class MetaAPIService {
  private api: any;
  private token: string;

  constructor(token: string) {
    this.token = token;
    this.api = new MetaApi(token);
  }

  async createAccount(config: MT5ConnectionConfig, name: string): Promise<string> {
    try {
      const provisioningProfile = await this.api.provisioningProfileApi.getProvisioningProfile(
        config.server
      );

      const account = await this.api.metatraderAccountApi.createAccount({
        name: name,
        type: 'cloud',
        login: config.login,
        password: config.password,
        server: config.server,
        platform: 'mt5',
        provisioningProfileId: provisioningProfile.id,
        magic: 123456
      });

      return account.id;
    } catch (error) {
      console.error('Error creating MetaAPI account:', error);
      throw error;
    }
  }

  async connectAccount(accountId: string): Promise<any> {
    try {
      const account = await this.api.metatraderAccountApi.getAccount(accountId);

      await account.deploy();

      await account.waitConnected();

      const connection = account.getStreamingConnection();
      await connection.connect();

      await connection.waitSynchronized();

      return connection;
    } catch (error) {
      console.error('Error connecting to account:', error);
      throw error;
    }
  }

  async getAccountInfo(accountId: string): Promise<AccountInfo> {
    try {
      const connection = await this.connectAccount(accountId);
      const accountInfo = connection.terminalState.accountInformation;

      return {
        balance: accountInfo.balance,
        equity: accountInfo.equity,
        margin: accountInfo.margin,
        freeMargin: accountInfo.freeMargin,
        marginLevel: accountInfo.marginLevel,
        currency: accountInfo.currency
      };
    } catch (error) {
      console.error('Error getting account info:', error);
      throw error;
    }
  }

  async getHistoricalCandles(
    accountId: string,
    symbol: string,
    timeframe: string,
    startTime: Date,
    limit: number = 1000
  ): Promise<any[]> {
    try {
      const connection = await this.connectAccount(accountId);

      const candles = await connection.getHistoricalCandles(
        symbol,
        timeframe,
        startTime,
        limit
      );

      return candles;
    } catch (error) {
      console.error('Error fetching historical candles:', error);
      throw error;
    }
  }

  async placeTrade(accountId: string, trade: TradeRequest): Promise<any> {
    try {
      const connection = await this.connectAccount(accountId);

      const result = await connection.createMarketBuyOrder(
        trade.symbol,
        trade.volume,
        trade.stopLoss,
        trade.takeProfit,
        {
          comment: trade.comment
        }
      );

      return result;
    } catch (error) {
      console.error('Error placing trade:', error);
      throw error;
    }
  }

  async closeTrade(accountId: string, positionId: string): Promise<any> {
    try {
      const connection = await this.connectAccount(accountId);

      const result = await connection.closePosition(positionId);

      return result;
    } catch (error) {
      console.error('Error closing trade:', error);
      throw error;
    }
  }

  async getOpenPositions(accountId: string): Promise<any[]> {
    try {
      const connection = await this.connectAccount(accountId);
      const positions = connection.terminalState.positions;

      return positions;
    } catch (error) {
      console.error('Error getting open positions:', error);
      throw error;
    }
  }

  async subscribeToMarketData(
    accountId: string,
    symbol: string,
    callback: (tick: any) => void
  ): Promise<void> {
    try {
      const connection = await this.connectAccount(accountId);

      const listener = {
        onSymbolPriceUpdated: (instanceIndex: number, price: any) => {
          if (price.symbol === symbol) {
            callback(price);
          }
        }
      };

      connection.addSynchronizationListener(listener);

      await connection.subscribeToMarketData(symbol);
    } catch (error) {
      console.error('Error subscribing to market data:', error);
      throw error;
    }
  }

  async modifyPosition(
    accountId: string,
    positionId: string,
    stopLoss?: number,
    takeProfit?: number
  ): Promise<any> {
    try {
      const connection = await this.connectAccount(accountId);

      const result = await connection.modifyPosition(positionId, stopLoss, takeProfit);

      return result;
    } catch (error) {
      console.error('Error modifying position:', error);
      throw error;
    }
  }

  async removeAccount(accountId: string): Promise<void> {
    try {
      await this.api.metatraderAccountApi.deleteAccount(accountId);
    } catch (error) {
      console.error('Error removing account:', error);
      throw error;
    }
  }
}

export default MetaAPIService;

export function getMetaAPIToken(): string {
  return import.meta.env.VITE_METAAPI_TOKEN || '';
}

export function createMetaAPIService(): MetaAPIService {
  const token = getMetaAPIToken();
  if (!token) {
    throw new Error('MetaAPI token not configured');
  }
  return new MetaAPIService(token);
}
