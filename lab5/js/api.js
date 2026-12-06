'use strict';

// Адрес mock-json-server (запускается командой `npm run server` в папке lab5)
const API_URL = 'http://localhost:8000';

// Ошибка с понятным пользователю текстом
class ApiError extends Error {
    constructor(message, status = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

/**
 * Запрос к серверу через fetch с таймаутом.
 * Возвращает Promise с распарсенным JSON или выбрасывает ApiError.
 */
async function requestJson(path, options = {}, timeoutMs = 8000) {
    const controller = new AbortController();
    const timerId = setTimeout(() => controller.abort(), timeoutMs);

    let response;
    try {
        response = await fetch(API_URL + path, {
            ...options,
            signal: controller.signal,
        });
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new ApiError('Сервер не ответил вовремя. Попробуйте ещё раз.');
        }
        // TypeError: сервер выключен, нет сети или запрос заблокирован
        throw new ApiError('Не удалось связаться с сервером. Он запущен?');
    } finally {
        clearTimeout(timerId);
    }

    if (!response.ok) {
        throw new ApiError(`Сервер вернул ошибку ${response.status}.`, response.status);
    }

    try {
        return await response.json();
    } catch {
        throw new ApiError('Сервер прислал данные в неверном формате.');
    }
}
