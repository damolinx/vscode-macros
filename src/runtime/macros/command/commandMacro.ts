import { Macro } from '../macro';
import { MacroLanguageId } from '../macroLanguage';
import { CommandMacroId } from './commandMacroId';

export class CommandMacro extends Macro<CommandMacroId> {
  public get languageId(): MacroLanguageId {
    return 'javascript'; // TODO: settings-macro?
  }

  public get name(): string {
    return this.id;
  }
}
