import assert from 'node:assert/strict';
import test from 'node:test';

import {
  POSTER_SIZES,
  POSTER_TEMPLATES,
  clampScrimOpacity,
  computeCoverCrop,
  fitWrappedText,
  getPosterSize,
  normalizePosterText,
  wrapTextLines,
} from '../src/core/poster/render.ts';

test('poster registry defines exactly 3 templates and 3 sizes', () => {
  assert.deepEqual(
    POSTER_TEMPLATES.map((t) => t.id),
    ['overlay', 'magazine', 'promo'],
  );
  assert.deepEqual(
    POSTER_SIZES.map((s) => s.id),
    ['1:1', '4:5', '9:16'],
  );
  assert.deepEqual(getPosterSize('1:1'), {
    id: '1:1',
    width: 1080,
    height: 1080,
    labelFa: 'مربع 1:1',
    labelEn: 'Square 1:1',
  });
  assert.equal(getPosterSize('4:5').height, 1350);
  assert.equal(getPosterSize('9:16').height, 1920);
});

test('clampScrimOpacity maps 0..100 safely into 0..0.92', () => {
  assert.equal(clampScrimOpacity(0), 0);
  assert.equal(clampScrimOpacity(-25), 0);
  assert.equal(clampScrimOpacity(100), 0.92);
  assert.equal(clampScrimOpacity(200), 0.92);
  assert.ok(clampScrimOpacity(50) > 0.4 && clampScrimOpacity(50) < 0.5);
  assert.equal(clampScrimOpacity(Number.NaN), 0.55);
});

test('normalizePosterText omits blank/whitespace fields cleanly', () => {
  const empty = normalizePosterText({
    template: 'overlay',
    title: '   ',
    subtitle: '',
    orderText: '\n\t',
    badgeText: '۲۰٪ تخفیف',
  });
  assert.equal(empty.hasAnyText, false);
  assert.equal(empty.badgeText, '');

  const promo = normalizePosterText({
    template: 'promo',
    title: '  پکیج ویژه عروس  ',
    subtitle: '',
    orderText: 'رزرو از دایرکت',
    badgeText: '۲۰٪ تخفیف',
  });
  assert.equal(promo.hasAnyText, true);
  assert.equal(promo.title, 'پکیج ویژه عروس');
  assert.equal(promo.subtitle, '');
  assert.equal(promo.orderText, 'رزرو از دایرکت');
  assert.equal(promo.badgeText, '۲۰٪ تخفیف');
});

test('computeCoverCrop preserves target aspect ratio without distortion across all 3 sizes', () => {
  for (const size of POSTER_SIZES) {
    const landscape = computeCoverCrop(1920, 1080, size.width, size.height);
    assert.ok(landscape.sw > 0 && landscape.sh > 0);
    assert.ok(landscape.sx >= 0 && landscape.sy >= 0);
    assert.ok(landscape.sx + landscape.sw <= 1920.01);
    assert.ok(landscape.sy + landscape.sh <= 1080.01);
    assert.ok(Math.abs(landscape.sw / landscape.sh - size.width / size.height) < 0.01);

    const portrait = computeCoverCrop(900, 1800, size.width, size.height);
    assert.ok(Math.abs(portrait.sw / portrait.sh - size.width / size.height) < 0.01);
  }
});

test('wrapTextLines wraps long Persian text and breaks unbroken tokens safely', () => {
  const longPersian =
    'پکیج فوق‌العاده حرفه‌ای مراقبت و زیبایی پوست و مو همراه با مشاوره اختصاصی رایگان در تمام روزهای هفته';
  const lines = wrapTextLines(longPersian, 24);
  assert.ok(lines.length >= 4);
  for (const line of lines) {
    assert.ok(line.length <= 24, `Line exceeded width: ${line}`);
  }
  assert.equal(lines.join(' ').replace(/\s+/g, ' '), longPersian);

  const unbroken = wrapTextLines('تخفیففوقالعادهویژهاینستاگرامی', 10);
  assert.ok(unbroken.length >= 3);
  assert.equal(unbroken.join(''), 'تخفیففوقالعادهویژهاینستاگرامی');

  assert.deepEqual(wrapTextLines('   ', 20), []);
});

test('fitWrappedText steps font size down for long Persian titles without clipping', () => {
  const longTitle =
    'جشنواره بزرگ زیبایی و استایل تخصصی بانوان با تخفیف ویژه به مدت محدود در این هفته';
  const fitted = fitWrappedText(
    longTitle,
    500,
    180,
    68,
    28,
    1.32,
    (str, fontSize) => str.length * fontSize * 0.55,
  );
  assert.ok(fitted.fontSize <= 68 && fitted.fontSize >= 28);
  assert.ok(fitted.lines.length >= 2);
  assert.equal(fitted.lines.join(' ').replace(/\s+/g, ' '), longTitle);

  const blank = fitWrappedText('  ', 500, 180, 68, 28, 1.32, () => 0);
  assert.deepEqual(blank.lines, []);
  assert.equal(blank.totalHeight, 0);
});
