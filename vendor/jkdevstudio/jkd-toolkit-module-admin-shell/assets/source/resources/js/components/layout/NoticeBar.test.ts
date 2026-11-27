import { describe, expect, it } from 'vitest';
import { internalPath } from './NoticeBar';

const here = 'http://site.test/wp-admin/admin.php?page=jkd-toolkit&jkd_toolkit_lite=install_failed#/';

describe('internalPath', () => {
  it('reads a bare hash route', () => {
    expect(internalPath('#/license', here)).toBe('/license');
  });

  it('reads the route from an absolute link to the same admin page', () => {
    expect(internalPath('http://site.test/wp-admin/admin.php?page=jkd-toolkit#/migrations', here)).toBe('/migrations');
  });

  it('treats another admin page, another site and a plain link as external', () => {
    expect(internalPath('http://site.test/wp-admin/admin.php?page=other#/migrations', here)).toBeNull();
    expect(internalPath('http://site.test/wp-admin/themes.php?page=jkd-toolkit#/migrations', here)).toBeNull();
    expect(internalPath('https://hub.test/admin.php?page=jkd-toolkit#/migrations', here)).toBeNull();
    expect(internalPath('http://site.test/wp-admin/plugins.php', here)).toBeNull();
  });
});
