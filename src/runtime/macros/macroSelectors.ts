import * as vscode from 'vscode';
import { MacroLanguage } from './macroLanguage';
import { AllMacroLanguages } from './macroLanguages';

export const FeatureMacroDocumentSelector = buildDocumentSelector(AllMacroLanguages, true);

export const MacroDocumentSelector = buildDocumentSelector(AllMacroLanguages);

function buildDocumentSelector(
  languages: readonly MacroLanguage[],
  featureOnly?: true,
): vscode.DocumentSelector {
  const selector: vscode.DocumentFilter[] = [];

  for (const language of languages) {
    selector.push({ scheme: 'untitled', language: language.id });

    let extensions = language.extensions;
    if (featureOnly) {
      extensions = extensions
        .filter((ext) => ext.startsWith('.macro.'))
        .map((ext) => ext.substring(1));
    }

    if (extensions.length > 0) {
      selector.push({ pattern: `**/*.{${extensions.join(',')}}` });
    }
  }

  return selector;
}
