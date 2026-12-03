/**
 * app.js — UI-логика калькулятора стоимости.
 *
 * Всё, что связано с ценами и валидацией, берётся из calculator.js
 * (window.Calculator). Здесь только рендер контролов из каталога,
 * мгновенный пересчёт и модальное окно заявки.
 */
(function () {
  'use strict';

  /* ---------------------------------------------------------------------
     Тема: авто по системе + ручной выбор, который сохраняется
     --------------------------------------------------------------------- */

  (function initTheme() {
    const root = document.documentElement;
    const toggle = document.getElementById('themeToggle');
    const meta = document.querySelector('meta[name="theme-color"]');
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const STORAGE_KEY = 'devstudio-theme';

    const readStored = () => {
      try {
        const value = localStorage.getItem(STORAGE_KEY);
        return value === 'light' || value === 'dark' ? value : null;
      } catch (error) {
        return null;
      }
    };

    const paint = (theme) => {
      const isDark = theme === 'dark';
      root.setAttribute('data-theme', theme);

      if (meta) meta.setAttribute('content', isDark ? '#131210' : '#f2ede3');

      if (toggle) {
        const label = isDark ? 'Включить светлую тему' : 'Включить тёмную тему';
        toggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
        toggle.setAttribute('aria-label', label);
        toggle.setAttribute('title', label);
      }
    };

    let stored = readStored();
    paint(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

    if (toggle) {
      toggle.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        stored = next;
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch (error) {
          /* приватный режим — тема просто не сохранится */
        }
        paint(next);
      });
    }

    const followSystem = (event) => {
      if (!stored) paint(event.matches ? 'dark' : 'light');
    };

    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', followSystem);
    } else if (typeof media.addListener === 'function') {
      media.addListener(followSystem);
    }
  })();

  const Calc = window.Calculator;
  if (!Calc) {
    console.error('calculator.js не подключён — калькулятор не запустится.');
    return;
  }

  /* ---------------------------------------------------------------------
     Данные для UI
     --------------------------------------------------------------------- */

  const catalog = Calc.getCatalog();

  // Короткие описания — только для интерфейса, расчёт их не использует.
  const TYPE_NOTES = {
    landing: 'Одна страница под запуск продукта или услуги',
    multi: 'Услуги, кейсы, о компании, контакты',
    shop: 'Каталог, корзина и онлайн-оплата',
    telegram: 'Бот для заявок, оплат и уведомлений',
    chatbot: 'Сценарии для VK и сайта, интеграция с CRM',
  };

  const TYPE_KEYS = Object.keys(catalog.projectTypes);
  const OPTION_KEYS = Object.keys(catalog.options);

  const state = {
    projectType: TYPE_KEYS[0] || 'landing',
    urgency: 'normal',
    options: new Set(),
  };

  /* ---------------------------------------------------------------------
     Утилиты
     --------------------------------------------------------------------- */

  const $ = (id) => document.getElementById(id);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function formatMultiplier(value) {
    return '×' + String(value).replace('.', ',');
  }

  function currentConfig() {
    return {
      projectType: state.projectType,
      urgency: state.urgency,
      options: Array.from(state.options),
    };
  }

  /* ---------------------------------------------------------------------
     Рендер контролов из каталога
     --------------------------------------------------------------------- */

  function renderProjectTypes() {
    const root = $('projectTypes');

    TYPE_KEYS.forEach((key) => {
      const item = catalog.projectTypes[key];

      const label = el('label', 'choice choice--type');
      const input = el('input', 'choice__input');
      input.type = 'radio';
      input.name = 'projectType';
      input.value = key;
      input.checked = key === state.projectType;
      input.addEventListener('change', () => {
        if (!input.checked) return;
        state.projectType = key;
        update();
      });

      const dot = el('span', 'choice__dot');
      dot.setAttribute('aria-hidden', 'true');

      const main = el('span', 'choice__main');
      main.append(
        el('span', 'choice__title', item.label),
        el('span', 'choice__note', TYPE_NOTES[key] || '')
      );

      const price = el('span', 'choice__price', Calc.formatPrice(item.price));

      label.append(input, dot, main, price);
      root.append(label);
    });
  }

  function renderUrgency() {
    const root = $('urgencyOptions');

    Object.entries(catalog.urgency).forEach(([key, item]) => {
      const label = el('label', 'choice choice--urgency');
      const input = el('input', 'choice__input');
      input.type = 'radio';
      input.name = 'urgency';
      input.value = key;
      input.checked = key === state.urgency;
      input.addEventListener('change', () => {
        if (!input.checked) return;
        state.urgency = key;
        update();
      });

      const dot = el('span', 'choice__dot');
      dot.setAttribute('aria-hidden', 'true');

      const main = el('span', 'choice__main');
      main.append(
        el('span', 'choice__title', item.label),
        el('span', 'choice__note', item.multiplier === 1 ? 'Без наценки' : 'Наценка за срочность')
      );

      const badge = el('span', 'choice__badge', formatMultiplier(item.multiplier));
      badge.setAttribute('aria-hidden', 'true');

      label.append(input, dot, main, badge);
      root.append(label);
    });
  }

  function renderOptions() {
    const root = $('optionList');

    OPTION_KEYS.forEach((key) => {
      const item = catalog.options[key];

      const label = el('label', 'choice choice--option');
      const input = el('input', 'choice__input');
      input.type = 'checkbox';
      input.name = 'options';
      input.value = key;
      input.checked = state.options.has(key);
      input.addEventListener('change', () => {
        if (input.checked) state.options.add(key);
        else state.options.delete(key);
        update();
      });

      const box = el('span', 'choice__box');
      box.setAttribute('aria-hidden', 'true');

      const main = el('span', 'choice__main');
      main.append(el('span', 'choice__title', item.label));

      const price = el('span', 'choice__price', '+ ' + Calc.formatPrice(item.price));

      label.append(input, box, main, price);
      root.append(label);
    });
  }

  /* ---------------------------------------------------------------------
     Пересчёт и вывод
     --------------------------------------------------------------------- */

  let lastConfig = null;
  let lastResult = null;

  function renderChips(config) {
    const root = $('chips');
    const parts = [
      catalog.projectTypes[config.projectType].label,
      catalog.urgency[config.urgency].label,
    ];
    config.options.forEach((key) => parts.push(catalog.options[key].label));

    root.replaceChildren(
      ...parts.map((text) => el('span', 'chip', text))
    );
  }

  function update() {
    const config = currentConfig();

    let result;
    try {
      result = Calc.calculatePrice(config);
    } catch (error) {
      console.error(error);
      return;
    }

    lastConfig = config;
    lastResult = result;

    $('totalPrice').textContent = Calc.formatPrice(result.total);
    $('basePrice').textContent = Calc.formatPrice(result.base);
    $('optionsPrice').textContent = result.optionsCost
      ? '+ ' + Calc.formatPrice(result.optionsCost)
      : 'не выбраны';
    $('urgencyPrice').textContent = formatMultiplier(result.multiplier);

    renderChips(config);
  }

  /* ---------------------------------------------------------------------
     Модальное окно
     --------------------------------------------------------------------- */

  const modal = $('requestModal');
  const formView = $('formView');
  const successView = $('successView');
  const requestForm = $('requestForm');
  const submitBtn = $('submitBtn');

  const fields = {
    name: { input: $('fieldName'), error: $('nameError') },
    contact: { input: $('fieldContact'), error: $('contactError') },
    comment: { input: $('fieldComment'), error: $('commentError') },
  };

  const touched = { name: false, contact: false, comment: false };
  let submitAttempted = false;
  let lastFocused = null;
  let hideTimer = null;
  let isOpen = false;

  function readForm() {
    return {
      name: fields.name.input.value,
      contact: fields.contact.input.value,
      comment: fields.comment.input.value,
    };
  }

  function runValidation(showAll) {
    const result = Calc.validateForm(readForm());

    Object.keys(fields).forEach((key) => {
      const error = result.errors[key];
      const shouldShow = Boolean(error) && (showAll || touched[key]);
      const field = fields[key];

      field.input.setAttribute('aria-invalid', shouldShow ? 'true' : 'false');
      field.error.textContent = shouldShow ? error : '';
      field.error.hidden = !shouldShow;
    });

    submitBtn.disabled = !result.valid;
    return result;
  }

  function resetValidation() {
    submitAttempted = false;
    Object.keys(touched).forEach((key) => {
      touched[key] = false;
    });
    Object.keys(fields).forEach((key) => {
      const field = fields[key];
      field.input.setAttribute('aria-invalid', 'false');
      field.error.textContent = '';
      field.error.hidden = true;
    });
    submitBtn.disabled = true;
  }

  function updateModalSummary() {
    if (!lastConfig || !lastResult) update();

    $('modalType').textContent = catalog.projectTypes[lastConfig.projectType].label;
    $('modalUrgency').textContent = catalog.urgency[lastConfig.urgency].label;
    $('modalOptions').textContent = lastConfig.options.length
      ? lastConfig.options.map((key) => catalog.options[key].label).join(', ')
      : 'без доп. опций';
    $('modalTotal').textContent = Calc.formatPrice(lastResult.total);
  }

  function trapFocus(event) {
    const focusable = Array.from(
      modal.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((node) => node.getClientRects().length > 0);

    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function onDocumentKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
      return;
    }
    if (event.key === 'Tab') trapFocus(event);
  }

  function openModal() {
    lastFocused = document.activeElement;
    updateModalSummary();

    requestForm.reset();
    formView.hidden = false;
    successView.hidden = true;
    resetValidation();

    clearTimeout(hideTimer);
    modal.hidden = false;
    isOpen = true;
    document.body.classList.add('no-scroll');

    requestAnimationFrame(() => modal.classList.add('is-open'));

    fields.name.input.focus({ preventScroll: true });
    document.addEventListener('keydown', onDocumentKeydown);
  }

  function closeModal() {
    if (!isOpen) return;
    isOpen = false;

    modal.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    document.removeEventListener('keydown', onDocumentKeydown);

    hideTimer = setTimeout(() => {
      modal.hidden = true;
    }, 200);

    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus({ preventScroll: true });
    }
  }

  function showSuccess() {
    const name = readForm().name.trim();

    $('successName').textContent = name || 'друг';
    $('successDetails').textContent =
      catalog.projectTypes[lastConfig.projectType].label +
      ' · ' +
      catalog.urgency[lastConfig.urgency].label +
      ' · ' +
      Calc.formatPrice(lastResult.total);

    formView.hidden = true;
    successView.hidden = false;
    $('successClose').focus();
  }

  /* ---------------------------------------------------------------------
     Обработчики формы и модалки
     --------------------------------------------------------------------- */

  Object.keys(fields).forEach((key) => {
    const field = fields[key];

    field.input.addEventListener('blur', () => {
      touched[key] = true;
      runValidation(submitAttempted);
    });

    field.input.addEventListener('input', () => {
      runValidation(submitAttempted);
    });
  });

  requestForm.addEventListener('submit', (event) => {
    event.preventDefault();
    submitAttempted = true;
    Object.keys(touched).forEach((key) => {
      touched[key] = true;
    });

    const result = runValidation(true);
    if (!result.valid) {
      const firstInvalid = Object.keys(fields).find((key) => result.errors[key]);
      if (firstInvalid) fields[firstInvalid].input.focus();
      return;
    }

    /*
     * TODO: подключение реального бэкенда.
     * Пример отправки заявки:
     *
     *   const payload = {
     *     ...readForm(),
     *     config: lastConfig,
     *     total: lastResult.total,
     *   };
     *   await fetch('/api/requests', {
     *     method: 'POST',
     *     headers: { 'Content-Type': 'application/json' },
     *     body: JSON.stringify(payload),
     *   });
     *
     * Сейчас используется локальная заглушка: данные никуда не уходят,
     * показывается экран успеха.
     */

    showSuccess();
  });

  modal.addEventListener('click', (event) => {
    if (event.target.closest('[data-close]')) closeModal();
  });

  document.querySelectorAll('[data-open-modal]').forEach((button) => {
    button.addEventListener('click', openModal);
  });

  // Enter в полях калькулятора открывает заявку, а не перезагружает страницу.
  $('calcForm').addEventListener('submit', (event) => {
    event.preventDefault();
    openModal();
  });

  /* ---------------------------------------------------------------------
     Старт
     --------------------------------------------------------------------- */

  renderProjectTypes();
  renderUrgency();
  renderOptions();
  update();

  $('year').textContent = String(new Date().getFullYear());
})();
