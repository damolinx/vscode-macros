export interface ExecutionOptions {
  /**
   * Share execution context across all instances.
   */
  persistent?: boolean;

  /**
   * Prevents automatic termination of macro at the end of the script.
   */
  retained?: boolean;

  /**
   * Macro can only have a single running instance.
   */
  singleton?: boolean;
}
