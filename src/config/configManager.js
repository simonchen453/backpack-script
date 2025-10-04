import fs from 'fs';
import path from 'path';

export class ConfigManager {
  constructor(configPath = './config.json') {
    this.configPath = configPath;
    this.defaultConfig = {
      // 基础交易配置
      symbol: 'BTC_USDC',
      tradeAmount: 0.001,
      maxOrders: 5,
      priceDiffPercent: 0.1,
      
      // 网格交易配置
      gridStrategy: 'auto',
      gridCount: 10,
      gridPriceRange: 0.05,
      gridStepPercent: 0.5,
      gridProfitTarget: 0.02,
      gridRebalanceThreshold: 0.1,
      
      // 风险控制配置
      stopLossPercent: 0.05,
      maxDrawdownPercent: 0.1,
      positionSizePercent: 0.8,
      minBalanceThreshold: 10,
      
      // 监控配置
      monitorInterval: 5000,
      statsInterval: 30000,
      autoRestart: true,
      
      // 日志配置
      logLevel: 'info'
    };
  }

  // 加载配置
  loadConfig() {
    try {
      // 首先从环境变量加载
      const envConfig = this.loadFromEnv();
      
      // 然后尝试从配置文件加载
      let fileConfig = {};
      if (fs.existsSync(this.configPath)) {
        const configData = fs.readFileSync(this.configPath, 'utf8');
        fileConfig = JSON.parse(configData);
      }
      
      // 合并配置，环境变量优先级最高
      const config = {
        ...this.defaultConfig,
        ...fileConfig,
        ...envConfig
      };
      
      // 验证配置
      this.validateConfig(config);
      
      return config;
    } catch (error) {
      console.error('加载配置失败:', error);
      return this.defaultConfig;
    }
  }

  // 从环境变量加载配置
  loadFromEnv() {
    const config = {};
    
    // 基础交易配置
    if (process.env.BTC_SYMBOL) config.symbol = process.env.BTC_SYMBOL;
    if (process.env.TRADE_AMOUNT) config.tradeAmount = parseFloat(process.env.TRADE_AMOUNT);
    if (process.env.MAX_ORDERS) config.maxOrders = parseInt(process.env.MAX_ORDERS);
    if (process.env.PRICE_DIFF_PERCENT) config.priceDiffPercent = parseFloat(process.env.PRICE_DIFF_PERCENT);
    
    // 网格交易配置
    if (process.env.GRID_STRATEGY) config.gridStrategy = process.env.GRID_STRATEGY;
    if (process.env.GRID_COUNT) config.gridCount = parseInt(process.env.GRID_COUNT);
    if (process.env.GRID_PRICE_RANGE) config.gridPriceRange = parseFloat(process.env.GRID_PRICE_RANGE);
    if (process.env.GRID_STEP_PERCENT) config.gridStepPercent = parseFloat(process.env.GRID_STEP_PERCENT);
    if (process.env.GRID_PROFIT_TARGET) config.gridProfitTarget = parseFloat(process.env.GRID_PROFIT_TARGET);
    if (process.env.GRID_REBALANCE_THRESHOLD) config.gridRebalanceThreshold = parseFloat(process.env.GRID_REBALANCE_THRESHOLD);
    
    // 风险控制配置
    if (process.env.STOP_LOSS_PERCENT) config.stopLossPercent = parseFloat(process.env.STOP_LOSS_PERCENT);
    if (process.env.MAX_DRAWDOWN_PERCENT) config.maxDrawdownPercent = parseFloat(process.env.MAX_DRAWDOWN_PERCENT);
    if (process.env.POSITION_SIZE_PERCENT) config.positionSizePercent = parseFloat(process.env.POSITION_SIZE_PERCENT);
    if (process.env.MIN_BALANCE_THRESHOLD) config.minBalanceThreshold = parseFloat(process.env.MIN_BALANCE_THRESHOLD);
    
    // 监控配置
    if (process.env.MONITOR_INTERVAL) config.monitorInterval = parseInt(process.env.MONITOR_INTERVAL);
    if (process.env.STATS_INTERVAL) config.statsInterval = parseInt(process.env.STATS_INTERVAL);
    if (process.env.AUTO_RESTART) config.autoRestart = process.env.AUTO_RESTART === 'true';
    
    // 日志配置
    if (process.env.LOG_LEVEL) config.logLevel = process.env.LOG_LEVEL;
    
    return config;
  }

