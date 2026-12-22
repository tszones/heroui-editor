import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  AccountAvatar,
  safeAccountImageSrc,
} from '../site/components/account-avatar.tsx';

const github = 'https://avatars.githubusercontent.com/u/1?v=4';

test('account avatars accept http(s) URLs and same-site paths only', () => {
  expect(safeAccountImageSrc(github)).toBe(github);
  expect(
    safeAccountImageSrc('  https://avatars.githubusercontent.com/u/1  ')
  ).toBe('https://avatars.githubusercontent.com/u/1');
  expect(safeAccountImageSrc('HTTPS://avatars.githubusercontent.com/u/1')).toBe(
    'https://avatars.githubusercontent.com/u/1'
  );
  expect(safeAccountImageSrc('http://127.0.0.1/avatar.png')).toBe(
    'http://127.0.0.1/avatar.png'
  );
  expect(safeAccountImageSrc('/avatars/me.png')).toBe('/avatars/me.png');
  expect(safeAccountImageSrc('/avatars/me.png?v=1#face')).toBe(
    '/avatars/me.png?v=1#face'
  );
  expect(safeAccountImageSrc(null)).toBeNull();
  expect(safeAccountImageSrc(undefined)).toBeNull();
  expect(safeAccountImageSrc('')).toBeNull();
  expect(safeAccountImageSrc('   ')).toBeNull();
  expect(safeAccountImageSrc('not a url')).toBeNull();
  expect(safeAccountImageSrc('javascript:alert(1)')).toBeNull();
  expect(safeAccountImageSrc('JavaScript:alert(1)')).toBeNull();
  expect(safeAccountImageSrc('data:text/html,hi')).toBeNull();
  expect(safeAccountImageSrc('blob:https://example.com/uuid')).toBeNull();
  expect(safeAccountImageSrc('file:///etc/passwd')).toBeNull();
  expect(safeAccountImageSrc('ftp://example.com/a.png')).toBeNull();
  expect(safeAccountImageSrc('vbscript:msgbox(1)')).toBeNull();
  expect(safeAccountImageSrc('//avatars.githubusercontent.com/u/1')).toBeNull();
  expect(safeAccountImageSrc('/\\evil.example/a.png')).toBeNull();
  expect(safeAccountImageSrc('https://user:pass@example.com/a.png')).toBeNull();
  expect(safeAccountImageSrc('https://example.com/a.png\n')).toBeNull();
  expect(safeAccountImageSrc('https://example.com/a b.png')).toBeNull();
});

test('account avatar markup falls back without rendering an unsafe image URL', () => {
  const unsafe = renderToStaticMarkup(
    <AccountAvatar image="javascript:alert(1)" placement="button" />
  );
  expect(unsafe).toContain('<svg');
  expect(unsafe).not.toContain('<img');
  expect(unsafe.toLowerCase()).not.toContain('javascript:');

  const missing = renderToStaticMarkup(
    <AccountAvatar image={null} placement="menu" />
  );
  expect(missing).toContain('<svg');
  expect(missing).not.toContain('<img');
});
