'use strict';

class Order {
    constructor(data) {
        this.customerName = data.customerName;
        this.email = data.email;
        this.drink = data.drink;
        this.price = data.price;
        this.quantity = data.quantity;
        this.animal = data.animal;
        this.pickupTime = data.pickupTime;
        this.extras = data.extras;
        this.comment = data.comment;
        this.consent = data.consent;
        this.createdAt = new Date();
    }

    // Итоговая стоимость
    get total() {
        return this.price * this.quantity;
    }

    // Создание заказа из данных формы
    static fromForm(form) {
        const formData = new FormData(form);
        const drinkOption = form.elements.drink.selectedOptions[0];

        return new Order({
            customerName: formData.get('customerName').trim(),
            email: formData.get('email').trim(),
            drink: drinkOption.value,
            price: Number(drinkOption.dataset.price),
            quantity: Number(formData.get('quantity')),
            animal: formData.get('animal'),
            pickupTime: formData.get('pickupTime'),
            extras: formData.getAll('extras'),
            comment: formData.get('comment').trim(),
            consent: formData.get('consent') === 'yes',
        });
    }

    // Данные для отправки на сервер (JSON.stringify вызывает этот метод сам)
    toJSON() {
        return {
            customerName: this.customerName,
            email: this.email,
            drink: this.drink,
            quantity: this.quantity,
            animal: this.animal,
            pickupTime: this.pickupTime || null,
            extras: this.extras,
            comment: this.comment,
            consent: this.consent,
            total: this.total,
            createdAt: this.createdAt.toISOString(),
        };
    }

    // Вывод заказа в консоль
    print() {
        const extras = this.extras.length > 0 ? this.extras.join(', ') : 'нет';
        const time = this.pickupTime !== '' ? this.pickupTime : 'как можно скорее';
        const comment = this.comment !== '' ? this.comment : '—';
        const consent = this.consent ? 'да' : 'нет';

        const lines = [
            '=========== Новый заказ «Мурлатте» ===========',
            `Дата заказа:   ${this.createdAt.toLocaleString('ru-RU')}`,
            `Имя:           ${this.customerName}`,
            `Email:         ${this.email}`,
            `Напиток:       ${this.drink} × ${this.quantity}`,
            `Рисунок:       ${this.animal}`,
            `Время:         ${time}`,
            `Дополнительно: ${extras}`,
            `Комментарий:   ${comment}`,
            `Согласие ПД:   ${consent}`,
            `Итого:         ${this.total} ₽`,
            '==============================================',
        ];

        console.log(lines.join('\n'));
    }
}

// ---------- Правила проверки полей ----------
// Каждое правило получает форму и возвращает текст ошибки или '' (всё хорошо)

const PET_ANIMAL = 'Мой питомец (по фото)';
const NAME_PATTERN = /^[A-Za-zА-Яа-яЁё]+([ -][A-Za-zА-Яа-яЁё]+)*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const rules = {
    customerName(form) {
        const value = form.elements.customerName.value.trim();
        if (value === '') return 'Как к вам обращаться? Введите имя';
        if (value.length < 2) return 'Имя слишком короткое: минимум 2 буквы';
        if (value.length > 40) return 'Слишком длинное имя: не больше 40 символов';
        if (!NAME_PATTERN.test(value)) return 'Только буквы, пробел или дефис между словами';
        return '';
    },

    email(form) {
        const value = form.elements.email.value.trim();
        if (value === '') return 'Укажите почту — туда придёт чек';
        if (!value.includes('@')) return 'В адресе не хватает символа «@»';
        if (!EMAIL_PATTERN.test(value)) return 'Похоже на опечатку. Пример: name@example.com';
        return '';
    },

    drink(form) {
        return form.elements.drink.value === '' ? 'Выберите напиток из меню' : '';
    },

    quantity(form) {
        const raw = form.elements.quantity.value;
        const value = Number(raw);
        if (raw === '') return 'Сколько чашек готовить?';
        if (!Number.isInteger(value)) return 'Количество должно быть целым числом';
        if (value < 1) return 'Минимум одна чашка';
        if (value > 10) return 'Не больше 10 чашек за раз — котики не успеют';
        return '';
    },

    animal() {
        return ''; // всегда выбран один из вариантов
    },

    pickupTime(form) {
        const value = form.elements.pickupTime.value;
        if (value === '') return '';
        if (value < '10:00' || value > '21:00') return 'Мы работаем с 10:00 до 21:00';
        return '';
    },

    comment(form) {
        const value = form.elements.comment.value.trim();
        const isPet = form.elements.animal.value === PET_ANIMAL;
        if (isPet && value.length < 10) {
            return 'Опишите питомца хотя бы парой слов (от 10 символов): окрас, порода…';
        }
        if (value.length > 200) return 'Не больше 200 символов';
        return '';
    },

    consent(form) {
        return form.elements.consent.checked ? '' : 'Нужно согласие на обработку данных';
    },
};

