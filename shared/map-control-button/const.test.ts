import { MAP_CONTROL_BUTTON_SIZE, getMapControlButtonStyle } from './const';

describe('map control button styles', () => {
  it('uses the same compact size as the activity settings control', () => {
    expect(MAP_CONTROL_BUTTON_SIZE).toBe(44);
  });

  it('uses an opaque circular surface with a subtle outline', () => {
    expect(getMapControlButtonStyle(48, '#ffffff', '#dddddd')).toEqual(
      expect.objectContaining({
        backgroundColor: '#ffffff',
        borderColor: '#dddddd',
        borderRadius: 24,
        height: 48,
        width: 48,
      }),
    );
  });
});
