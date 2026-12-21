import { describe, expect, it } from 'vitest';
import { customRules } from '../../src/custom-rules';

const rulesFor = (url: string) =>
  customRules.filter((rule) => new RegExp(rule.runContext?.urlPattern ?? '^$').test(url)).map((rule) => rule.name);

describe('customRules', () => {
  it('limits every rule to its sites', () => {
    for (const rule of customRules) expect(rule.runContext?.urlPattern, rule.name).toBeTruthy();
  });

  it.each([
    ['https://www.check24.de/', ['check24-retry']],
    ['https://kfz.check24.de/versicherung', ['check24-retry']],
    ['https://www.lemonde.fr/en/', ['lemonde-wall']],
    ['https://www.corriere.it/', ['rcs-privacy-wall']],
    ['https://www.gazzetta.it/calcio/', ['rcs-privacy-wall']],
    ['https://www.wetter.com/deutschland/', ['wetter-contentpass']],
    ['https://example.com/?next=https://www.lemonde.fr/', []],
    ['https://notcheck24.de/', []],
  ])('runs on %s: %j', (url, names) => {
    expect(rulesFor(url)).toEqual(names);
  });
});
