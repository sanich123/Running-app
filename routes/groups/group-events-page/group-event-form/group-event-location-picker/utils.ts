import type { Coordinate } from './types';

export function formatCoordinates([longitude, latitude]: Coordinate) {
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

export function areAddressPartsEquivalent(first: string, second: string) {
  const normalizedFirst = normalizeAddressPart(first);
  const normalizedSecond = normalizeAddressPart(second);
  return (
    normalizedFirst === normalizedSecond ||
    (normalizedFirst.length >= 5 && normalizedSecond.includes(normalizedFirst)) ||
    (normalizedSecond.length >= 5 && normalizedFirst.includes(normalizedSecond))
  );
}

function normalizeAddressPart(value: string) {
  return value.toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}
