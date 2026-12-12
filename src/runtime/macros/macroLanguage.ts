export type MacroLanguageId = 'javascript' | 'typescript';

export interface MacroLanguageOptions {
  readonly id: MacroLanguageId;
  readonly name: string;
  readonly defaultExtension: string;
  readonly exclusionExtensions: readonly string[];
  readonly extensions: readonly string[];
}

export class MacroLanguage {
  public readonly id: MacroLanguageId;
  public readonly name: string;
  public readonly defaultExtension: string;
  public readonly exclusionExtensions: readonly string[];
  public readonly extensions: readonly string[];

  public constructor(options: MacroLanguageOptions) {
    this.id = options.id;
    this.name = options.name;
    this.defaultExtension = options.defaultExtension;
    this.exclusionExtensions = options.exclusionExtensions;
    this.extensions = options.extensions;
  }

  public matchExtension(path: string): string | undefined {
    const lowerPath = path.toLowerCase();

    for (const extension of this.exclusionExtensions) {
      if (lowerPath.endsWith(extension.toLowerCase())) {
        return;
      }
    }

    return this.extensions.find((extension) => lowerPath.endsWith(extension.toLowerCase()));
  }
}
