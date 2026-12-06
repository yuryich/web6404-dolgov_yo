'use strict';

// Как часто обновлять меню: раз в 5 минут
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

const TAGS = {
    hit: { text: 'хит', className: 'tag_hit' },
    new: { text: 'новинка', className: 'tag_new' },
    veg: { text: 'растит. молоко', className: 'tag_veg' },
};

// Получение данных меню с сервера
class MenuService {
    async getDrinks() {
        const data = await requestJson('/api/menu');

        if (!data || !Array.isArray(data.drinks)) {
            throw new ApiError('В ответе сервера нет списка напитков.');
        }
        return data;
    }
}

// Отрисовка таблицы напитков
class MenuTable {
    constructor(tbody) {
        this.tbody = tbody;
        this.columns = tbody.closest('table').querySelectorAll('thead th').length;
        this.hasData = false;
    }

    // Строка на всю ширину таблицы (загрузка / ошибка)
    showMessage(text, modifier) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.className = `table__cell table__cell_center table__cell_message table__cell_${modifier}`;
        cell.colSpan = this.columns;
        cell.textContent = text;
        row.append(cell);
        this.tbody.replaceChildren(row);
    }

    showLoading() {
        if (!this.hasData) {
            this.showMessage('Загружаем меню… мурр…', 'loading');
        }
    }

    render(drinks) {
        if (drinks.length === 0) {
            this.showMessage('Меню пока пустое — бариста гладит котиков.', 'loading');
            this.hasData = false;
            return;
        }
        this.tbody.replaceChildren(...drinks.map((drink) => this.createRow(drink)));
        this.hasData = true;
    }

    createRow(drink) {
        const row = document.createElement('tr');
        row.className = 'table__row';
        if (!drink.available) {
            row.classList.add('table__row_disabled');
        }

        // Название, метка и описание
        const nameCell = document.createElement('td');
        nameCell.className = 'table__cell table__cell_left';
        nameCell.append(document.createTextNode(drink.name));

        const tag = TAGS[drink.tag];
        if (tag) {
            const tagElement = document.createElement('span');
            tagElement.className = `tag ${tag.className}`;
            tagElement.textContent = tag.text;
            nameCell.append(' ', tagElement);
        }
        if (!drink.available) {
            const soldOut = document.createElement('span');
            soldOut.className = 'tag tag_soldout';
            soldOut.textContent = 'закончился';
            nameCell.append(' ', soldOut);
        }

        const desc = document.createElement('span');
        desc.className = 'table__desc';
        desc.textContent = drink.description;
        nameCell.append(desc);

        const volumeCell = document.createElement('td');
        volumeCell.className = 'table__cell table__cell_center';
        volumeCell.textContent = drink.volume;

        const priceCell = document.createElement('td');
        priceCell.className = 'table__cell table__cell_right table__cell_price';
        priceCell.textContent = `${drink.price} ₽`;

        row.append(nameCell, volumeCell, priceCell);
        return row;
    }
}

// Периодический запуск задачи + обратный отсчёт до следующего запуска
class AutoRefresher {
    constructor(task, intervalMs, onTick) {
        this.task = task;
        this.intervalMs = intervalMs;
        this.onTick = onTick;
        this.nextRunAt = 0;
        this.intervalId = null;
        this.tickId = null;
    }

    start() {
        this.stop();
        this.run();
        this.intervalId = setInterval(() => this.run(), this.intervalMs);
        this.tickId = setInterval(() => this.onTick(this.msLeft()), 1000);
    }

    stop() {
        clearInterval(this.intervalId);
        clearInterval(this.tickId);
    }

    run() {
        this.nextRunAt = Date.now() + this.intervalMs;
        this.onTick(this.msLeft());
        return this.task();
    }

    msLeft() {
        return Math.max(0, this.nextRunAt - Date.now());
    }
}

// ---------- Связываем всё вместе ----------

const tbody = document.getElementById('drinks-body');
const statusElement = document.getElementById('menu-status');
const countdownElement = document.getElementById('menu-countdown');
const refreshButton = document.getElementById('menu-refresh');

const service = new MenuService();
const table = new MenuTable(tbody);

function setStatus(text, isError = false) {
    statusElement.textContent = text;
    statusElement.classList.toggle('live__status_error', isError);
}

function formatTime(date) {
    return date.toLocaleTimeString('ru-RU');
}

async function loadMenu() {
    refreshButton.disabled = true;
    table.showLoading();
    setStatus('Обновляем меню…');

    try {
        const data = await service.getDrinks();
        table.render(data.drinks);
        setStatus(`Меню обновлено в ${formatTime(new Date())}`);
    } catch (error) {
        console.error('Ошибка загрузки меню:', error);
        if (table.hasData) {
            // Старые данные оставляем, просто предупреждаем
            setStatus(`${error.message} Показано меню с прошлого обновления.`, true);
        } else {
            table.showMessage(`Не удалось загрузить меню. ${error.message}`, 'error');
            setStatus(error.message, true);
        }
    } finally {
        refreshButton.disabled = false;
    }
}

const refresher = new AutoRefresher(loadMenu, REFRESH_INTERVAL_MS, (msLeft) => {
    const totalSeconds = Math.ceil(msLeft / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    countdownElement.textContent = `Следующее обновление через ${minutes}:${seconds}`;
});

refreshButton.addEventListener('click', () => refresher.start());

// Пока вкладка скрыта — не опрашиваем сервер; при возврате сразу обновляем
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        refresher.stop();
        countdownElement.textContent = 'Обновление на паузе, пока вкладка неактивна';
    } else {
        refresher.start();
    }
});

refresher.start();
