import { uriBasename, parentUri } from '../../../common/uri';
import { Execution } from '../execution';
import { getExecutionIdDisplayName } from '../executionId';

export interface ExecutionSourceName {
  name: string;
  index: string;
}

export function getExecutionSourceName({ id, macro }: Execution): string {
  const parentName = uriBasename(parentUri(macro.uri));
  const filename =
    macro.languageId === 'typescript'
      ? `[${getExecutionIdDisplayName(id)}] ${parentName}/${uriBasename(macro.uri, true)}.js`
      : `${parentName}/${uriBasename(macro.uri)}`;
  return filename;
}

export function matchExecutionSourceName(str: string): ExecutionSourceName | undefined {
  const match = str.match(/^\[@(startup(?:\(\d+\))?|\d+)\]\s(.+?)\.js$/);
  return match ? { name: match[2], index: match[1] } : undefined;
}
