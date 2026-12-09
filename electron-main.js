const { app, BrowserWindow, Tray, Menu, shell, session, desktopCapturer, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const SERVER_URL = 'https://amvera.tech';
let mainWindow = null;
let tray = null;
let isQuitting = false;

// Запрещаем запуск второй копии приложения — разворачиваем уже открытое окно
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
    app.quit();
} else {
    app.on('second-instance', () => {
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show();
            mainWindow.focus();
        }
    });
}

function getAppIconPath() {
    const candidates = ['logo.png', 'logo.jpg', 'logo.jpeg', 'icon-512.png'];
    for (const name of candidates) {
        const full = path.join(__dirname, name);
        if (fs.existsSync(full)) return full;
    }
    return undefined;
}

function createWindow() {
    const iconPath = getAppIconPath();

    mainWindow = new BrowserWindow({
        width: 1280,
        height: 820,
        minWidth: 900,
        minHeight: 620,
        title: 'МСБ-55115',
        backgroundColor: '#0f172a',
        icon: iconPath,
        autoHideMenuBar: true,
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            backgroundThrottling: false
        }
    });

    mainWindow.setMenuBarVisibility(false);

    // Автоматически разрешаем микрофон, камеру, уведомления и WebRTC-стримы
    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
        const allowed = ['media', 'audioCapture', 'videoCapture', 'notifications', 'fullscreen', 'clipboard-read', 'clipboard-sanitized-write'];
        callback(allowed.includes(permission));
    });

    // Поддержка демонстрации экрана ПК в WebRTC-комнатах БПЛА
    session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
        desktopCapturer.getSources({ types: ['screen', 'window'] }).then((sources) => {
            if (sources && sources.length > 0) {
                callback({ video: sources[0], audio: 'loopback' });
            } else {
                callback({});
            }
        }).catch(() => callback({}));
    });

    // Внешние ссылки открываем в обычном браузере Windows
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith(SERVER_URL)) {
            return { action: 'allow' };
        }
        shell.openExternal(url);
        return { action: 'deny' };
    });

    mainWindow.loadURL(SERVER_URL);

    // При нажатии на крестик сворачиваем в трей возле часов, чтобы не пропускать звонки
    mainWindow.on('close', (event) => {
        if (!isQuitting) {
            event.preventDefault();
            mainWindow.hide();
        }
    });
}

function createTray() {
    const iconPath = getAppIconPath();
    let trayIcon = iconPath ? nativeImage.createFromPath(iconPath) : nativeImage.createEmpty();
    if (!trayIcon.isEmpty()) {
        trayIcon = trayIcon.resize({ width: 24, height: 24 });
    }
    tray = new Tray(trayIcon);
    tray.setToolTip('МСБ-55115 — Система связи и управления');

    const contextMenu = Menu.buildFromTemplate([
        {
            label: 'Открыть МСБ-55115',
            click: () => {
                if (mainWindow) {
                    mainWindow.show();
                    mainWindow.focus();
                }
            }
        },
        {
            label: 'Перезагрузить интерфейс',
            click: () => {
                if (mainWindow) mainWindow.webContents.reloadIgnoringCache();
            }
        },
        { type: 'separator' },
        {
            label: 'Полностью выйти',
            click: () => {
                isQuitting = true;
                app.quit();
            }
        }
    ]);

    tray.setContextMenu(contextMenu);
    tray.on('click', () => {
        if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
        }
    });
}

app.whenReady().then(() => {
    createWindow();
    createTray();
});

app.on('before-quit', () => {
    isQuitting = true;
});
