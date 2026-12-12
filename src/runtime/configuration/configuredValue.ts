import { ConfigurationSite } from './configurationSite';

export interface ConfiguredValue<TValue = string> {
  readonly sites: [ConfigurationSite, ...ConfigurationSite[]];
  readonly value: TValue;
}
