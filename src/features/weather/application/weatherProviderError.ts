export type WeatherProviderErrorKind =
  | 'invalid-input'
  | 'invalid-response'
  | 'http'
  | 'network'
  | 'timeout'
  | 'aborted';

export class WeatherProviderError extends Error {
  readonly statusCode: number | null;
  readonly kind: WeatherProviderErrorKind;

  constructor(
    kind: WeatherProviderErrorKind,
    message: string,
    options: { statusCode?: number; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = 'WeatherProviderError';
    this.kind = kind;
    this.statusCode = options.statusCode ?? null;
  }
}
