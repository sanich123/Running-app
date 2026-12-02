import { areAddressPartsEquivalent, formatCoordinates } from './utils';

describe('group event location utilities', () => {
  it('formats a selected map coordinate for manual address entry', () => {
    expect(formatCoordinates([37.61, 55.75])).toBe('55.75000, 37.61000');
  });

  it('recognizes identical and abbreviated address parts', () => {
    expect(areAddressPartsEquivalent('Tverskaya Street', 'Tverskaya Street')).toBe(true);
    expect(areAddressPartsEquivalent('Tverskaya', 'Tverskaya Street')).toBe(true);
    expect(areAddressPartsEquivalent('Tverskaya Street', 'Tverskaya')).toBe(true);
  });

  it('does not merge unrelated or too-short address parts', () => {
    expect(areAddressPartsEquivalent('Park', 'Park Avenue')).toBe(false);
    expect(areAddressPartsEquivalent('Tverskaya Street', 'Moscow')).toBe(false);
  });
});
