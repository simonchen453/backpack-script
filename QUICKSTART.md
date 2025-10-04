# 快速开始指南

## 🚀 立即体验

### 1. 运行演示 (无需 API 密钥)
```bash
npm run demo
```
这将展示脚本的基本功能，包括获取 BTC 价格和市场数据。

### 2. 配置真实交易

#### 步骤 1: 获取 API 密钥
1. 访问 [Backpack Exchange](https://backpack.exchange)
2. 注册账户并完成 KYC 验证
3. 在账户设置中生成 API 密钥

#### 步骤 2: 配置环境变量
```bash
cp env.example .env
```

编辑 `.env` 文件：
```env
BACKPACK_API_KEY=你的API密钥
BACKPACK_PRIVATE_KEY=你的私钥
BACKPACK_PUBLIC_KEY=你的公钥
BTC_SYMBOL=BTC_USDC
TRADE_AMOUNT=0.001
MAX_ORDERS=5
PRICE_DIFF_PERCENT=0.1
```

#### 步骤 3: 开始交易
```bash
# 开发模式 (自动重启)
npm run dev

# 生产模式
npm start
```

## ⚠️ 重要提醒

- 这是一个自动化交易脚本，存在资金损失风险
- 建议先在测试环境或小额资金上测试
- 定期监控交易状态和账户余额
- 市场波动可能导致快速亏损

## 🛑 停止交易

按 `Ctrl+C` 安全停止交易机器人。

## 📊 监控

脚本会输出详细的交易日志，包括：
- 实时价格变化
- 订单执行状态
- 账户余额变化
- 错误和警告信息

## 🔧 故障排除

### 常见问题

1. **API 认证失败**
   - 检查 API 密钥是否正确
   - 确认账户有足够的交易权限

2. **订单执行失败**
   - 检查账户余额是否充足
   - 确认交易对符号正确

3. **网络连接问题**
   - 检查网络连接
   - 确认 API 服务状态

## 📞 支持

如有问题，请检查：
1. 网络连接
2. API 密钥配置
3. 账户权限
4. 交易参数设置

