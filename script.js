// Генератор случайных паролей с push-уведомлениями

class PasswordGenerator {
    constructor() {
        this.history = this.loadHistory();
        this.init();
        this.initNotifications();
    }
    
    init() {
        // DOM элементы
        this.passwordInput = document.getElementById('password');
        this.generateBtn = document.getElementById('generateBtn');
        this.generateNotifyBtn = document.getElementById('generateNotifyBtn');
        this.copyBtn = document.getElementById('copyBtn');
        this.lengthSlider = document.getElementById('length');
        this.lengthValue = document.getElementById('lengthValue');
        this.uppercaseCheck = document.getElementById('uppercase');
        this.lowercaseCheck = document.getElementById('lowercase');
        this.numbersCheck = document.getElementById('numbers');
        this.symbolsCheck = document.getElementById('symbols');
        this.historyList = document.getElementById('historyList');
        this.clearHistoryBtn = document.getElementById('clearHistoryBtn');
        this.requestPermissionBtn = document.getElementById('requestPermissionBtn');
        this.notificationStatus = document.getElementById('notificationStatus');
        
        // Наборы символов
        this.charsets = {
            uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            lowercase: 'abcdefghijklmnopqrstuvwxyz',
            numbers: '0123456789',
            symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
        };
        
        // Обработчики событий
        this.generateBtn.addEventListener('click', () => this.generatePassword(false));
        this.generateNotifyBtn.addEventListener('click', () => this.generatePassword(true));
        this.copyBtn.addEventListener('click', () => this.copyToClipboard());
        this.lengthSlider.addEventListener('input', () => this.updateLengthValue());
        this.clearHistoryBtn.addEventListener('click', () => this.clearHistory());
        this.requestPermissionBtn.addEventListener('click', () => this.requestNotificationPermission());
        
        // Обновление отображения
        this.updateLengthValue();
        this.displayHistory();
    }
    
    updateLengthValue() {
        this.lengthValue.textContent = this.lengthSlider.value;
    }
    
    getSelectedCharset() {
        let charset = '';
        if (this.uppercaseCheck.checked) charset += this.charsets.uppercase;
        if (this.lowercaseCheck.checked) charset += this.charsets.lowercase;
        if (this.numbersCheck.checked) charset += this.charsets.numbers;
        if (this.symbolsCheck.checked) charset += this.charsets.symbols;
        return charset;
    }
    
    generatePassword(notify = false) {
        const charset = this.getSelectedCharset();
        
        // Проверка наличия выбранных символов
        if (charset.length === 0) {
            this.showNotification('Ошибка', 'Выберите хотя бы один тип символов!', 'error');
            return;
        }
        
        const length = parseInt(this.lengthSlider.value);
        let password = '';
        
        // Генерация случайного пароля
        for (let i = 0; i < length; i++) {
            const randomIndex = Math.floor(Math.random() * charset.length);
            password += charset[randomIndex];
        }
        
        // Отображение пароля
        this.passwordInput.value = password;
        
        // Добавление в историю
        this.addToHistory(password);
        
        // Отправка push-уведомления если нужно
        if (notify) {
            this.sendPushNotification(password);
        }
        
        // Анимация
        this.passwordInput.style.animation = 'none';
        setTimeout(() => {
            this.passwordInput.style.animation = 'fadeIn 0.3s ease';
        }, 10);
        
        return password;
    }
    
    addToHistory(password) {
        const historyItem = {
            password: password,
            timestamp: new Date().toLocaleString('ru-RU')
        };
        
        this.history.unshift(historyItem);
        
        // Ограничиваем историю 20 записями
        if (this.history.length > 20) {
            this.history = this.history.slice(0, 20);
        }
        
        this.saveHistory();
        this.displayHistory();
    }
    
    displayHistory() {
        if (this.history.length === 0) {
            this.historyList.innerHTML = '<li class="empty-history">Нет сгенерированных паролей</li>';
            return;
        }
        
        this.historyList.innerHTML = this.history.map(item => `
            <li>
                <span class="history-item-content">${this.escapeHtml(item.password)}</span>
                <span class="history-item-date">${item.timestamp}</span>
            </li>
        `).join('');
    }
    
    clearHistory() {
        if (confirm('Очистить всю историю паролей?')) {
            this.history = [];
            this.saveHistory();
            this.displayHistory();
            this.showNotification('История очищена', 'Все пароли удалены из истории', 'info');
        }
    }
    
