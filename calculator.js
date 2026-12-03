/**
 * calculator.js — чистый модуль расчёта стоимости разработки и валидации формы.
 * Не зависит от DOM: работает и в браузере (window.Calculator), и в Node.js (module.exports).
 */
'use strict';

/** Каталог цен. Все суммы в рублях. Единый источник данных для UI и расчёта. */
const CATALOG = {
  projectTypes: {
    landing:   { label: 'Лендинг',              price: 15000 },
    multi:     { label: 'Многостраничный сайт', price: 40000 },
    shop:      { label: 'Интернет-магазин',     price: 70000 },
    telegram:  { label: 'Telegram-бот',         price: 25000 },
    chatbot:   { label: 'Чат-бот (VK/сайт)',    price: 30000 },
  },
  urgency: {
    normal: { label: 'Обычный (2–4 недели)', multiplier: 1.0 },
    fast:   { label: 'Быстрый (1–2 недели)', multiplier: 1.3 },
    urgent: { label: 'Срочно (до 5 дней)',   multiplier: 1.6 },
  },
  options: {
    design:    { label: 'Дизайн под ключ',          price: 10000 },
    adaptive:  { label: 'Адаптивная вёрстка',       price: 8000 },
    admin:     { label: 'Админ-панель / CMS',       price: 20000 },
    seo:       { label: 'SEO-базис',                price: 7000 },
    integrations: { label: 'Интеграции (оплата, CRM)', price: 15000 },
    support:   { label: 'Поддержка 1 месяц',        price: 5000 },
  },
};

const MIN_PRICE = 1000; // минимальная стоимость заказа, ₽

/**
 * Рассчитывает стоимость проекта.
 * @param {{projectType: string, urgency: string, options?: string[]}} cfg
 * @returns {{base:number, optionsCost:number, multiplier:number, total:number}}
 * @throws {Error} при неизвестном типе проекта, сроке или опции.
 */
function calculatePrice({ projectType, urgency, options = [] } = {}) {
  const type = CATALOG.projectTypes[projectType];
  if (!type) throw new Error('Неизвестный тип проекта: ' + projectType);

  const term = CATALOG.urgency[urgency];
  if (!term) throw new Error('Неизвестная срочность: ' + urgency);

  let optionsCost = 0;
  for (const opt of options) {
    const o = CATALOG.options[opt];
    if (!o) throw new Error('Неизвестная опция: ' + opt);
    optionsCost += o.price;
  }

  const base = type.price;
  const total = Math.max(MIN_PRICE, Math.round((base + optionsCost) * term.multiplier));
  return { base, optionsCost, multiplier: term.multiplier, total };
}

/** Возвращает каталог (типы/сроки/опции) для построения UI без дублирования данных. */
function getCatalog() {
  return JSON.parse(JSON.stringify(CATALOG));
}

/** Форматирует число как цену: 45500 -> «45 500 ₽». */
function formatPrice(n) {
  return Math.round(n).toLocaleString('ru-RU') + ' ₽';
}

/**
 * Валидация формы заявки.
 * @param {{name?: string, contact?: string, comment?: string}} form
 * @returns {{valid: boolean, errors: {name?: string, contact?: string, comment?: string}}}
 */
function validateForm({ name = '', contact = '', comment = '' } = {}) {
  const errors = {};
  const trim = (s) => String(s).trim();

  const n = trim(name);
  if (n.length < 2) errors.name = 'Укажите имя (минимум 2 символа)';

  const c = trim(contact);
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c);
  // Телефон РФ: +7XXXXXXXXXX или 8XXXXXXXXXX, 10–11 цифр после очистки
  const digits = c.replace(/\D/g, '');
  const isPhone = /^([78]\d{10})$/.test(digits) && /(\+7|8)/.test(c.replace(/[^\d+]/g, ''));
  if (!isEmail && !isPhone) errors.contact = 'Укажите email или телефон (+7…)';

  if (comment.length > 1000) errors.comment = 'Комментарий не длиннее 1000 символов';

  return { valid: Object.keys(errors).length === 0, errors };
}

// Экспорт: CommonJS для Node.js-тестов, window для браузера.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CATALOG, calculatePrice, getCatalog, formatPrice, validateForm };
}
if (typeof window !== 'undefined') {
  window.Calculator = { CATALOG, calculatePrice, getCatalog, formatPrice, validateForm };
}
