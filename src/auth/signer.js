import nacl from 'tweetnacl';

export class BackpackSigner {
  constructor(privateKey, publicKey) {
    this.privateKey = privateKey;
    this.publicKey = publicKey;
  }

  static generateKeyPair() {
    const keyPair = nacl.sign.keyPair();
    return {
      privateKey: Buffer.from(keyPair.secretKey).toString('base64'),
      publicKey: Buffer.from(keyPair.publicKey).toString('base64')
    };
  }

  static fromBase64Keys(privateKeyBase64, publicKeyBase64) {
    return new BackpackSigner(
      Buffer.from(privateKeyBase64, 'base64'),
      Buffer.from(publicKeyBase64, 'base64')
    );
  }

  signRequest(instruction, params, timestamp, window = 5000) {
    const queryString = this.buildQueryString(params);
    const signingString = `instruction=${instruction}&${queryString}&timestamp=${timestamp}&window=${window}`;
    
    const message = Buffer.from(signingString, 'utf8');
    const signature = nacl.sign.detached(message, this.privateKey);
    return Buffer.from(signature).toString('base64');
  }

  signBatchOrders(orders, timestamp, window = 5000) {
    const orderStrings = orders.map(order => {
      const queryString = this.buildQueryString(order);
      return `instruction=orderExecute&${queryString}`;
    });
    
    const signingString = `${orderStrings.join('&')}&timestamp=${timestamp}&window=${window}`;
    const message = Buffer.from(signingString, 'utf8');
    const signature = nacl.sign.detached(message, this.privateKey);
    return Buffer.from(signature).toString('base64');
  }

  buildQueryString(params) {
    const sortedKeys = Object.keys(params).sort();
    return sortedKeys.map(key => `${key}=${params[key]}`).join('&');
  }

  getHeaders(instruction, params, timestamp, window = 5000) {
    const signature = this.signRequest(instruction, params, timestamp, window);
    
    return {
      'X-Timestamp': timestamp.toString(),
      'X-Window': window.toString(),
      'X-API-Key': this.publicKey.toString('base64'),
      'X-Signature': signature,
      'Content-Type': 'application/json'
    };
  }

  getBatchHeaders(orders, timestamp, window = 5000) {
    const signature = this.signBatchOrders(orders, timestamp, window);
    
    return {
      'X-Timestamp': timestamp.toString(),
      'X-Window': window.toString(),
      'X-API-Key': this.publicKey.toString('base64'),
      'X-Signature': signature,
      'Content-Type': 'application/json'
    };
  }
}
