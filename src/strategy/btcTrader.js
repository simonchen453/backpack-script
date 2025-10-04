import { BackpackClient } from '../api/backpackClient.js';
import { TradingMonitor } from '../monitoring/tradingMonitor.js';

export class BTCTrader {
  constructor(apiKey, privateKey, publicKey, config = {}) {
    this.client = new BackpackClient(apiKey, privateKey, publicKey);
    
    // 基础配置
    this.symbol = config.symbol || 'BTC_USDC';
    this.tradeAmount = config.tradeAmount || 0.001;
    this.maxOrders = config.maxOrders || 5;
    this.priceDiffPercent = config.priceDiffPercent || 0.1;
    
    // 网格交易配置
    this.gridStrategy = config.gridStrategy || 'auto';
    this.gridCount = config.gridCount || 10;
    this.gridPriceRange = config.gridPriceRange || 0.05;
    this.gridStepPercent = config.gridStepPercent || 0.5;
    this.gridProfitTarget = config.gridProfitTarget || 0.02;
    this.gridRebalanceThreshold = config.gridRebalanceThreshold || 0.1;
    
    // 风险控制配置
    this.stopLossPercent = config.stopLossPercent || 0.05;
    this.maxDrawdownPercent = config.maxDrawdownPercent || 0.1;
    this.positionSizePercent = config.positionSizePercent || 0.8;
    this.minBalanceThreshold = config.minBalanceThreshold || 10;
    
    // 监控配置
    this.monitorInterval = config.monitorInterval || 5000;
    this.statsInterval = config.statsInterval || 30000;
    this.autoRestart = config.autoRestart || false;
    
    // 状态管理
    this.isRunning = false;
    this.orders = new Map();
    this.gridLevels = new Map();
    this.entryPrice = null;
    this.highestPrice = null;
    this.lowestPrice = null;
    this.totalProfit = 0;
    this.totalTrades = 0;
    this.startTime = null;
    this.lastStatsTime = 0;
    this.balance = { USDC: 0, BTC: 0 };
    this.initialBalance = null;
    
    // 初始化监控器
    this.monitor = new TradingMonitor(this, {
      updateInterval: this.statsInterval
    });
  }

  async start() {
    console.log('🚀 BTC自动网格交易机器人启动...');
    this.isRunning = true;
    this.startTime = Date.now();
    
    try {
      await this.initialize();
      await this.initializeGrid();
      
      // 启动监控器
      this.monitor.start();
      
      await this.tradingLoop();
    } catch (error) {
      console.error('交易机器人启动失败:', error);
      this.isRunning = false;
      this.monitor.stop();
      if (this.autoRestart) {
        console.log('🔄 自动重启中...');
        setTimeout(() => this.start(), 10000);
      }
    }
  }

  stop() {
    console.log('🛑 BTC交易机器人停止...');
    this.isRunning = false;
    this.monitor.stop();
  }

  async initialize() {
    console.log('📊 初始化交易环境...');
    
    try {
      const account = await this.client.getAccount();
      console.log('账户信息:', account);
      
      const balances = await this.client.getBalances();
      console.log('账户余额:', balances);
      
      // 更新余额信息
      this.balance = this.parseBalances(balances);
      this.initialBalance = { ...this.balance };
      
      const ticker = await this.client.getTicker(this.symbol);
      const currentPrice = parseFloat(ticker.lastPrice);
      console.log(`${this.symbol} 当前价格: ${currentPrice}`);
      
      // 设置初始价格
      this.entryPrice = currentPrice;
      this.highestPrice = currentPrice;
      this.lowestPrice = currentPrice;
      
      // 检查风险控制
      await this.checkRiskControls();
      
      await this.cancelAllOrders();
      
      console.log('✅ 交易环境初始化完成');
    } catch (error) {
      console.error('❌ 初始化失败:', error);
      throw error;
    }
  }

  async tradingLoop() {
    while (this.isRunning) {
      try {
        await this.executeTradingStrategy();
        await this.updateStats();
        await this.sleep(this.monitorInterval);
      } catch (error) {
        console.error('交易循环错误:', error);
        await this.sleep(10000);
        if (this.autoRestart) {
          console.log('🔄 尝试自动恢复...');
        }
      }
    }
  }

