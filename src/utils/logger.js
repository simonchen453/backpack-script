import fs from 'fs';
import path from 'path';

export class Logger {
  constructor(level = 'info', options = {}) {
    this.level = level;
    this.levels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3
    };
    
    this.options = {
      enableFileLogging: options.enableFileLogging || false,
      logDir: options.logDir || './logs',
      maxFileSize: options.maxFileSize || 10 * 1024 * 1024, // 10MB
      maxFiles: options.maxFiles || 5,
      ...options
    };
    
    this.logFile = path.join(this.options.logDir, 'trading.log');
    this.errorFile = path.join(this.options.logDir, 'error.log');
    
    // 确保日志目录存在
    if (this.options.enableFileLogging) {
      this.ensureLogDirectory();
    }
  }

  ensureLogDirectory() {
    if (!fs.existsSync(this.options.logDir)) {
      fs.mkdirSync(this.options.logDir, { recursive: true });
    }
  }

  log(level, message, ...args) {
    if (this.levels[level] <= this.levels[this.level]) {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
      
      // 控制台输出
      const consoleMethod = level === 'error' ? console.error : 
                           level === 'warn' ? console.warn : 
                           console.log;
      
      consoleMethod(logMessage, ...args);
      
      // 文件输出
      if (this.options.enableFileLogging) {
        this.writeToFile(logMessage, args, level);
      }
    }
  }

  writeToFile(message, args, level) {
    try {
      const fullMessage = args.length > 0 ? `${message} ${args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
      ).join(' ')}\n` : `${message}\n`;
      
      const logFile = level === 'error' ? this.errorFile : this.logFile;
      
      // 检查文件大小，如果超过限制则轮转
      if (fs.existsSync(logFile)) {
        const stats = fs.statSync(logFile);
        if (stats.size > this.options.maxFileSize) {
          this.rotateLogFile(logFile);
        }
      }
      
      fs.appendFileSync(logFile, fullMessage);
    } catch (error) {
      console.error('写入日志文件失败:', error);
    }
  }

  rotateLogFile(logFile) {
    try {
      const baseName = path.basename(logFile, '.log');
      const dir = path.dirname(logFile);
      
      // 删除最旧的文件
      const oldestFile = path.join(dir, `${baseName}.${this.options.maxFiles}.log`);
      if (fs.existsSync(oldestFile)) {
        fs.unlinkSync(oldestFile);
      }
      
      // 重命名现有文件
      for (let i = this.options.maxFiles - 1; i >= 1; i--) {
        const oldFile = path.join(dir, `${baseName}.${i}.log`);
        const newFile = path.join(dir, `${baseName}.${i + 1}.log`);
        if (fs.existsSync(oldFile)) {
          fs.renameSync(oldFile, newFile);
        }
      }
      
      // 重命名当前文件
      const currentFile = path.join(dir, `${baseName}.log`);
      const rotatedFile = path.join(dir, `${baseName}.1.log`);
      if (fs.existsSync(currentFile)) {
        fs.renameSync(currentFile, rotatedFile);
      }
    } catch (error) {
      console.error('日志文件轮转失败:', error);
    }
  }

  error(message, ...args) {
    this.log('error', message, ...args);
  }

  warn(message, ...args) {
    this.log('warn', message, ...args);
  }

  info(message, ...args) {
    this.log('info', message, ...args);
  }

  debug(message, ...args) {
    this.log('debug', message, ...args);
  }

  // 交易专用日志方法
  trade(message, data = {}) {
    this.info(`💰 交易: ${message}`, data);
  }

  grid(message, data = {}) {
    this.info(`🔧 网格: ${message}`, data);
  }

  risk(message, data = {}) {
    this.warn(`⚠️ 风险: ${message}`, data);
  }

  performance(message, data = {}) {
    this.info(`📊 性能: ${message}`, data);
  }

  // 清理旧日志文件
  cleanup() {
    if (!this.options.enableFileLogging) return;
    
    try {
      const files = fs.readdirSync(this.options.logDir);
      const logFiles = files.filter(file => file.endsWith('.log'));
      
      // 按修改时间排序，删除最旧的文件
      const sortedFiles = logFiles.map(file => ({
        name: file,
        path: path.join(this.options.logDir, file),
        mtime: fs.statSync(path.join(this.options.logDir, file)).mtime
      })).sort((a, b) => b.mtime - a.mtime);
      
      // 保留最新的几个文件
      const filesToDelete = sortedFiles.slice(this.options.maxFiles);
      filesToDelete.forEach(file => {
        fs.unlinkSync(file.path);
        this.debug(`删除旧日志文件: ${file.name}`);
      });
    } catch (error) {
      this.error('清理日志文件失败:', error);
    }
  }

  // 获取日志统计信息
  getLogStats() {
    if (!this.options.enableFileLogging) return null;
    
    try {
      const stats = {
        logFile: this.logFile,
        errorFile: this.errorFile,
        logFileSize: 0,
        errorFileSize: 0,
        totalLogFiles: 0
      };
      
      if (fs.existsSync(this.logFile)) {
        stats.logFileSize = fs.statSync(this.logFile).size;
      }
      
      if (fs.existsSync(this.errorFile)) {
        stats.errorFileSize = fs.statSync(this.errorFile).size;
      }
      
      const files = fs.readdirSync(this.options.logDir);
      stats.totalLogFiles = files.filter(file => file.endsWith('.log')).length;
      
      return stats;
    } catch (error) {
      this.error('获取日志统计失败:', error);
      return null;
    }
  }
}