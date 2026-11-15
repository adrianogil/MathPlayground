(function () {
  'use strict';
  const M = window.DistributiveMath;
  const $ = id => document.getElementById(id);
  const state = { a: 1200, b: 1800, factor: 'B', magnitude: 1000, valid: true, step: 100 };
  let announcementTimer;
  const plain = cents => String(cents / 100).replace('.', ',');
  const number = (value, scale = 2) => M.format(value, scale);
  const operand = (value, scale = 2) => value < 0 ? `(${number(value, scale)})` : number(value, scale);
  const colored = (value, className, scale = 2) => `<span class="${className}">${operand(value, scale)}</span>`;
  const selectedValue = () => state.factor === 'A' ? state.a : state.b;
  function updateStep() {
    const selected = Math.abs(selectedValue());
    state.step = selected % 100 === 0 && state.magnitude % 100 === 0 ? 100 : selected % 10 === 0 && state.magnitude % 10 === 0 ? 10 : 1;
  }
  function announce(text) {
    clearTimeout(announcementTimer);
    announcementTimer = setTimeout(() => { $('announcement').textContent = text; }, 250);
  }
  function render({ preservePart = false, announceResult = true } = {}) {
    const result = M.calculate(state.a, state.b, state.factor, state.magnitude);
    const { selected, other, first, second, partial1, partial2, total, splitPercent } = result;
    const factor = state.factor;
    const otherFactor = factor === 'A' ? 'B' : 'A';
    const firstTerm = colored(first, 'teal');
    const secondTerm = colored(second, 'coral');
    const expanded = factor === 'B'
      ? `${operand(other)} × ${firstTerm} + ${operand(other)} × ${secondTerm}`
      : `${firstTerm} × ${operand(other)} + ${secondTerm} × ${operand(other)}`;
    const factored = factor === 'B'
      ? `${operand(other)} × (${firstTerm} + ${secondTerm})`
      : `(${firstTerm} + ${secondTerm}) × ${operand(other)}`;
    $('explorer').hidden = false;
    $('empty-state').hidden = true;
    $('steps-section').hidden = false;
    $('main-equation').innerHTML = `${factored} <span class="answer">= ${number(total, 4)}</span>`;
    $('symbolic-rule').textContent = factor === 'B' ? 'A × (B₁ + B₂) = A × B₁ + A × B₂' : '(A₁ + A₂) × B = A₁ × B + A₂ × B';
    const range = $('split');
    range.max = Math.abs(selected) || 1;
    range.step = state.step;
    range.value = state.magnitude;
    range.disabled = selected === 0;
    range.style.setProperty('--split', `${splitPercent}%`);
    range.setAttribute('aria-label', `Decompor o número ${factor}`);
    range.setAttribute('aria-valuetext', `${factor} igual a ${number(selected)}; primeira parte ${number(first)}; segunda parte ${number(second)}`);
    $('split-ratio').textContent = `${number(Math.round(splitPercent * 10), 1)}% na primeira parte`;
    $('split-help').textContent = selected === 0
      ? 'O fator escolhido é zero: nesta barra, as duas partes são zero.'
      : `Arraste para dividir ${number(selected)}. Use ← e → para ajustar ${number(state.step)}.`;
    $('part-one-label').textContent = `${factor}₁ = ${number(first)}`;
    $('part-two-label').textContent = `${factor}₂ = ${number(second)}`;
    $('first-part-label').textContent = `Valor de ${factor}₁`;
    if (!preservePart) $('first-part').value = plain(first);
    $('first-part').disabled = selected === 0;
    $('suggest').disabled = selected === 0;
    $('half').disabled = selected === 0;
    $('split-detail').textContent = `${number(selected)} = ${operand(first)} + ${operand(second)}.`;

    const isArea = state.a > 0 && state.b > 0;
    const isZero = state.a === 0 || state.b === 0;
    $('diagram').hidden = isZero;
    $('diagram-top').textContent = `${factor} = ${number(selected)}`;
    $('diagram-side').textContent = `${otherFactor} = ${number(other)}`;
    const firstWidth = splitPercent;
    const secondWidth = 100 - splitPercent;
    for (const [id, width, value] of [['area-one', firstWidth, partial1], ['area-two', secondWidth, partial2]]) {
      $(id).style.width = `${width}%`;
      $(id).classList.toggle('narrow', width < 17);
      $(id).classList.toggle('zero', width === 0);
      $(`${id}-value`).textContent = number(value, 4);
    }
    $('diagram').setAttribute('aria-label', `Duas partes de ${factor}: ${number(first)} e ${number(second)}. Produtos parciais: ${number(partial1, 4)} e ${number(partial2, 4)}.`);
    $('diagram-caption').textContent = isZero
      ? 'Um dos fatores é zero. Cada produto parcial e a soma também são zero.'
      : isArea ? 'A largura acompanha cada parcela; os valores mostram os produtos parciais. Altura ilustrativa.'
      : 'A largura representa o tamanho de cada parcela, sem o sinal. Os valores mantêm os sinais da conta.';
    $('constant-product').textContent = number(total, 4);
    $('invariant-value').textContent = number(total, 4);
    $('step-decompose').innerHTML = `${number(selected)} = ${firstTerm} + ${secondTerm}`;
    $('step-distribute').innerHTML = expanded;
    const multiplicationOne = factor === 'B' ? `${operand(other)} × ${firstTerm}` : `${firstTerm} × ${operand(other)}`;
    const multiplicationTwo = factor === 'B' ? `${operand(other)} × ${secondTerm}` : `${secondTerm} × ${operand(other)}`;
    $('step-multiply').innerHTML = `<span class="line">${multiplicationOne} = ${colored(partial1, 'teal', 4)}</span><span class="line">${multiplicationTwo} = ${colored(partial2, 'coral', 4)}</span>`;
    $('step-add').innerHTML = `${operand(partial1, 4)} + ${operand(partial2, 4)}<strong class="total">= ${number(total, 4)}</strong>`;
    $('check-equation').innerHTML = `Conferindo a conta original: <strong>${operand(state.a)} × ${operand(state.b)} = ${number(total, 4)}</strong>`;
    if (announceResult) announce(`${factor}: ${number(selected)} igual a ${number(first)} mais ${number(second)}. Produtos parciais: ${number(partial1, 4)} e ${number(partial2, 4)}. Soma: ${number(total, 4)}.`);
  }
  function clearPartError() {
    $('part-error').textContent = '';
    $('first-part').removeAttribute('aria-invalid');
  }
  function readInputs() {
    const a = M.parse($('number-a').value);
    const b = M.parse($('number-b').value);
    $('number-a').setAttribute('aria-invalid', String(a === null));
    $('number-b').setAttribute('aria-invalid', String(b === null));
    state.valid = a !== null && b !== null;
    if (!state.valid) {
      clearTimeout(announcementTimer);
      $('announcement').textContent = '';
      const fields = [a === null ? 'A' : '', b === null ? 'B' : ''].filter(Boolean).join(' e ');
      $('input-error').textContent = `Confira ${fields}: digite um número de −10.000 a 10.000, com até 2 casas decimais e sem separador de milhar.`;
      $('explorer').hidden = true;
      $('steps-section').hidden = true;
      $('empty-state').hidden = false;
      return;
    }
    const oldSelected = selectedValue();
    state.a = a;
    state.b = b;
    if (oldSelected !== selectedValue()) state.magnitude = M.suggestedSplit(selectedValue());
    $('input-error').textContent = '';
    clearPartError();
    updateStep();
    render();
  }
  $('number-a').addEventListener('input', readInputs);
  $('number-b').addEventListener('input', readInputs);
  document.querySelectorAll('input[name="factor"]').forEach(radio => {
    radio.addEventListener('change', () => {
      state.factor = radio.value;
      state.magnitude = M.suggestedSplit(selectedValue());
      updateStep();
      clearPartError();
      if (state.valid) render();
    });
  });
  $('split').addEventListener('input', event => {
    state.magnitude = Number(event.target.value);
    clearPartError();
    render();
  });
  $('first-part').addEventListener('input', () => {
    const value = M.parse($('first-part').value);
    const selected = selectedValue();
    if (value === null || value < Math.min(0, selected) || value > Math.max(0, selected)) {
      $('part-error').textContent = `Use um valor entre ${number(Math.min(0, selected))} e ${number(Math.max(0, selected))}, com até 2 casas decimais. A conta mantém a última divisão válida.`;
      $('first-part').setAttribute('aria-invalid', 'true');
      return;
    }
    clearPartError();
    state.magnitude = Math.abs(value);
    updateStep();
    render({ preservePart: true });
  });
  $('suggest').addEventListener('click', () => {
    state.magnitude = M.suggestedSplit(selectedValue());
    clearPartError();
    updateStep();
    render();
  });
  $('half').addEventListener('click', () => {
    state.magnitude = Math.floor(Math.abs(selectedValue()) / 2);
    clearPartError();
    updateStep();
    render();
    if (Math.abs(selectedValue()) % 2 !== 0) {
      $('part-error').textContent = 'As partes diferem em 0,01 para manter até 2 casas decimais. A soma continua exata.';
    }
  });
  document.querySelectorAll('[data-example]').forEach(button => {
    button.addEventListener('click', () => {
      const [a, b] = button.dataset.example.split(',');
      $('number-a').value = a.replace('.', ',');
      $('number-b').value = b.replace('.', ',');
      state.factor = 'B';
      document.querySelector('input[name="factor"][value="B"]').checked = true;
      state.magnitude = M.suggestedSplit(M.parse(b));
      readInputs();
    });
  });
  render({ announceResult: false });
}());