  async executeTradingStrategy() {
    const ticker = await this.client.getTicker(this.symbol);
    const currentPrice = parseFloat(ticker.lastPrice);
    
    console.log(`📈 当前${this.symbol}价格: ${currentPrice}`);
    
    // 检查风险控制
    const stopLossTriggered = await this.checkStopLoss(currentPrice);
    if (stopLossTriggered) {
      return;
    }
    
    // 检查资金管理
    await this.checkPositionManagement(currentPrice);
    
    // 检查订单填充
    await this.checkOrderFills();
    
    const openOrders = await this.client.getOpenOrders(this.symbol);
    console.log(`📋 当前开放订单数量: ${openOrders.length}`);
    
    if (openOrders.length >= this.maxOrders) {
      console.log('⚠️ 已达到最大订单数量限制');
      return;
    }
    
    // 根据策略类型执行不同的交易逻辑
    if (this.gridStrategy === 'auto') {
      await this.executeAutoGridStrategy(currentPrice);
    } else {
      await this.placeGridOrders(currentPrice);
    }
  }

  // 执行自动网格策略
  async executeAutoGridStrategy(currentPrice) {
    try {
      // 检查是否需要放置新的网格订单
      const unfilledLevels = Array.from(this.gridLevels.values()).filter(level => !level.filled && !level.orderId);
      
      if (unfilledLevels.length > 0) {
        console.log(`🔧 发现 ${unfilledLevels.length} 个未填充的网格级别，准备下订单...`);
        
        const orders = [];
        for (const level of unfilledLevels.slice(0, this.maxOrders)) {
          orders.push({
            symbol: this.symbol,
            side: level.side,
            orderType: 'Limit',
            price: level.price.toFixed(2),
            quantity: this.tradeAmount.toString()
          });
        }
        
        if (orders.length > 0) {
          const result = await this.client.executeBatchOrders(orders);
          console.log('✅ 自动网格订单执行成功:', result);
          
          // 更新网格级别的订单ID
          let orderIndex = 0;
          for (const level of unfilledLevels.slice(0, this.maxOrders)) {
            if (result[orderIndex] && result[orderIndex].orderId) {
              level.orderId = result[orderIndex].orderId;
            }
            orderIndex++;
          }
        }
      }
    } catch (error) {
      console.error('❌ 自动网格策略执行失败:', error);
    }
  }

  async placeGridOrders(currentPrice) {
    const orders = [];
    const gridSpacing = currentPrice * (this.priceDiffPercent / 100);
    
    for (let i = 1; i <= this.maxOrders; i++) {
      const buyPrice = currentPrice - (gridSpacing * i);
      const sellPrice = currentPrice + (gridSpacing * i);
      
      if (buyPrice > 0) {
        orders.push({
          symbol: this.symbol,
          side: 'Bid',
          orderType: 'Limit',
          price: buyPrice.toFixed(2),
          quantity: this.tradeAmount.toString()
        });
      }
      
      orders.push({
        symbol: this.symbol,
        side: 'Ask',
        orderType: 'Limit',
        price: sellPrice.toFixed(2),
        quantity: this.tradeAmount.toString()
      });
    }
    
    if (orders.length > 0) {
      try {
        console.log(`📝 准备下${orders.length}个网格订单...`);
        const result = await this.client.executeBatchOrders(orders);
        console.log('✅ 批量订单执行成功:', result);
        
        orders.forEach(order => {
          this.orders.set(`${order.side}_${order.price}`, {
            ...order,
            timestamp: Date.now()
          });
        });
      } catch (error) {
        console.error('❌ 批量订单执行失败:', error);
      }
    }
  }

  async cancelAllOrders() {
    try {
      const result = await this.client.cancelAllOrders(this.symbol);
      console.log('🗑️ 取消所有订单:', result);
      this.orders.clear();
    } catch (error) {
      console.error('取消订单失败:', error);
    }
  }

