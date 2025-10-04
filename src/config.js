export const DEFAULT_CONFIG = {
  // API 配置
  api: {
    baseURL: 'https://api.backpack.exchange',
    timeout: 30000,
    retryAttempts: 3,
    retryDelay: 1000
  },
  
  // 交易配置
  trading: {
    symbol: 'BTC_USDC',
    tradeAmount: 0.001,
    maxOrders: 5,
    priceDiffPercent: 0.1,
    gridSpacing: 0.05,
    minPrice: 1000,
    maxPrice: 100000
  },
  
  // 风险管理
  risk: {
    maxDailyLoss: 0.1,
    maxPositionSize: 0.01,
    stopLossPercent: 5,
    takeProfitPercent: 10
  },
  
  // 日志配置
  logging: {
    level: 'info',
    enableFileLogging: false,
    logFile: 'trading.log'
  }
};

export function loadConfig() {
  return {
    ...DEFAULT_CONFIG,
    trading: {
      ...DEFAULT_CONFIG.trading,
      symbol: process.env.BTC_SYMBOL || DEFAULT_CONFIG.trading.symbol,
      tradeAmount: parseFloat(process.env.TRADE_AMOUNT) || DEFAULT_CONFIG.trading.tradeAmount,
      maxOrders: parseInt(process.env.MAX_ORDERS) || DEFAULT_CONFIG.trading.maxOrders,
      priceDiffPercent: parseFloat(process.env.PRICE_DIFF_PERCENT) || DEFAULT_CONFIG.trading.priceDiffPercent
    },
    logging: {
      ...DEFAULT_CONFIG.logging,
      level: process.env.LOG_LEVEL || DEFAULT_CONFIG.logging.level
    }
  };
}
