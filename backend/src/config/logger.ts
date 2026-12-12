import { env } from './env';

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

function formatLog(level: LogLevel, message: string, meta?: Record<string, unknown>): string {
  const timestamp = new Date().toISOString();
  const base = { timestamp, level, message, ...(meta ?? {}) };
  return JSON.stringify(base);
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>): void {
    if (env.NODE_ENV !== 'test') {
      console.info(formatLog('info', message, meta));
    }
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    if (env.NODE_ENV !== 'test') {
      console.warn(formatLog('warn', message, meta));
    }
  },
  error(message: string, meta?: Record<string, unknown>): void {
    if (env.NODE_ENV !== 'test') {
      console.error(formatLog('error', message, meta));
    }
  },
  debug(message: string, meta?: Record<string, unknown>): void {
    if (env.NODE_ENV === 'development') {
      console.info(formatLog('debug', message, meta));
    }
  },
};
