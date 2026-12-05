import { getProductionBucketFallbackUri, getProductionCdnUri } from './utils';

describe('production image URLs', () => {
  it('uses the production CDN for public bucket images', () => {
    expect(getProductionCdnUri('https://s3.twcstorage.ru/runich-production/user-id/uploads/moderated/photo.webp')).toBe(
      'https://q0tsp3wn9v.cdn.twcstorage.ru/user-id/uploads/moderated/photo.webp',
    );
  });

  it.each([
    'https://s3.twcstorage.ru/other-bucket/user-id/photo.webp',
    'https://s3.twcstorage.ru/runich-production/user-id/photo.webp?signature=value',
    'https://example.com/runich-production/user-id/photo.webp',
  ])('does not rewrite non-public or signed URL %s', (uri) => {
    expect(getProductionCdnUri(uri)).toBeNull();
  });

  it('falls back from the production CDN to the bucket URL', () => {
    expect(getProductionBucketFallbackUri('https://q0tsp3wn9v.cdn.twcstorage.ru/user-id/photo.webp')).toBe(
      'https://s3.twcstorage.ru/runich-production/user-id/photo.webp',
    );
  });
});
