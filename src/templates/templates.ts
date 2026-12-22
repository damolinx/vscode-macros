import { NaturalComparer } from '../common/comparer';
import { Lazy } from '../common/lazy';
import { Context } from '../context';
import { MacroLanguageId } from '../runtime/macros/macroLanguage';
import { Manifest, Template } from './manifest';

const MACRO_TEMPLATES_DIR_RESOURCE = 'templates';

// Caching manifest since it is shipped with the extension, i.e. not expected to change.
const CachedManifest = new Lazy(async (context: Context) => {
  const raw = await context.readResource(MACRO_TEMPLATES_DIR_RESOURCE, 'manifest.json');
  const manifest = JSON.parse(raw) as Manifest;
  manifest.templates.sort((t1, t2) => NaturalComparer.compare(t1.label, t2.label));
  return manifest;
});

export async function loadTemplates(
  context: Context,
  languageId?: MacroLanguageId,
): Promise<(Template & { load: () => Promise<string> })[]> {
  const { templates } = await CachedManifest.get(context);
  return templates.map((template) => ({
    ...template,
    load: () => loadTemplate(template, languageId),
  }));

  async function loadTemplate(template: Template, languageId?: MacroLanguageId): Promise<string> {
    let content = '';

    const templatePath = (languageId && template.alternates?.[languageId]) ?? template.path;
    if (templatePath) {
      content = await context.readResource(MACRO_TEMPLATES_DIR_RESOURCE, templatePath);
      if (templatePath.endsWith('.ts')) {
        content = content.replace('// @ts-nocheck', '');
      }
    }

    return content;
  }
}
