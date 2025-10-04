#!/usr/bin/env node

/**
 * Backpack BTC 自动网格交易机器人启动脚本
 * 演示新的网格交易功能
 */

import dotenv from 'dotenv';
import { BTCTrader } from './src/strategy/btcTrader.js';
import { KeyGenerator } from './src/utils/keyGenerator.js';
import { Logger } from './src/utils/logger.js';
import { ConfigManager } from './src/config/configManager.js';

dotenv.config();

// 创建增强的日志器
const logger = new Logger(process.env.LOG_LEVEL || 'info', {
  enableFileLogging: process.env.ENABLE_FILE_LOGGING === 'true',
  logDir: process.env.LOG_DIR || './logs',
  maxFileSize: parseInt(process.env.MAX_LOG_FILE_SIZE) || 10 * 1024 * 1024,
  maxFiles: parseInt(process.env.MAX_LOG_FILES) || 5
});

async function main() {
  try {
    logger.info('🚀 启动 Backpack BTC 自动网格交易机器人...');
    logger.info('📋 新功能: 自动网格交易、风险控制、实时监控、增强日志');
    
    // 检查API密钥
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
    
    // 显示配置摘要
    const configSummary = configManager.getConfigSummary(config);
    logger.info('⚙️ 交易配置摘要:', configSummary);
    
    // 创建交易机器人实例
    const trader = new BTCTrader(apiKey, privateKey, publicKey, config);
    
    // 设置优雅关闭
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
    
    // 显示功能说明
    logger.info('🎯 自动网格交易功能:');
    logger.info('  • 智能网格订单管理');
    logger.info('  • 自动订单填充检测');
    logger.info('  • 动态网格重新平衡');
    logger.info('  • 多层风险控制机制');
    logger.info('  • 实时性能监控');
    logger.info('  • 增强的日志记录');
    
    // 启动交易机器人
    await trader.start();
    
  } catch (error) {
    logger.error('❌ 程序启动失败:', error);
    process.exit(1);
  }
}

// 显示帮助信息
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Backpack BTC 自动网格交易机器人

使用方法:
  node start-grid-trading.js [选项]

选项:
  --help, -h     显示此帮助信息
  --config       显示当前配置
  --example      创建示例配置文件

环境变量:
  请参考 env.example 文件了解所有可用的环境变量

功能特性:
  • 自动网格交易策略
  • 智能风险控制
  • 实时监控和统计
  • 增强的日志系统
  • 灵活的配置管理

更多信息请查看 GRID_FEATURES.md 文件
  `);
  process.exit(0);
}

// 显示配置信息
if (process.argv.includes('--config')) {
  const configManager = new ConfigManager();
  const config = configManager.loadConfig();
  console.log('当前配置:');
  console.log(JSON.stringify(config, null, 2));
  process.exit(0);
}

// 创建示例配置
if (process.argv.includes('--example')) {
  const configManager = new ConfigManager();
  configManager.createExampleConfig();
  console.log('示例配置文件已创建: config.json');
  process.exit(0);
}

// 启动主程序
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
