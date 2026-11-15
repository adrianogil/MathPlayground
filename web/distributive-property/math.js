(function (root) {
  'use strict';

  // Inputs and parts are integer hundredths; products are integer ten-thousandths.
  // At the input limit all arithmetic stays within Number's exact integer range.
  const MAX_CENTS = 1000000;

  function parse(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    const text = String(value).trim();
    if (text.length > 64 || !/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text)) return null;
    const negative = text.startsWith('-');
    const [whole, rawFraction = ''] = text.replace(/^[+-]/, '').replace(',', '.').split('.');
    const fraction = rawFraction.replace(/0+$/, '');
    if (fraction.length > 2) return null;
    const magnitude = BigInt(whole || '0') * 100n + BigInt(fraction.padEnd(2, '0'));
    if (magnitude > BigInt(MAX_CENTS)) return null;
    return magnitude === 0n ? 0 : Number(magnitude) * (negative ? -1 : 1);
  }

  function format(value, scale = 2) {
    if (!Number.isSafeInteger(value) || !Number.isInteger(scale) || scale < 0 || scale > 12) {
      throw new RangeError('O valor deve ser um inteiro exato e a escala deve estar entre 0 e 12.');
    }
    const digits = String(Math.abs(value)).padStart(scale + 1, '0');
    const whole = (scale ? digits.slice(0, -scale) : digits).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const fraction = scale ? digits.slice(-scale).replace(/0+$/, '') : '';
    return (value < 0 ? '−' : '') + whole + (fraction ? ',' + fraction : '');
  }

  function validCents(value) {
    return Number.isInteger(value) && Math.abs(value) <= MAX_CENTS;
  }

  function calculate(aCents, bCents, factor, firstMagnitudeCents) {
    if (!validCents(aCents) || !validCents(bCents) || (factor !== 'A' && factor !== 'B')) {
      throw new RangeError('Informe dois números válidos e escolha o fator A ou B.');
    }
    const selected = factor === 'A' ? aCents : bCents;
    const other = factor === 'A' ? bCents : aCents;
    if (!Number.isInteger(firstMagnitudeCents) || firstMagnitudeCents < 0 || firstMagnitudeCents > Math.abs(selected)) {
      throw new RangeError('A primeira parte deve estar entre zero e o módulo do fator escolhido.');
    }
    const first = firstMagnitudeCents === 0 ? 0 : firstMagnitudeCents * Math.sign(selected);
    const second = selected - first;
    return {
      selected,
      other,
      first,
      second,
      partial1: first * other || 0,
      partial2: second * other || 0,
      total: aCents * bCents || 0,
      splitPercent: selected === 0 ? 0 : firstMagnitudeCents / Math.abs(selected) * 100,
    };
  }

  function suggestedSplit(valueCents) {
    if (!validCents(valueCents)) throw new RangeError('Informe um número válido.');
    const magnitude = Math.abs(valueCents);
    if (magnitude === 0) return 0;
    const place = 10 ** (String(magnitude).length - 1);
    const first = Math.floor(magnitude / place) * place;
    // A round number has no remainder, so begin with two balanced parts instead.
    return first === magnitude ? Math.floor(magnitude / 2) : first;
  }

  const api = { MAX_CENTS, parse, format, calculate, suggestedSplit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DistributiveMath = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
