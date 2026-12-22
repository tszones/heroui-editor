import { describe, expect, test } from 'bun:test';
import {
  isNumberColumn,
  readCellNumber,
  sumCells,
} from '../src/table-numbers.ts';

describe('column sums', () => {
  test('adds grouped thousands and keeps the grouping', () => {
    expect(sumCells(['12,000', '8,500', '3,200', '2,600'])).toBe('26,300');
  });

  test('adds decimals exactly', () => {
    expect(sumCells(['0.1', '0.2'])).toBe('0.3');
    expect(sumCells(['1,234.5', '0.25', '10'])).toBe('1,244.75');
    expect(sumCells(['9007199254740993', '1'])).toBe('9007199254740994');
  });

  test('skips cells that are not numbers', () => {
    expect(sumCells(['12', 'n/a', '', '3 of 4', '8', '2026-12-22'])).toBe('20');
    expect(sumCells(['TBD', ''])).toBeNull();
    expect(sumCells(['12,00', '1.2.3', '1,2345'])).toBeNull();
  });

  test('keeps a shared currency and drops a mixed one', () => {
    expect(sumCells(['$1,200.50', '$99.50'])).toBe('$1,300.00');
    expect(sumCells(['¥300', '$200'])).toBe('500');
    expect(sumCells(['USD 300', 'USD 200'])).toBe('USD 500');
  });

  test('reads negative and full-width numbers', () => {
    expect(sumCells(['-5', '−3', '(2)', '１０'])).toBe('0');
    expect(sumCells(['-$1,500', '$200'])).toBe('-$1,300');
    expect(readCellNumber('(5')).toBeNull();
  });

  test('follows a column that writes thousands without commas', () => {
    expect(sumCells(['1200', '800'])).toBe('2000');
    expect(sumCells(['600', '700'])).toBe('1,300');
  });

  test('does not add percentages, but aligns them as numbers', () => {
    expect(sumCells(['12%', '30%'])).toBeNull();
    expect(isNumberColumn(['12%', '', '30%'])).toBe(true);
    expect(isNumberColumn(['12', '8', 'n/a'])).toBe(true);
    expect(isNumberColumn(['12', 'Lin', 'Zhou'])).toBe(false);
    expect(isNumberColumn(['', ''])).toBe(false);
  });
});
