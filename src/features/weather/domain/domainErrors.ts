export class InvalidCalendarDateError extends Error {
  constructor() {
    super('The value is not a valid calendar date.');
    this.name = 'InvalidCalendarDateError';
  }
}
