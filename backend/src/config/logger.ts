import path from 'path';
import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import { config } from './env';

// ---------------------------------------------------------------------------
// Format helpers
// ---------------------------------------------------------------------------

const { combine, timestamp, colorize, printf, json, errors, splat } = winston.format;

/** Human-readable format used in development */
const devFormat = combine(
  colorize({ all: true }),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  splat(),
  printf(({ timestamp: ts, level, message, stack, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return stack
      ? `[${ts}] ${level}: ${message}\n${stack}${metaStr}`
      : `[${ts}] ${level}: ${message}${metaStr}`;
  }),
);

/** Structured JSON format used in production and log files */
const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  splat(),
  json(),
);

// ---------------------------------------------------------------------------
// Transports
// ---------------------------------------------------------------------------

const logDir = path.resolve(config.LOG_DIR);

const errorFileTransport = new DailyRotateFile({
  dirname: logDir,
  filename: 'error-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  level: 'error',
  format: prodFormat,
  maxSize: '20m',
  maxFiles: '30d',
  zippedArchive: true,
  auditFile: path.join(logDir, '.error-audit.json'),
});

const combinedFileTransport = new DailyRotateFile({
  dirname: logDir,
  filename: 'combined-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  format: prodFormat,
  maxSize: '50m',
  maxFiles: '14d',
  zippedArchive: true,
  auditFile: path.join(logDir, '.combined-audit.json'),
});

errorFileTransport.on('rotate', (oldFile: string, newFile: string) => {
  logger.info(`[Logger] Error log rotated: ${oldFile} -> ${newFile}`);
});

combinedFileTransport.on('rotate', (oldFile: string, newFile: string) => {
  logger.info(`[Logger] Combined log rotated: ${oldFile} -> ${newFile}`);
});

const consoleTransport = new winston.transports.Console({
  format: config.NODE_ENV === 'development' ? devFormat : prodFormat,
  // In test mode suppress all console noise unless explicitly overridden
  silent: config.NODE_ENV === 'test',
});

// ---------------------------------------------------------------------------
// Logger instance
// ---------------------------------------------------------------------------

export const logger = winston.createLogger({
  level: config.LOG_LEVEL,
  transports: [consoleTransport, errorFileTransport, combinedFileTransport],
  // Prevent Winston from crashing the process on uncaught promise rejections
  exitOnError: false,
});

// ---------------------------------------------------------------------------
// Convenience: Morgan-compatible HTTP stream for express-morgan middleware
// ---------------------------------------------------------------------------

export const morganStream = {
  write: (message: string): void => {
    // Morgan appends a newline; strip it before handing off to Winston
    logger.http(message.trimEnd());
  },
};
