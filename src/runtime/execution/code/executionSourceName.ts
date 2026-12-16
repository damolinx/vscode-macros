import { uriBasename, parentUri } from '../../../common/uri';
import { Execution } from '../execution';
import { getExecutionIdDisplayName } from '../executionId';

export function getExecutionSourceName({
  id,
  snapshot: { macroUri, macroLanguageId },
}: Execution): string {
  const parentName = uriBasename(parentUri(macroUri));
  const filename =
    macroLanguageId === 'typescript'
      ? `[${getExecutionIdDisplayName(id)}] ${parentName}/${uriBasename(macroUri, true)}.js`
      : `${parentName}/${uriBasename(macroUri)}`;
  return filename;
}

export function matchExecutionSourceName(str: string): { name: string; index: string } | undefined {
  const match = str.match(/^\[@(startup(?:\(\d+\))?|\d+)\]\s(.+?)\.js$/);
  return match ? { name: match[2], index: match[1] } : undefined;
}
