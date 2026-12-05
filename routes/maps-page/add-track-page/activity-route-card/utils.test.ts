import { getRouteOutlinePath } from './utils';

describe('getRouteOutlinePath', () => {
  it('projects GPS points into a centered vector outline', () => {
    expect(
      getRouteOutlinePath([
        { latitude: 55, longitude: 37 },
        { latitude: 55.001, longitude: 37.002 },
        { latitude: 55.003, longitude: 37.001 },
      ]),
    ).toMatch(/^M[\d.]+,[\d.]+ L[\d.]+,[\d.]+ L[\d.]+,[\d.]+$/);
  });

  it('ignores invalid points and rejects routes without two distinct coordinates', () => {
    expect(getRouteOutlinePath([{ latitude: 55, longitude: 37 }])).toBeNull();
    expect(
      getRouteOutlinePath([
        { latitude: Number.NaN, longitude: 37 },
        { latitude: 55, longitude: 37 },
        { latitude: 55, longitude: 37 },
      ]),
    ).toBeNull();
  });

  it('centers a straight route when one coordinate has no spread', () => {
    expect(
      getRouteOutlinePath([
        { latitude: 55, longitude: 37 },
        { latitude: 55.001, longitude: 37 },
      ]),
    ).toMatch(/^M[\d.]+,[\d.]+ L[\d.]+,[\d.]+$/);
    expect(
      getRouteOutlinePath([
        { latitude: 55, longitude: 37 },
        { latitude: 55, longitude: 37.001 },
      ]),
    ).toMatch(/^M[\d.]+,[\d.]+ L[\d.]+,[\d.]+$/);
  });
});
