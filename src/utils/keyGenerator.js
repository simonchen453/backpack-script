import { BackpackSigner } from '../auth/signer.js';
import fs from 'fs';
import path from 'path';

export class KeyGenerator {
  static generateAndSaveKeys(filename = 'keys.json') {
    const keyPair = BackpackSigner.generateKeyPair();
    
    const keys = {
      privateKey: keyPair.privateKey.toString('base64'),
      publicKey: keyPair.publicKey.toString('base64'),
      generatedAt: new Date().toISOString()
    };
    
    const filePath = path.join(process.cwd(), filename);
    fs.writeFileSync(filePath, JSON.stringify(keys, null, 2));
    
    console.log('🔑 密钥对已生成并保存到:', filePath);
    console.log('私钥:', keys.privateKey);
    console.log('公钥:', keys.publicKey);
    
    return keys;
  }

  static loadKeys(filename = 'keys.json') {
    const filePath = path.join(process.cwd(), filename);
    
    if (!fs.existsSync(filePath)) {
      throw new Error(`密钥文件不存在: ${filePath}`);
    }
    
    const keys = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return keys;
  }

  static generateKeysIfNotExists(filename = 'keys.json') {
    const filePath = path.join(process.cwd(), filename);
    
    if (fs.existsSync(filePath)) {
      console.log('🔑 使用现有密钥文件:', filePath);
      return this.loadKeys(filename);
    } else {
      console.log('🔑 生成新的密钥对...');
      return this.generateAndSaveKeys(filename);
    }
  }
}
