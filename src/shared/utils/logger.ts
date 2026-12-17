export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export type LogContext = Readonly<Record<string, unknown>>;

export interface Logger {
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, error?: unknown, context?: LogContext): void;
}

interface LogEntry {
  readonly level: LogLevel;
  readonly tag: string;
  readonly message: string;
  readonly context?: LogContext;
  readonly error?: unknown;
}

/** Same tag family as the Kotlin side, so both appear in one logcat timeline. */
const LOG_PREFIX = 'LocalCall/JS';

/**
 * The single exit point for every log line.
 * To also write to a file or a crash reporter, change this function only.
 */
function write(entry: LogEntry): void {
  if (entry.level === 'debug' && !__DEV__) {
    return;
  }
  const line = `${LOG_PREFIX}/${entry.tag}: ${entry.message}`;
  const details = [entry.context, entry.error].filter(detail => detail !== undefined);
  // eslint-disable-next-line no-console -- the logger is the only place allowed to use the console
  console[entry.level](line, ...details);
}

export function createLogger(tag: string): Logger {
  return {
    debug: (message, context) => write({ level: 'debug', tag, message, context }),
    info: (message, context) => write({ level: 'info', tag, message, context }),
    warn: (message, context) => write({ level: 'warn', tag, message, context }),
    error: (message, error, context) => write({ level: 'error', tag, message, context, error }),
  };
}
