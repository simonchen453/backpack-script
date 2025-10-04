# Backpack BTC 自动交易脚本

这是一个基于 Backpack Exchange API 的 BTC 现货自动交易脚本，支持网格交易策略。

## 功能特性

- 🔐 完整的 ED25519 签名认证
- 📊 实时价格监控
- 🔄 网格交易策略
- 📦 批量订单执行
- 🛡️ 风险管理
- 📝 详细日志记录

## 安装依赖

```bash
pnpm install
```

## 配置

1. 复制环境变量模板：
```bash
cp env.example .env
```

2. 编辑 `.env` 文件，配置你的 API 密钥和交易参数：

```env
# Backpack API 配置
BACKPACK_API_KEY=你的API密钥
BACKPACK_PRIVATE_KEY=你的私钥
BACKPACK_PUBLIC_KEY=你的公钥

# 交易配置
BTC_SYMBOL=BTC_USDC
TRADE_AMOUNT=0.001
MAX_ORDERS=5
PRICE_DIFF_PERCENT=0.1

# 日志配置
LOG_LEVEL=info
```

## 获取 API 密钥

1. 访问 [Backpack Exchange](https://backpack.exchange)
2. 注册账户并完成 KYC 验证
3. 在账户设置中生成 API 密钥
4. 将密钥信息填入 `.env` 文件

## 生成密钥对

如果没有现成的密钥对，脚本会自动生成：

```bash
node src/utils/keyGenerator.js
```

## 运行

```bash
# 开发模式（自动重启）
pnpm run dev

# 生产模式
pnpm start
```

## 交易策略

脚本使用网格交易策略：

1. 以当前价格为中心，上下设置多个买卖订单
2. 当价格波动时，自动执行相应的买卖操作
3. 通过价差获取利润

## 风险提示

⚠️ **重要提醒**：

- 这是一个自动化交易脚本，存在资金损失风险
- 请确保充分理解交易策略和风险
- 建议先在测试环境或小额资金上测试
- 定期监控交易状态和账户余额
- 市场波动可能导致快速亏损

## 停止交易

按 `Ctrl+C` 安全停止交易机器人。

## 日志

脚本会输出详细的交易日志，包括：
- 价格变化
- 订单执行状态
- 错误信息
- 账户状态

## 故障排除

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

## 许可证

MIT License