  async getAccountInfo() {
    try {
      const account = await this.client.getAccount();
      const balances = await this.client.getBalances();
      const openOrders = await this.client.getOpenOrders(this.symbol);
      
      return {
        account,
        balances,
        openOrders: openOrders.length,
        activeOrders: this.orders.size
      };
    } catch (error) {
      console.error('获取账户信息失败:', error);
      return null;
    }
  }

  async getTradingStats() {
    try {
      const orderHistory = await this.client.getOrderHistory(this.symbol, 100);
      const fillHistory = await this.client.getFillHistory(this.symbol, 100);
      
      return {
        totalOrders: orderHistory.length,
        totalFills: fillHistory.length,
        recentOrders: orderHistory.slice(0, 10),
        recentFills: fillHistory.slice(0, 10)
      };
    } catch (error) {
      console.error('获取交易统计失败:', error);
      return null;
    }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // 解析余额信息
  parseBalances(balances) {
    const result = { USDC: 0, BTC: 0 };
    if (Array.isArray(balances)) {
      balances.forEach(balance => {
        if (balance.token === 'USDC') result.USDC = parseFloat(balance.available);
        if (balance.token === 'BTC') result.BTC = parseFloat(balance.available);
      });
    }
    return result;
  }

  // 检查风险控制
  async checkRiskControls() {
    const totalValue = this.balance.USDC + (this.balance.BTC * this.entryPrice);
    
    if (this.balance.USDC < this.minBalanceThreshold) {
      throw new Error(`USDC余额不足: ${this.balance.USDC} < ${this.minBalanceThreshold}`);
    }
    
    if (totalValue < 50) {
      throw new Error(`总资产价值过低: ${totalValue} USDC`);
    }
    
    console.log(`💰 风险检查通过 - 总资产: ${totalValue.toFixed(2)} USDC`);
  }

  // 初始化网格
  async initializeGrid() {
    console.log('🔧 初始化网格交易策略...');
    
    const ticker = await this.client.getTicker(this.symbol);
    const currentPrice = parseFloat(ticker.lastPrice);
    
    // 计算网格价格区间
    const priceRange = currentPrice * this.gridPriceRange;
    const stepSize = priceRange / this.gridCount;
    
    console.log(`📊 网格配置: 价格区间 ${(currentPrice - priceRange/2).toFixed(2)} - ${(currentPrice + priceRange/2).toFixed(2)}`);
    console.log(`📊 网格步长: ${stepSize.toFixed(2)}, 网格数量: ${this.gridCount}`);
    
    // 生成网格价格点
    this.gridLevels.clear();
    for (let i = 1; i <= this.gridCount; i++) {
      const buyPrice = currentPrice - (stepSize * i);
      const sellPrice = currentPrice + (stepSize * i);
      
      if (buyPrice > 0) {
        this.gridLevels.set(`buy_${i}`, {
          level: i,
          price: buyPrice,
          side: 'Bid',
          filled: false,
          orderId: null
        });
      }
      
      this.gridLevels.set(`sell_${i}`, {
        level: i,
        price: sellPrice,
        side: 'Ask',
        filled: false,
        orderId: null
      });
    }
    
    console.log(`✅ 网格初始化完成 - 共 ${this.gridLevels.size} 个网格点`);
  }

  // 更新统计信息
  async updateStats() {
    const now = Date.now();
    if (now - this.lastStatsTime < this.statsInterval) {
      return;
    }
    
    this.lastStatsTime = now;
    
    try {
      const ticker = await this.client.getTicker(this.symbol);
      const currentPrice = parseFloat(ticker.lastPrice);
      
      // 更新价格记录
      if (currentPrice > this.highestPrice) {
        this.highestPrice = currentPrice;
      }
      if (currentPrice < this.lowestPrice) {
        this.lowestPrice = currentPrice;
      }
      
      // 计算统计信息
      const runtime = Math.floor((now - this.startTime) / 1000);
      const priceChange = ((currentPrice - this.entryPrice) / this.entryPrice * 100).toFixed(2);
      const maxGain = ((this.highestPrice - this.entryPrice) / this.entryPrice * 100).toFixed(2);
      const maxLoss = ((this.lowestPrice - this.entryPrice) / this.entryPrice * 100).toFixed(2);
      
      // 计算风险指标
      const riskMetrics = this.calculateRiskMetrics(currentPrice);
      
      console.log(`📈 运行时间: ${runtime}s | 当前价格: ${currentPrice} (${priceChange}%) | 最高: ${this.highestPrice} (${maxGain}%) | 最低: ${this.lowestPrice} (${maxLoss}%)`);
      console.log(`💰 总交易次数: ${this.totalTrades} | 总利润: ${this.totalProfit.toFixed(4)} USDC`);
      console.log(`📊 风险指标: 总收益 ${riskMetrics.totalReturn}% | 最大回撤 ${riskMetrics.maxDrawdown}% | 夏普比率 ${riskMetrics.sharpeRatio} | BTC比例 ${riskMetrics.btcRatio}%`);
      
      // 检查是否需要重新平衡
      await this.checkRebalance(currentPrice);
      
    } catch (error) {
      console.error('更新统计信息失败:', error);
    }
  }

  // 检查重新平衡
  async checkRebalance(currentPrice) {
    const priceChange = Math.abs(currentPrice - this.entryPrice) / this.entryPrice;
    
    if (priceChange > this.gridRebalanceThreshold) {
      console.log(`🔄 价格变化 ${(priceChange * 100).toFixed(2)}% 超过阈值，重新平衡网格...`);
      await this.rebalanceGrid(currentPrice);
    }
  }

  // 重新平衡网格
  async rebalanceGrid(currentPrice) {
    try {
      // 取消所有现有订单
      await this.cancelAllOrders();
      
      // 更新入口价格
      this.entryPrice = currentPrice;
      
      // 重新初始化网格
      await this.initializeGrid();
      
      console.log('✅ 网格重新平衡完成');
    } catch (error) {
      console.error('网格重新平衡失败:', error);
    }
  }

  // 检查订单填充
  async checkOrderFills() {
    try {
      const openOrders = await this.client.getOpenOrders(this.symbol);
      const openOrderIds = new Set(openOrders.map(order => order.orderId));
      
      // 检查哪些网格订单被填充
      for (const [key, gridLevel] of this.gridLevels) {
        if (gridLevel.orderId && !openOrderIds.has(gridLevel.orderId)) {
          // 订单被填充
          gridLevel.filled = true;
          gridLevel.orderId = null;
          this.totalTrades++;
          
          console.log(`✅ 网格订单填充: ${gridLevel.side} ${gridLevel.price} (等级 ${gridLevel.level})`);
          
          // 计算利润
          if (gridLevel.side === 'Ask') {
            const profit = (gridLevel.price - this.entryPrice) * this.tradeAmount;
            this.totalProfit += profit;
            console.log(`💰 卖出利润: ${profit.toFixed(4)} USDC`);
          }
          
          // 在相反方向放置新订单
          await this.placeOppositeOrder(gridLevel);
        }
      }
    } catch (error) {
      console.error('检查订单填充失败:', error);
    }
  }

  // 放置相反方向订单
  async placeOppositeOrder(filledGridLevel) {
    try {
      const oppositeSide = filledGridLevel.side === 'Bid' ? 'Ask' : 'Bid';
      const priceMultiplier = filledGridLevel.side === 'Bid' ? 1 + this.gridStepPercent/100 : 1 - this.gridStepPercent/100;
      const newPrice = filledGridLevel.price * priceMultiplier;
      
      const order = {
        symbol: this.symbol,
        side: oppositeSide,
        orderType: 'Limit',
        price: newPrice.toFixed(2),
        quantity: this.tradeAmount.toString()
      };
      
      const result = await this.client.executeOrder(order);
      
      // 更新网格级别
      const newKey = `${oppositeSide.toLowerCase()}_${filledGridLevel.level}`;
      if (this.gridLevels.has(newKey)) {
        this.gridLevels.get(newKey).orderId = result.orderId;
        this.gridLevels.get(newKey).price = newPrice;
      }
      
      console.log(`📝 放置相反订单: ${oppositeSide} ${newPrice} (等级 ${filledGridLevel.level})`);
      
    } catch (error) {
      console.error('放置相反订单失败:', error);
    }
  }

  // 检查止损条件
  async checkStopLoss(currentPrice) {
    if (!this.entryPrice) return false;
    
    const priceChange = (currentPrice - this.entryPrice) / this.entryPrice;
    
    // 检查止损条件
    if (priceChange <= -this.stopLossPercent) {
      console.log(`🛑 触发止损: 价格下跌 ${(priceChange * 100).toFixed(2)}%`);
      await this.emergencyStop();
      return true;
    }
    
    // 检查最大回撤
    const currentValue = this.balance.USDC + (this.balance.BTC * currentPrice);
    const initialValue = this.initialBalance.USDC + (this.initialBalance.BTC * this.entryPrice);
    const drawdown = (initialValue - currentValue) / initialValue;
    
    if (drawdown >= this.maxDrawdownPercent) {
      console.log(`🛑 触发最大回撤: ${(drawdown * 100).toFixed(2)}%`);
      await this.emergencyStop();
      return true;
    }
    
    return false;
  }

  // 紧急停止
  async emergencyStop() {
    console.log('🚨 执行紧急停止...');
    
    try {
      // 取消所有订单
      await this.cancelAllOrders();
      
      // 如果持有BTC，考虑卖出部分以降低风险
      if (this.balance.BTC > 0) {
        const sellAmount = this.balance.BTC * this.positionSizePercent;
        if (sellAmount > 0.001) {
          const ticker = await this.client.getTicker(this.symbol);
          const currentPrice = parseFloat(ticker.lastPrice);
          
          const order = {
            symbol: this.symbol,
            side: 'Ask',
            orderType: 'Market',
            quantity: sellAmount.toString()
          };
          
          await this.client.executeOrder(order);
          console.log(`💰 紧急卖出 ${sellAmount} BTC`);
        }
      }
      
      this.isRunning = false;
      console.log('🛑 紧急停止完成');
      
    } catch (error) {
      console.error('紧急停止失败:', error);
    }
  }

  // 检查资金管理
  async checkPositionManagement(currentPrice) {
    const totalValue = this.balance.USDC + (this.balance.BTC * currentPrice);
    const btcValue = this.balance.BTC * currentPrice;
    const btcRatio = btcValue / totalValue;
    
    // 检查BTC持仓比例
    if (btcRatio > this.positionSizePercent) {
      console.log(`⚠️ BTC持仓比例过高: ${(btcRatio * 100).toFixed(2)}% > ${(this.positionSizePercent * 100).toFixed(2)}%`);
      
      // 考虑卖出部分BTC
      const excessBTC = this.balance.BTC * (btcRatio - this.positionSizePercent);
      if (excessBTC > 0.001) {
        const order = {
          symbol: this.symbol,
          side: 'Ask',
          orderType: 'Limit',
          price: currentPrice.toFixed(2),
          quantity: excessBTC.toString()
        };
        
        try {
          await this.client.executeOrder(order);
          console.log(`💰 调整持仓: 卖出 ${excessBTC} BTC`);
        } catch (error) {
          console.error('调整持仓失败:', error);
        }
      }
    }
  }

  // 计算风险指标
  calculateRiskMetrics(currentPrice) {
    const totalValue = this.balance.USDC + (this.balance.BTC * currentPrice);
    const initialValue = this.initialBalance.USDC + (this.initialBalance.BTC * this.entryPrice);
    
    const totalReturn = (totalValue - initialValue) / initialValue;
    const maxDrawdown = Math.min(0, (this.lowestPrice - this.entryPrice) / this.entryPrice);
    const sharpeRatio = this.totalTrades > 0 ? totalReturn / Math.sqrt(this.totalTrades) : 0;
    
    return {
      totalReturn: (totalReturn * 100).toFixed(2),
      maxDrawdown: (maxDrawdown * 100).toFixed(2),
      sharpeRatio: sharpeRatio.toFixed(2),
      totalValue: totalValue.toFixed(2),
      btcRatio: ((this.balance.BTC * currentPrice) / totalValue * 100).toFixed(2)
    };
  }
}
