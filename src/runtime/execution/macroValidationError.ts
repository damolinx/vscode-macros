import { MacroId } from '../macros/macroId';

export class MacroValidationError extends Error {
  constructor(
    message: string,
    public readonly macroId: MacroId,
  ) {
    super(message);
    this.name = 'MacroValidationError';
  }
}
