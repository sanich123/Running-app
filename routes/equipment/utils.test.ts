import { LANGUAGES } from '@const/enums';
import {
  getEquipmentDisplayName,
  getEquipmentSubtitle,
  getEquipmentTypeForSport,
  formatEquipmentDistance,
} from './utils';

describe('equipment helpers', () => {
  it.each([
    ['run', 'shoes'],
    ['walk', 'shoes'],
    ['hike', 'shoes'],
    ['bike', 'bike'],
    ['ride', 'bike'],
    ['swim', null],
    ['workout', null],
  ] as const)('maps %s to %s', (sport, type) => {
    expect(getEquipmentTypeForSport(sport)).toBe(type);
  });

  it('uses the nickname, then brand and model, then a localized generic name', () => {
    expect(
      getEquipmentDisplayName(
        { type: 'shoes', name: '  Race pair ', brand: 'ASICS', model: 'Metaspeed' },
        LANGUAGES.russian,
      ),
    ).toBe('Race pair');
    expect(
      getEquipmentDisplayName({ type: 'bike', name: null, brand: 'Canyon', model: 'Endurace' }, LANGUAGES.english),
    ).toBe('Canyon Endurace');
    expect(getEquipmentDisplayName({ type: 'bike', name: null, brand: null, model: null }, LANGUAGES.russian)).toBe(
      'Велосипед',
    );
  });

  it('formats mileage and optional subtitle details', () => {
    expect(formatEquipmentDistance(12800, LANGUAGES.russian)).toBe('12,8');
    expect(getEquipmentSubtitle({ name: 'My bike', brand: 'Trek', model: 'Domane' })).toBe('Trek Domane');
    expect(getEquipmentSubtitle({ name: null, brand: 'Trek', model: 'Domane' })).toBeNull();
  });
});
