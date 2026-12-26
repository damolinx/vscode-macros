export type AgentLaunchMode = 'create' | 'edit' | 'fix';

export type AgentLaunchTarget = 'macro' | 'quickAction';

export interface AgentLaunchOptions {
  readonly mode?: AgentLaunchMode;
  readonly promptContext?: string;
  readonly target?: AgentLaunchTarget;
}