// Подсказка, которая показывается, когда поле заполнено верно
const successHints = {
    customerName: (form) => `Приятно познакомиться, ${form.elements.customerName.value.trim()}!`,
    email: () => 'Отлично, адрес выглядит верно',
    drink: (form) => `Отличный выбор! ${form.elements.drink.selectedOptions[0].dataset.price} ₽ за чашку`,
    quantity: (form) => {
        const n = Number(form.elements.quantity.value);
        return n === 1 ? 'Одна чашка' : `${n} чашек — берёте на всю компанию?`;
    },
    pickupTime: (form) => form.elements.pickupTime.value === ''
        ? 'Приготовим как можно скорее'
        : `Будет готово к ${form.elements.pickupTime.value}`,
    comment: (form) => `${form.elements.comment.value.length}/200 символов`,
    consent: () => 'Спасибо!',
};

// ---------- Валидатор формы ----------

class FormValidator {
    constructor(form, fieldRules, okHints) {
        this.form = form;
        this.rules = fieldRules;
        this.okHints = okHints;
        this.touched = new Set(); // поля, с которыми пользователь уже работал

        for (const name of Object.keys(this.rules)) {
            const hint = this.getHint(name);
            const control = this.getControl(name);
            if (hint && control) {
                control.setAttribute('aria-describedby', hint.id);
            }
        }
    }

    getControl(name) {
        const element = this.form.elements[name];
        // Для группы радиокнопок form.elements возвращает RadioNodeList
        return element instanceof RadioNodeList ? null : element;
    }

    getHint(name) {
        return document.getElementById(`${name}-hint`);
    }

    // Проверка одного поля с выводом подсказки
    validateField(name, { force = false } = {}) {
        const error = this.rules[name](this.form);
        const hint = this.getHint(name);
        const control = this.getControl(name);
        const show = force || this.touched.has(name);

        if (control) {
            control.classList.toggle('field__control_invalid', show && error !== '');
            control.classList.toggle('field__control_valid', show && error === '');
            control.setAttribute('aria-invalid', String(show && error !== ''));
        }

        if (hint) {
            hint.classList.toggle('field__hint_error', show && error !== '');
            hint.classList.toggle('field__hint_ok', show && error === '');

            if (show && error !== '') {
                hint.textContent = error;
            } else if (show && this.okHints[name]) {
                hint.textContent = this.okHints[name](this.form);
            } else {
                hint.textContent = hint.dataset.default;
            }
        }

        return error === '';
    }

    // Проверка всех полей; возвращает первое неверное поле или null
    validateAll() {
        let firstInvalid = null;
        for (const name of Object.keys(this.rules)) {
            this.touched.add(name);
            const ok = this.validateField(name, { force: true });
            if (!ok && firstInvalid === null) {
                firstInvalid = name;
            }
        }
        return firstInvalid;
    }

