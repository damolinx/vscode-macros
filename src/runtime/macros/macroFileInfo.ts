import { MacroLanguage } from './macroLanguage';

export interface MacroFileInfo {
  readonly extension: string;
  readonly featureMacro: boolean;
  readonly language: MacroLanguage;
}