  // 保存配置到文件
  saveConfig(config) {
    try {
      const configData = JSON.stringify(config, null, 2);
      fs.writeFileSync(this.configPath, configData);
      console.log(`✅ 配置已保存到 ${this.configPath}`);
    } catch (error) {
      console.error('保存配置失败:', error);
    }
  }

  // 验证配置
  validateConfig(config) {
    const errors = [];
    
    // 验证数值范围
    if (config.tradeAmount <= 0) {
      errors.push('交易数量必须大于0');
    }
    
    if (config.maxOrders <= 0 || config.maxOrders > 50) {
      errors.push('最大订单数量必须在1-50之间');
    }
    
    if (config.priceDiffPercent <= 0 || config.priceDiffPercent > 10) {
      errors.push('价格差异百分比必须在0-10%之间');
    }
    
    if (config.gridCount <= 0 || config.gridCount > 100) {
      errors.push('网格数量必须在1-100之间');
    }
    
    if (config.gridPriceRange <= 0 || config.gridPriceRange > 1) {
      errors.push('网格价格区间必须在0-100%之间');
    }
    
    if (config.stopLossPercent < 0 || config.stopLossPercent > 1) {
      errors.push('止损百分比必须在0-100%之间');
    }
    
    if (config.maxDrawdownPercent < 0 || config.maxDrawdownPercent > 1) {
      errors.push('最大回撤百分比必须在0-100%之间');
    }
    
    if (config.positionSizePercent <= 0 || config.positionSizePercent > 1) {
      errors.push('持仓比例必须在0-100%之间');
    }
    
    if (config.monitorInterval < 1000) {
      errors.push('监控间隔不能小于1000ms');
    }
    
    if (errors.length > 0) {
      throw new Error(`配置验证失败:\n${errors.join('\n')}`);
    }
  }

  // 创建示例配置文件
  createExampleConfig() {
    const exampleConfig = {
      ...this.defaultConfig,
      // 添加注释说明
      _comment: "这是Backpack BTC自动网格交易机器人的配置文件",
      _instructions: {
        symbol: "交易对符号，如 BTC_USDC",
        tradeAmount: "每次交易的数量（BTC）",
        maxOrders: "最大同时开放订单数量",
        priceDiffPercent: "价格差异百分比",
        gridStrategy: "网格策略类型：auto（自动）或 manual（手动）",
        gridCount: "网格数量",
        gridPriceRange: "网格价格区间（相对于当前价格的百分比）",
        gridStepPercent: "网格步长百分比",
        gridProfitTarget: "网格利润目标",
        gridRebalanceThreshold: "网格重新平衡阈值",
        stopLossPercent: "止损百分比",
        maxDrawdownPercent: "最大回撤百分比",
        positionSizePercent: "最大持仓比例",
        minBalanceThreshold: "最小余额阈值（USDC）",
        monitorInterval: "监控间隔（毫秒）",
        statsInterval: "统计报告间隔（毫秒）",
        autoRestart: "是否自动重启",
        logLevel: "日志级别：debug, info, warn, error"
      }
    };
    
    this.saveConfig(exampleConfig);
    console.log('📝 示例配置文件已创建');
  }

  // 获取配置摘要
  getConfigSummary(config) {
    return {
      symbol: config.symbol,
      tradeAmount: config.tradeAmount,
      gridStrategy: config.gridStrategy,
      gridCount: config.gridCount,
      stopLossPercent: `${(config.stopLossPercent * 100).toFixed(1)}%`,
      maxDrawdownPercent: `${(config.maxDrawdownPercent * 100).toFixed(1)}%`,
      positionSizePercent: `${(config.positionSizePercent * 100).toFixed(1)}%`,
      autoRestart: config.autoRestart,
      logLevel: config.logLevel
    };
  }
}
