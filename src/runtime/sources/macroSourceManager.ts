import * as vscode from 'vscode';
import { Context } from '../../context';
import {
  RegistrationResult,
  UnregistrationResult,
  UriConfigurationManager,
} from '../configuration/uriConfigurationManager';
import { createUriFromId } from '../id';
import { QuickActionSource } from './quickActionSource';
import { SourceId } from './sourceId';
import { SourceManager } from './sourceManager';
import { UnownedSource } from './unownedSource';
import { UntitledSource } from './untitledSource';

export class MacroSourceManager extends SourceManager {
  constructor(context: Context) {
    super(context, new UriConfigurationManager('macros.sourceDirectories'));

    if (vscode.workspace.workspaceFolders?.length) {
      this.attachSources(
        [
          {
            source: new QuickActionSource(this.context, vscode.ConfigurationTarget.Workspace),
            configured: false,
          },
        ],
        true,
      );
    }
    this.attachSources([
      {
        source: new QuickActionSource(this.context, vscode.ConfigurationTarget.Global),
        configured: false,
      },
      { source: new UnownedSource(this.context), configured: false },
      { source: new UntitledSource(this.context), configured: false },
    ]);
  }

  public register(
    target?: vscode.ConfigurationTarget,
    ...uris: vscode.Uri[]
  ): Promise<RegistrationResult[]> {
    // TODO: this will fire N configurationchanged events which is not ideal
    return Promise.all(uris.map((id) => this.configuration.register(id, target)));
  }

  public async unregister(
    target?: vscode.ConfigurationTarget,
    ...sourceIds: SourceId[]
  ): Promise<UnregistrationResult[]> {
    // TODO: this will fire N configurationchanged events which is not ideal
    if (target !== undefined) {
      return Promise.all(
        sourceIds.map((id) => this.configuration.unregister(createUriFromId(id), target)),
      );
    }

    const results = await Promise.all(
      sourceIds.map((id) => this.configuration.unregisterAll(createUriFromId(id))),
    );
    return results.flat();
  }
}