    saveHistory() {
        localStorage.setItem('passwordHistory', JSON.stringify(this.history));
    }
    
    loadHistory() {
        const saved = localStorage.getItem('passwordHistory');
        return saved ? JSON.parse(saved) : [];
    }
    
    async copyToClipboard() {
        const password = this.passwordInput.value;
        
        if (!password) {
            this.showNotification('Ошибка', 'Нет пароля для копирования!', 'error');
            return;
        }
        
        try {
            await navigator.clipboard.writeText(password);
            this.showNotification('Успех!', 'Пароль скопирован в буфер обмена', 'success');
            
            // Визуальный эффект на кнопке копирования
            this.copyBtn.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.copyBtn.style.transform = '';
            }, 200);
        } catch (err) {
            this.showNotification('Ошибка', 'Не удалось скопировать пароль', 'error');
        }
    }
    
    // Уведомления
    initNotifications() {
        if ('Notification' in window) {
            this.updateNotificationStatus();
        } else {
            this.notificationStatus.textContent = '❌ Ваш браузер не поддерживает уведомления';
            this.requestPermissionBtn.disabled = true;
        }
    }
    
    async requestNotificationPermission() {
        if (!('Notification' in window)) {
            alert('Ваш браузер не поддерживает уведомления');
            return;
        }
        
        const permission = await Notification.requestPermission();
        this.updateNotificationStatus();
        
        if (permission === 'granted') {
            this.showNotification('Уведомления включены', 'Теперь вы будете получать уведомления о сгенерированных паролях', 'success');
        }
    }
    
    updateNotificationStatus() {
        if (Notification.permission === 'granted') {
            this.notificationStatus.innerHTML = '✅ Уведомления разрешены';
            this.requestPermissionBtn.style.display = 'none';
        } else if (Notification.permission === 'denied') {
            this.notificationStatus.innerHTML = '❌ Уведомления заблокированы. Разрешите их в настройках браузера';
            this.requestPermissionBtn.textContent = '🔔 Включить уведомления (разрешить в браузере)';
        } else {
            this.notificationStatus.innerHTML = '⏳ Уведомления не разрешены. Нажмите кнопку ниже для включения';
            this.requestPermissionBtn.style.display = 'block';
        }
    }
    
    sendPushNotification(password) {
        if (Notification.permission !== 'granted') {
            this.showInAppMessage('⚠️ Сначала разрешите уведомления!', 'warning');
            return;
        }
        
        // Отправка push-уведомления
        const notification = new Notification('🔐 Новый пароль сгенерирован!', {
            body: `Ваш новый пароль: ${password}\nНажмите для копирования`,
            icon: 'https://cdn-icons-png.flaticon.com/512/1295/1295200.png',
            badge: 'https://cdn-icons-png.flaticon.com/512/1295/1295200.png',
            vibrate: [200, 100, 200],
            tag: 'password-generator',
            requireInteraction: true,
            silent: false
        });
        
        notification.onclick = () => {
            window.focus();
            this.copyToClipboard();
            notification.close();
        };
        
        setTimeout(() => notification.close(), 10000);
        
        // Звуковое оповещение
        this.playNotificationSound();
    }
    
    playNotificationSound() {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 880;
            gainNode.gain.value = 0.3;
            
            oscillator.start();
            gainNode.gain.exponentialRampToValueAtTime(0.00001, audioContext.currentTime + 0.5);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch(e) {
            // Если звук не поддерживается, просто игнорируем
        }
    }
    
    showInAppMessage(message, type = 'info') {
        // Создаем временное всплывающее сообщение
        const messageDiv = document.createElement('div');
        messageDiv.textContent = message;
        messageDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'error' ? '#e74c3c' : type === 'success' ? '#27ae60' : '#f39c12'};
            color: white;
            padding: 12px 20px;
            border-radius: 10px;
            z-index: 1000;
            animation: slideIn 0.3s ease;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        `;
        
        document.body.appendChild(messageDiv);
        
        setTimeout(() => {
            messageDiv.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => messageDiv.remove(), 300);
        }, 3000);
    }
    
    showNotification(title, body, type = 'info') {
        if (Notification.permission === 'granted') {
            new Notification(title, { body, icon: 'https://cdn-icons-png.flaticon.com/512/1295/1295200.png' });
        } else {
            this.showInAppMessage(`${title}: ${body}`, type);
        }
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Добавляем CSS анимации в head
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
    new PasswordGenerator();
});