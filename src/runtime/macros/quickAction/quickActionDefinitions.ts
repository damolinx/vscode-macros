export type QuickActionDefinitions = Record<string, QuickAction>;

export interface QuickAction {
  readonly commands: readonly QuickActionCommand[];

  readonly createCommand?: boolean | { readonly id?: string };
  readonly description?: string;
}

export interface QuickActionCommand {
  readonly command: string;
  readonly args?: readonly unknown[];
}
