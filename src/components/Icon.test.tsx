// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { Icon } from './Icon';

afterEach(cleanup);

describe('Icon: aset PNG pixel-art dengan fallback vektor', () => {
  it('memakai PNG 24x24 untuk ikon semantik berukuran >= 12 px', () => {
    const { container } = render(<Icon name="info" size={18} />);
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('/pixel-assets/icons/ui/info.png');
    expect(img?.getAttribute('width')).toBe('18');
  });

  it('memetakan nama ikon ke berkas PNG yang benar', () => {
    for (const [name, file] of [
      ['bookOpen', 'book-open'],
      ['clock', 'time'],
      ['lock', 'lock'],
      ['sparkles', 'sparkles'],
      ['footprints', 'footprints'],
    ] as const) {
      const { container, unmount } = render(<Icon name={name} size={16} />);
      expect(container.querySelector('img')?.getAttribute('src')).toBe(`/pixel-assets/icons/ui/${file}.png`);
      unmount();
    }
  });

  it('tetap memakai vektor untuk ikon kecil (< 12 px) dan ikon tanpa PNG (chevron)', () => {
    for (const props of [{ name: 'info' as const, size: 10 }, { name: 'chevronRight' as const, size: 18 }]) {
      const { container, unmount } = render(<Icon {...props} />);
      expect(container.querySelector('img')).toBeNull();
      expect(container.querySelector('svg')).not.toBeNull();
      unmount();
    }
  });

  it('bila PNG gagal dimuat, jatuh ke ikon vektor', () => {
    const { container } = render(<Icon name="star" size={16} />);
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    fireEvent.error(img!);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('svg')).not.toBeNull();
  });
});
