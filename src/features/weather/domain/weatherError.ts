export type WeatherErrorKind =
  | 'invalid-input'
  | 'invalid-response'
  | 'http'
  | 'network'
  | 'timeout'
  | 'aborted';

export class WeatherDataError extends Error {
  readonly statusCode: number | null;
  readonly kind: WeatherErrorKind;

  constructor(
    kind: WeatherErrorKind,
    message: string,
    options: { statusCode?: number; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = 'WeatherDataError';
    this.kind = kind;
    this.statusCode = options.statusCode ?? null;
  }
}