    // Подписка на события ввода
    listen() {
        // input — срабатывает на каждое нажатие клавиши
        this.form.addEventListener('input', (event) => {
            const name = event.target.name;
            const type = event.target.type;
            // radio и checkbox обрабатываются в change
            if (!(name in this.rules) || type === 'radio' || type === 'checkbox') return;

            // Счётчик символов комментария показываем сразу
            if (name === 'comment' || event.target.value.trim() !== '') {
                this.touched.add(name);
            }
            this.validateField(name);
        });

        // change — выбор в select, radio, checkbox, time
        this.form.addEventListener('change', (event) => {
            const name = event.target.name;
            if (!(name in this.rules)) return;
            this.touched.add(name);
            this.validateField(name);

            // От выбора «мой питомец» зависит обязательность комментария
            if (name === 'animal' && this.touched.has('comment')) {
                this.validateField('comment');
            } else if (name === 'animal') {
                this.validateField('comment', { force: event.target.value === PET_ANIMAL });
            }
        });

        // focusout (всплывающий аналог blur) — пользователь ушёл с поля
        this.form.addEventListener('focusout', (event) => {
            const name = event.target.name;
            if (!(name in this.rules) || event.target.type === 'radio') return;
            this.touched.add(name);
            this.validateField(name);
        });
    }

    reset() {
        this.touched.clear();
        // После сброса значения меняются асинхронно — ждём следующего тика
        setTimeout(() => {
            for (const name of Object.keys(this.rules)) {
                this.validateField(name);
            }
        });
    }
}

// ---------- Инициализация ----------

const form = document.getElementById('order-form');
const statusElement = document.getElementById('form-status');
const totalElement = document.getElementById('order-total');
const submitButton = document.getElementById('submit-btn');

const validator = new FormValidator(form, rules, successHints);
validator.listen();

function setStatus(text, type = 'ok') {
    statusElement.textContent = text;
    statusElement.classList.toggle('form__status_error', type === 'error');
    statusElement.classList.toggle('form__status_pending', type === 'pending');
}

// Живой подсчёт суммы заказа
function updateTotal() {
    const option = form.elements.drink.selectedOptions[0];
    const price = Number(option.dataset.price);
    const quantity = Number(form.elements.quantity.value);
    const total = Number.isInteger(quantity) && quantity > 0 ? price * quantity : 0;
    totalElement.textContent = `Итого: ${total} ₽`;
}

form.addEventListener('input', updateTotal);
form.addEventListener('change', updateTotal);

// Отправка заказа на сервер POST-запросом
async function sendOrder(order) {
    return requestJson('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
    });
}

form.addEventListener('submit', async (event) => {
    // Отменяем стандартную отправку с перезагрузкой страницы
    event.preventDefault();

    const firstInvalid = validator.validateAll();
    if (firstInvalid !== null) {
        setStatus('Проверьте поля, подсвеченные красным', 'error');
        const element = form.elements[firstInvalid];
        (element instanceof RadioNodeList ? element[0] : element).focus();
        return;
    }

    const order = Order.fromForm(form);
    order.print();

    submitButton.disabled = true;
    submitButton.textContent = 'Отправляем…';
    setStatus('Отправляем заказ бариста…', 'pending');

    try {
        const answer = await sendOrder(order);
        console.log('Ответ сервера:', answer);

        form.reset();
        const number = answer.orderId ? ` Номер заказа: №${answer.orderId}.` : '';
        setStatus(`Спасибо, ${order.customerName}! ${answer.message ?? 'Заказ принят.'}${number}`);
    } catch (error) {
        console.error('Ошибка отправки заказа:', error);
        setStatus(`Заказ не отправлен. ${error.message}`, 'error');
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Отправить заказ';
    }
});

form.addEventListener('reset', () => {
    validator.reset();
    setTimeout(updateTotal);
    setStatus('');
});

updateTotal();
