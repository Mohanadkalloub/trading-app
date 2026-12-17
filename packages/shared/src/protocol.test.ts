import { describe, expect, it } from 'vitest';
import { isRange, parseClientMessage, parseServerMessage } from './index';

describe('parseClientMessage', () => {
  it('accepts a valid subscribe', () => {
    expect(parseClientMessage('{"type":"subscribe","symbols":["AAPL"]}')).toEqual({
      type: 'subscribe',
      symbols: ['AAPL'],
    });
  });

  it.each([
    'not json',
    'null',
    '{"type":"subscribe"}',
    '{"type":"subscribe","symbols":[1]}',
    '{"type":"subscribe","symbols":[""]}',
    '{"type":"ping"}',
    '{"type":"drop_tables"}',
  ])('rejects %s', (raw) => {
    expect(parseClientMessage(raw)).toBeNull();
  });

  it('rejects oversized symbol lists', () => {
    const symbols = Array.from({ length: 201 }, (_, i) => `S${i}`);
    expect(parseClientMessage(JSON.stringify({ type: 'subscribe', symbols }))).toBeNull();
  });
});

describe('parseServerMessage', () => {
  const quote = {
    symbol: 'AAPL',
    price: 1,
    previousClose: 1,
    change: 0,
    changePercent: 0,
    timestamp: 0,
  };

  it('accepts quotes', () => {
    expect(parseServerMessage(JSON.stringify({ type: 'quotes', quotes: [quote] }))).toEqual({
      type: 'quotes',
      quotes: [quote],
    });
  });

  it('rejects a quote with a missing field', () => {
    const { price: _price, ...broken } = quote;
    expect(parseServerMessage(JSON.stringify({ type: 'quotes', quotes: [broken] }))).toBeNull();
  });
});

describe('isRange', () => {
  it('narrows known ranges only', () => {
    expect(isRange('1D')).toBe(true);
    expect(isRange('2D')).toBe(false);
    expect(isRange(undefined)).toBe(false);
  });
});
