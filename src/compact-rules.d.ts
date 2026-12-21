// esbuild bundles the JSON; this keeps TypeScript from type-checking the 800 KB file itself.
declare module '@duckduckgo/autoconsent/rules/compact-rules.json' {
  import type { IndexedCMPRuleset } from '@duckduckgo/autoconsent';

  const rules: IndexedCMPRuleset;
  export default rules;
}
