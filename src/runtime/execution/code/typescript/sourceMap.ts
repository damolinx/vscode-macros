import * as sm from 'source-map';
import * as sms from 'source-map-support';
import { Lazy } from '../../../../common/lazy';
import { Context } from '../../../../context';
import { getExecutionId } from '../../../execution/executionId';
import { matchExecutionSourceName } from '../executionSourceName';

const smsSupport = new Lazy((context: Context) =>
  sms.install({
    environment: 'node',
    retrieveSourceMap: (source: string) => {
      const match = matchExecutionSourceName(source);
      if (!match) {
        return null;
      }

      const executionId = getExecutionId(`${match.name}.ts`, match.index);
      const execution = context.executions.getExecution(executionId);
      if (!execution) {
        return null;
      }

      const map = null; // TODO: extractInlineSourceMap(execution.snapshot.getRunnableCode());
      if (!map) {
        return null;
      }

      return { url: execution.macro.uri.fsPath, map } as sms.UrlAndMap;
    },
  }),
);

export function ensureSourceMapSupport(context: Context): void {
  smsSupport.initialize(context);
}

export function extractInlineSourceMap(code: string): sm.RawSourceMap | undefined {
  const regex = /\/\/# sourceMappingURL=data:application\/json;base64,([^\n]+)/;
  const match = code.match(regex);
  if (!match) {
    return;
  }

  const base64 = match[1];
  const json = Buffer.from(base64, 'base64').toString('utf8');
  return JSON.parse(json);
}
