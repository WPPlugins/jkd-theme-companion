import { describe, expect, it } from 'vitest';
import { joinRestUrl } from './client';

describe('joinRestUrl', () => {
  it('appends a query on pretty permalinks', () => {
    expect(joinRestUrl('http://x.test/wp-json/jkd-toolkit/v1/', 'fonts/catalog?page=1&per_page=25'))
      .toBe('http://x.test/wp-json/jkd-toolkit/v1/fonts/catalog?page=1&per_page=25');
  });

  it('joins a query with & on plain permalinks', () => {
    expect(joinRestUrl('http://x.test/index.php?rest_route=/jkd-toolkit/v1/', '/fonts/catalog?page=1'))
      .toBe('http://x.test/index.php?rest_route=/jkd-toolkit/v1/fonts/catalog&page=1');
  });

  it('leaves a path without a query alone', () => {
    expect(joinRestUrl('http://x.test/index.php?rest_route=/jkd-toolkit/v1/', 'nonce'))
      .toBe('http://x.test/index.php?rest_route=/jkd-toolkit/v1/nonce');
  });
});
