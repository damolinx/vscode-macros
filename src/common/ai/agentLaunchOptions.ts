export type AgentLaunchMode = 'create' | 'edit' | 'fix';

export interface AgentLaunchOptions {
  readonly mode?: AgentLaunchMode;
  readonly promptContext?: string;
}
