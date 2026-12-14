export interface ExecutionOptions {
  /**
   * Share execution context across all instances.
   */
  persistent?: boolean;

  /**
   * Keeps the execution active until cancellation is requested.
   */
  retained?: boolean;

  /**
   * Macro can only have a single running instance.
   */
  singleton?: boolean;
}
