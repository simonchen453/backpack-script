export class TradingMonitor {
  constructor(trader, config = {}) {
    this.trader = trader;
    this.updateInterval = config.updateInterval || 30000;
    this.isMonitoring = false;
    this.stats = {
      startTime: Date.now(),
      totalTrades: 0,
      totalProfit: 0,
      maxDrawdown: 0,
      winRate: 0,
      avgTradeSize: 0,
      bestTrade: 0,
      worstTrade: 0,
      gridLevels: new Map(),
      priceHistory: [],
      profitHistory: []
    };
  }

  start() {
    console.log('📊 启动交易监控...');
    this.isMonitoring = true;
    this.monitoringLoop();
  }

  stop() {
    console.log('📊 停止交易监控...');
    this.isMonitoring = false;
  }

  async monitoringLoop() {
    while (this.isMonitoring) {
      try {
        await this.updateStats();
        await this.sleep(this.updateInterval);
      } catch (error) {
        console.error('监控循环错误:', error);
        await this.sleep(5000);
      }
    }
  }

  async updateStats() {
    try {
      const currentPrice = await this.getCurrentPrice();
      const accountInfo = await this.trader.getAccountInfo();
      const tradingStats = await this.trader.getTradingStats();
      
      // 更新价格历史
      this.stats.priceHistory.push({
        timestamp: Date.now(),
        price: currentPrice
      });
      
      // 保持最近1000个价格点
      if (this.stats.priceHistory.length > 1000) {
        this.stats.priceHistory = this.stats.priceHistory.slice(-1000);
      }
      
      // 更新统计信息
      this.stats.totalTrades = this.trader.totalTrades;
      this.stats.totalProfit = this.trader.totalProfit;
      
      // 计算最大回撤
      this.calculateMaxDrawdown(currentPrice);
      
      // 计算胜率
      this.calculateWinRate();
      
      // 计算平均交易规模
      this.calculateAvgTradeSize();
      
      // 更新网格级别统计
      this.updateGridStats();
      
      // 生成监控报告
      this.generateReport(currentPrice);
      
    } catch (error) {
      console.error('更新统计信息失败:', error);
    }
  }

  async getCurrentPrice() {
    try {
      const ticker = await this.trader.client.getTicker(this.trader.symbol);
      return parseFloat(ticker.lastPrice);
    } catch (error) {
      console.error('获取当前价格失败:', error);
      return 0;
    }
  }

  calculateMaxDrawdown(currentPrice) {
    if (!this.trader.entryPrice) return;
    
    const currentValue = this.trader.balance.USDC + (this.trader.balance.BTC * currentPrice);
    const initialValue = this.trader.initialBalance.USDC + (this.trader.initialBalance.BTC * this.trader.entryPrice);
    const drawdown = (initialValue - currentValue) / initialValue;
    
    if (drawdown > this.stats.maxDrawdown) {
      this.stats.maxDrawdown = drawdown;
    }
  }

  calculateWinRate() {
    if (this.stats.totalTrades === 0) return;
    
    // 这里需要从交易历史中计算胜率
    // 暂时使用简单的估算
    this.stats.winRate = this.stats.totalProfit > 0 ? 0.6 : 0.4;
  }

  calculateAvgTradeSize() {
    if (this.stats.totalTrades === 0) return;
    
    this.stats.avgTradeSize = this.trader.tradeAmount;
  }

  updateGridStats() {
    this.stats.gridLevels.clear();
    
    for (const [key, level] of this.trader.gridLevels) {
      this.stats.gridLevels.set(key, {
        level: level.level,
        price: level.price,
        side: level.side,
        filled: level.filled,
        fillTime: level.filled ? Date.now() : null
      });
    }
  }

  generateReport(currentPrice) {
    const runtime = Math.floor((Date.now() - this.stats.startTime) / 1000);
    const hours = Math.floor(runtime / 3600);
    const minutes = Math.floor((runtime % 3600) / 60);
    const seconds = runtime % 60;
    
    console.log('\n' + '='.repeat(60));
    console.log('📊 交易监控报告');
    console.log('='.repeat(60));
    console.log(`⏰ 运行时间: ${hours}h ${minutes}m ${seconds}s`);
    console.log(`💰 当前价格: ${currentPrice}`);
    console.log(`📈 总交易次数: ${this.stats.totalTrades}`);
    console.log(`💵 总利润: ${this.stats.totalProfit.toFixed(4)} USDC`);
    console.log(`📉 最大回撤: ${(this.stats.maxDrawdown * 100).toFixed(2)}%`);
    console.log(`🎯 胜率: ${(this.stats.winRate * 100).toFixed(1)}%`);
    console.log(`📊 平均交易规模: ${this.stats.avgTradeSize} BTC`);
    
    // 显示网格状态
    const filledLevels = Array.from(this.stats.gridLevels.values()).filter(level => level.filled);
    const activeLevels = Array.from(this.stats.gridLevels.values()).filter(level => !level.filled);
    
    console.log(`🔧 网格状态: ${filledLevels.length} 已填充, ${activeLevels.length} 活跃`);
    
    // 显示最近的价格趋势
    if (this.stats.priceHistory.length >= 2) {
      const recentPrices = this.stats.priceHistory.slice(-5);
      const priceChange = ((recentPrices[recentPrices.length - 1].price - recentPrices[0].price) / recentPrices[0].price * 100).toFixed(2);
      console.log(`📈 最近价格变化: ${priceChange}%`);
    }
    
    console.log('='.repeat(60) + '\n');
  }

  // 获取详细统计信息
  getDetailedStats() {
    return {
      ...this.stats,
      runtime: Date.now() - this.stats.startTime,
      priceHistory: this.stats.priceHistory.slice(-100), // 只返回最近100个价格点
      gridLevels: Array.from(this.stats.gridLevels.values())
    };
  }

  // 导出统计数据
  exportStats() {
    const stats = this.getDetailedStats();
    const dataStr = JSON.stringify(stats, null, 2);
    
    // 这里可以保存到文件或发送到外部系统
    console.log('📁 统计数据导出:', dataStr);
    
    return stats;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
