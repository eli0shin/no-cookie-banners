import { describe, expect, it } from 'vitest';
import { initResponse } from '../../src/init-response';
import { customRules } from '../../src/custom-rules';

const ruleNames = (url: string, isTop: boolean) =>
  initResponse(url, isTop).rules.compact?.r.map((rule) => rule[1]) ?? [];

describe('initResponse', () => {
  it('uses the settings docs/research.md recommends', () => {
    const { type, config } = initResponse('https://example.com/', true);
    expect(type).toBe('initResp');
    expect(config).toMatchObject({
      enabled: true,
      autoAction: 'optOut',
      heuristicMode: 'tier2',
      enablePrehide: true,
      enableCosmeticRules: true,
      enableGeneratedRules: true,
      enablePopupMutationObserver: true,
    });
  });

  it('sends the generic platform rules to every top frame', () => {
    const names = ruleNames('https://example.com/', true);
    expect(names).toEqual(expect.arrayContaining(['cookieyes', 'Test page CMP']));
  });

  it('adds site-specific rules only on their sites', () => {
    // meplayable's rule is limited to ^https?://(www\.)?meplayable\.com/
    expect(ruleNames('https://www.meplayable.com/', true)).toContain('meplayable');
    expect(ruleNames('https://example.com/', true)).not.toContain('meplayable');
  });

  it('sends frames only the rules that run in frames', () => {
    const frameNames = ruleNames('https://example.com/', false);
    const topNames = ruleNames('https://example.com/', true);
    expect(frameNames.length).toBeGreaterThan(0);
    expect(frameNames.length).toBeLessThan(topNames.length);
  });

  it('includes our own rules', () => {
    expect(initResponse('https://example.com/', true).rules.autoconsent).toBe(customRules);
  });
});
