import dotenv from 'dotenv';
import { BTCTrader } from './strategy/btcTrader.js';
import { KeyGenerator } from './utils/keyGenerator.js';
import { Logger } from './utils/logger.js';
import { ConfigManager } from './config/configManager.js';

dotenv.config();

const logger = new Logger(process.env.LOG_LEVEL || 'info', {
  enableFileLogging: process.env.ENABLE_FILE_LOGGING === 'true',
  logDir: process.env.LOG_DIR || './logs',
  maxFileSize: parseInt(process.env.MAX_LOG_FILE_SIZE) || 10 * 1024 * 1024,
  maxFiles: parseInt(process.env.MAX_LOG_FILES) || 5
});

async function main() {
  try {
    logger.info('🚀 启动 Backpack BTC 交易机器人...');
    
    let apiKey, privateKey, publicKey;
    
    if (process.env.BACKPACK_API_KEY && process.env.BACKPACK_PRIVATE_KEY && process.env.BACKPACK_PUBLIC_KEY) {
      logger.info('📋 使用环境变量中的API密钥');
      apiKey = process.env.BACKPACK_API_KEY;
      privateKey = process.env.BACKPACK_PRIVATE_KEY;
      publicKey = process.env.BACKPACK_PUBLIC_KEY;
    } else {
      logger.warn('⚠️ 未找到环境变量，将生成新的密钥对');
      const keys = KeyGenerator.generateKeysIfNotExists();
      apiKey = keys.publicKey;
      privateKey = keys.privateKey;
      publicKey = keys.publicKey;
    }
    
    // 使用配置管理器加载配置
    const configManager = new ConfigManager();
    const config = configManager.loadConfig();
    
    logger.info('⚙️ 交易配置:', config);
    
    const trader = new BTCTrader(apiKey, privateKey, publicKey, config);
    
    process.on('SIGINT', async () => {
      logger.info('🛑 收到停止信号，正在安全关闭...');
      trader.stop();
      process.exit(0);
    });
    
    process.on('SIGTERM', async () => {
      logger.info('🛑 收到终止信号，正在安全关闭...');
      trader.stop();
      process.exit(0);
    });
    
    await trader.start();
    
  } catch (error) {
    logger.error('❌ 程序启动失败:', error);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
