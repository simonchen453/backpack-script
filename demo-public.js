import { BackpackClient } from './src/api/backpackClient.js';
import { Logger } from './src/utils/logger.js';

const logger = new Logger('info');

async function demoPublic() {
  logger.info('🎯 Backpack BTC 交易机器人演示 (公开 API)');
  logger.info('==========================================');
  
  try {
    // 创建客户端 (不需要认证的公开 API)
    const client = new BackpackClient('', '', '');
    
    logger.info('1. 获取市场信息...');
    const markets = await client.getMarkets();
    const btcMarket = markets.find(m => m.symbol === 'BTC_USDC');
    if (btcMarket) {
      logger.info('✅ BTC/USDC 市场信息:', {
        symbol: btcMarket.symbol,
        baseAsset: btcMarket.baseAsset,
        quoteAsset: btcMarket.quoteAsset,
        status: btcMarket.status
      });
    }
    
    logger.info('2. 获取 BTC 实时价格...');
    const ticker = await client.getTicker('BTC_USDC');
    logger.info('✅ BTC 价格信息:', {
      symbol: ticker.symbol,
      lastPrice: ticker.lastPrice,
      priceChange: ticker.priceChange,
      priceChangePercent: ticker.priceChangePercent,
      volume: ticker.volume
    });
    
    logger.info('3. 获取订单簿深度...');
    const depth = await client.getDepth('BTC_USDC', 10);
    logger.info('✅ 订单簿信息:', {
      symbol: depth.symbol,
      bids: depth.bids?.slice(0, 3),
      asks: depth.asks?.slice(0, 3)
    });
    
    logger.info('4. 演示完成！');
    logger.info('💡 要使用完整功能，请：');
    logger.info('   - 在 Backpack Exchange 注册账户');
    logger.info('   - 生成 API 密钥');
    logger.info('   - 配置到 .env 文件');
    logger.info('   - 运行: npm start');
    
  } catch (error) {
    logger.error('❌ 演示失败:', error.message);
  }
}

demoPublic();

