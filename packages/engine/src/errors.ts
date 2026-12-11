/** Thrown for any invalid engine input. The engine never "fixes" inputs silently (SPECS 6.3). */
export class EngineInputError extends Error {
  readonly issues: readonly string[];
  constructor(message: string, issues: readonly string[] = []) {
    super(issues.length > 0 ? `${message}: ${issues.join('; ')}` : message);
    this.name = 'EngineInputError';
    this.issues = issues;
  }
}
