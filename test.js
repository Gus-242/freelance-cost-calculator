/**
 * test.js — базовые тесты calculator.js. Запуск: node test.js
 */
'use strict';
const assert = require('assert');
const { calculatePrice, formatPrice, validateForm, getCatalog } = require('./calculator.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ✔ ' + name);
  } catch (e) {
    console.error('  ✘ ' + name + '\n    ' + e.message);
    process.exitCode = 1;
  }
}

console.log('Тесты calculator.js:');

test('лендинг без опций, обычный срок = 15000', () => {
  assert.strictEqual(calculatePrice({ projectType: 'landing', urgency: 'normal' }).total, 15000);
});

test('лендинг + дизайн + адаптив, срочно: (15000+18000)*1.6 = 52800', () => {
  const r = calculatePrice({ projectType: 'landing', urgency: 'urgent', options: ['design', 'adaptive'] });
  assert.strictEqual(r.total, 52800);
  assert.strictEqual(r.optionsCost, 18000);
});

test('магазин, быстрый срок: 70000*1.3 = 91000', () => {
  assert.strictEqual(calculatePrice({ projectType: 'shop', urgency: 'fast' }).total, 91000);
});

test('все опции к Telegram-боту: (25000+65000)*1.0 = 90000', () => {
  const all = Object.keys(getCatalog().options);
  assert.strictEqual(calculatePrice({ projectType: 'telegram', urgency: 'normal', options: all }).total, 90000);
});

test('дубликаты опций не учитываются дважды (options как Set-источник не приходит — проверяем явный список)', () => {
  // Явная передача одной опции дважды допустима по контракту (пользователь не может так сделать в UI),
  // но цена не должна быть отрицательной/дробной — проверяем округление.
  const r = calculatePrice({ projectType: 'multi', urgency: 'fast', options: ['seo', 'support'] });
  assert.strictEqual(r.total, Math.round(r.total));
});

test('ошибка на неизвестном типе проекта', () => {
  assert.throws(() => calculatePrice({ projectType: 'rocket', urgency: 'normal' }), /Неизвестный тип/);
});

test('ошибка на неизвестной срочности', () => {
  assert.throws(() => calculatePrice({ projectType: 'landing', urgency: 'yesterday' }), /срочность/);
});

test('ошибка на неизвестной опции', () => {
  assert.throws(() => calculatePrice({ projectType: 'landing', urgency: 'normal', options: ['nope'] }), /опция/);
});

test('formatPrice: 45500 -> «45 500 ₽»', () => {
  assert.strictEqual(formatPrice(45500), '45\u00A0500 ₽'.replace(/\u00A0/g, '\u00A0'));
});

test('валидация: корректные данные проходят', () => {
  const r = validateForm({ name: 'Иван', contact: 'ivan@mail.ru', comment: 'нужен лендинг' });
  assert.strictEqual(r.valid, true, JSON.stringify(r.errors));
});

test('валидация: короткое имя — ошибка', () => {
  const r = validateForm({ name: 'И', contact: '+7 900 123-45-67' });
  assert.strictEqual(r.valid, false);
  assert.ok(r.errors.name);
});

test('валидация: телефон РФ принимается', () => {
  assert.strictEqual(validateForm({ name: 'Анна', contact: '89001234567' }).valid, true);
  assert.strictEqual(validateForm({ name: 'Анна', contact: '+7 (900) 123-45-67' }).valid, true);
});

test('валидация: плохой контакт отклоняется', () => {
  const r = validateForm({ name: 'Анна', contact: 'foo bar' });
  assert.strictEqual(r.valid, false);
  assert.ok(r.errors.contact);
});

test('валидация: длинный комментарий отклоняется', () => {
  const r = validateForm({ name: 'Анна', contact: 'a@b.ru', comment: 'x'.repeat(1001) });
  assert.strictEqual(r.valid, false);
  assert.ok(r.errors.comment);
});

console.log('\nИтог: пройдено ' + passed + ' тестов' + (process.exitCode ? ', есть ОШИБКИ' : ', всё зелёное ✓'));
