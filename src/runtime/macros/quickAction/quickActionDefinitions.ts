export type QuickActionDefinitions = Record<string, QuickActionDefinition>;

export interface QuickActionDefinition {
  readonly commands?: readonly QuickActionCommand[];
  readonly createCommand?: boolean | { readonly id?: string };
  readonly description?: string;
}

export type QuickActionCommand = string | QuickActionCommandDefinition;

export interface QuickActionCommandDefinition {
  readonly command: string;
  readonly args?: readonly unknown[];
  readonly delay?: number;
  readonly repeat?: number;
}
