import { filterCompactRules, type InitResponseMessage } from '@duckduckgo/autoconsent';
import compactRules from '@duckduckgo/autoconsent/rules/compact-rules.json';
import { autoconsentConfig } from './config';
import { customRules } from './custom-rules';

/**
 * The settings and rules for one frame: autoconsent's bundled rules that can run at this URL, plus our own.
 * Rules are bundled into the extension, never fetched at run time (map 001, D6).
 */
export function initResponse(url: string, isTop: boolean): InitResponseMessage {
  return {
    type: 'initResp',
    rules: {
      autoconsent: customRules,
      compact: filterCompactRules(compactRules, { url, mainFrame: isTop }),
    },
    config: { ...autoconsentConfig } as InitResponseMessage['config'],
  };
}
