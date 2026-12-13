import * as vscode from 'vscode';
import { PathLike } from '../../common/uri';
import { MacroFileInfo } from './macroFileInfo';
import { MacroLanguage, MacroLanguageId } from './macroLanguage';

export const JavaScript = new MacroLanguage({
  id: 'javascript',
  name: 'JavaScript',
  defaultExtension: '.macro.js',
  exclusionExtensions: [],
  extensions: ['.macro.js', '.js', '.macro.cjs', '.cjs'],
});

export const TypeScript = new MacroLanguage({
  id: 'typescript',
  name: 'TypeScript',
  defaultExtension: '.macro.ts',
  exclusionExtensions: ['.d.ts'],
  extensions: ['.macro.ts', '.ts'],
});

export const AllMacroLanguages: readonly MacroLanguage[] = [JavaScript, TypeScript];

export const PreferredMacroLanguage = JavaScript;

export function getMacroExtensions(includeDot = true): readonly string[] {
  const extensions = AllMacroLanguages.flatMap((language) => language.extensions);
  return includeDot ? extensions : extensions.map((ext) => ext.substring(1));
}

export function isFeatureMacroFile(pathOrUri: PathLike): boolean {
  return resolveMacroFile(pathOrUri)?.featureMacro === true;
}

export function isMacroFile(pathOrUri: PathLike): boolean {
  return resolveMacroFile(pathOrUri) !== undefined;
}

export function isMacroLanguage(languageId: string): languageId is MacroLanguageId {
  return AllMacroLanguages.some(({ id }) => id === languageId);
}

export function resolveMacroFile(pathOrUri: PathLike): MacroFileInfo | undefined {
  const path = pathOrUri instanceof vscode.Uri ? pathOrUri.path : pathOrUri;

  for (const language of AllMacroLanguages) {
    const extension = language.matchExtension(path);

    if (extension) {
      return {
        extension,
        featureMacro: extension.startsWith('.macro.'),
        language,
      };
    }
  }

  return;
}

export function resolveMacroFileExtension(pathOrUri: PathLike): string | undefined {
  return resolveMacroFile(pathOrUri)?.extension;
}

export function resolveMacroLanguage(languageId: MacroLanguageId): MacroLanguage;
export function resolveMacroLanguage(languageId: string): MacroLanguage | undefined;
export function resolveMacroLanguage(
  languageId: string,
  defaultValue: MacroLanguage,
): MacroLanguage;
export function resolveMacroLanguage(
  languageId: string,
  defaultValue?: MacroLanguage,
): MacroLanguage | undefined {
  return AllMacroLanguages.find(({ id }) => languageId === id) ?? defaultValue;
}

export function resolveMacroLanguageFor(pathOrUri: PathLike): MacroLanguage | undefined {
  return resolveMacroFile(pathOrUri)?.language;
}
