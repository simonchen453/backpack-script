import axios from 'axios';
import { BackpackSigner } from '../auth/signer.js';

export class BackpackClient {
  constructor(apiKey, privateKey, publicKey) {
    this.baseURL = 'https://api.backpack.exchange';
    this.signer = BackpackSigner.fromBase64Keys(privateKey, publicKey);
  }

  async makeRequest(method, endpoint, params = {}, instruction = null) {
    const timestamp = Date.now();
    const url = `${this.baseURL}${endpoint}`;
    
    let headers = {};
    if (instruction) {
      headers = this.signer.getHeaders(instruction, params, timestamp);
    }

    try {
      const response = await axios({
        method,
        url,
        data: method === 'GET' ? undefined : params,
        params: method === 'GET' ? params : undefined,
        headers
      });
      
      return response.data;
    } catch (error) {
      console.error('API请求失败:', error.response?.data || error.message);
      throw error;
    }
  }

  async getAccount() {
    return this.makeRequest('GET', '/api/v1/account', {}, 'accountQuery');
  }

  async getBalances() {
    return this.makeRequest('GET', '/api/v1/capital', {}, 'balanceQuery');
  }

  async getMarkets() {
    return this.makeRequest('GET', '/api/v1/markets');
  }

  async getTicker(symbol) {
    return this.makeRequest('GET', '/api/v1/ticker', { symbol });
  }

  async getDepth(symbol, limit = 100) {
    return this.makeRequest('GET', '/api/v1/depth', { symbol, limit });
  }

  async getOpenOrders(symbol = null) {
    const params = symbol ? { symbol } : {};
    return this.makeRequest('GET', '/api/v1/orders', params, 'orderQueryAll');
  }

  async executeOrder(order) {
    return this.makeRequest('POST', '/api/v1/order', order, 'orderExecute');
  }

  async executeBatchOrders(orders) {
    const timestamp = Date.now();
    const headers = this.signer.getBatchHeaders(orders, timestamp);
    
    try {
      const response = await axios({
        method: 'POST',
        url: `${this.baseURL}/api/v1/orders`,
        data: orders,
        headers
      });
      
      return response.data;
    } catch (error) {
      console.error('批量订单执行失败:', error.response?.data || error.message);
      throw error;
    }
  }

  async cancelOrder(orderId, symbol) {
    return this.makeRequest('DELETE', '/api/v1/order', { orderId, symbol }, 'orderCancel');
  }

  async cancelAllOrders(symbol = null) {
    const params = symbol ? { symbol } : {};
    return this.makeRequest('DELETE', '/api/v1/orders', params, 'orderCancelAll');
  }

  async getOrderHistory(symbol = null, limit = 100) {
    const params = { limit };
    if (symbol) params.symbol = symbol;
    return this.makeRequest('GET', '/api/v1/history/orders', params, 'orderHistoryQueryAll');
  }

  async getFillHistory(symbol = null, limit = 100) {
    const params = { limit };
    if (symbol) params.symbol = symbol;
    return this.makeRequest('GET', '/api/v1/history/fills', params, 'fillHistoryQueryAll');
  }
}
