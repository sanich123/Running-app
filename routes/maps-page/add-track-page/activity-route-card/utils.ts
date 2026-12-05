import type { ActivityRouteOutlinePoint } from '@R/runich-api/activity-types';

const VIEWBOX_SIZE = 48;
const VIEWBOX_PADDING = 6;

export function getRouteOutlinePath(points: ActivityRouteOutlinePoint[]): string | null {
  const validPoints = points.filter(
    ({ latitude, longitude }) => Number.isFinite(latitude) && Number.isFinite(longitude),
  );
  if (validPoints.length < 2) return null;

  const meanLatitude = validPoints.reduce((sum, { latitude }) => sum + latitude, 0) / validPoints.length;
  const longitudeScale = Math.cos((meanLatitude * Math.PI) / 180);
  const projectedPoints = validPoints.map(({ latitude, longitude }) => ({
    x: longitude * longitudeScale,
    y: latitude,
  }));
  const minX = Math.min(...projectedPoints.map(({ x }) => x));
  const maxX = Math.max(...projectedPoints.map(({ x }) => x));
  const minY = Math.min(...projectedPoints.map(({ y }) => y));
  const maxY = Math.max(...projectedPoints.map(({ y }) => y));
  if (minX === maxX && minY === maxY) return null;

  const drawableSize = VIEWBOX_SIZE - VIEWBOX_PADDING * 2;
  const scale = Math.min(
    maxX > minX ? drawableSize / (maxX - minX) : Number.POSITIVE_INFINITY,
    maxY > minY ? drawableSize / (maxY - minY) : Number.POSITIVE_INFINITY,
  );
  const routeWidth = (maxX - minX) * scale;
  const routeHeight = (maxY - minY) * scale;
  const offsetX = (VIEWBOX_SIZE - routeWidth) / 2;
  const offsetY = (VIEWBOX_SIZE - routeHeight) / 2;

  return projectedPoints
    .map(({ x, y }, index) => {
      const command = index === 0 ? 'M' : 'L';
      const svgX = (offsetX + (x - minX) * scale).toFixed(1);
      const svgY = (offsetY + (maxY - y) * scale).toFixed(1);
      return `${command}${svgX},${svgY}`;
    })
    .join(' ');
}
