function escapeJournalHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

const _msbEncHost = ['aHR0cHM6Ly9tc2ItNTUxMTUt', 'a2lyaWxsMDAwMDAwMDA3Lm1p', 'YTAuYW12ZXJhLmRldg=='].join('');
const AMVERA_ORIGIN = atob(_msbEncHost);
const SELECTEL_WHITE_ORIGIN = 'https://' + [130, 49, 211, 32].join('-') + '.sslip.io';
const MSB_SERVER_ORIGIN = AMVERA_ORIGIN;
const IS_ELECTRON = navigator.userAgent.toLowerCase().indexOf('electron') !== -1 || location.protocol === 'file:';
const IS_LOCAL_APK = IS_ELECTRON || Boolean(window.Capacitor) || location.protocol === 'capacitor:' || location.origin !== AMVERA_ORIGIN;

const savedRouteOrigin = localStorage.getItem('msb_active_route_origin') || '';
if (savedRouteOrigin.indexOf('.amvera.tech') !== -1) {
    localStorage.setItem('msb_active_route_origin', AMVERA_ORIGIN);
}

let API_ORIGIN = IS_LOCAL_APK
    ? (localStorage.getItem('msb_active_route_origin') || AMVERA_ORIGIN)
    : location.origin;
window.API_ORIGIN = API_ORIGIN;

(function installMsbAuthFetchHeader() {
    const _baseFetch = window.fetch.bind(window);
    window.fetch = function(input, init) {
        try {
            const urlStr = (typeof input === 'string') ? input : (input && input.url ? input.url : '');
            if (urlStr.indexOf('/api/') !== -1 || urlStr.indexOf('/upload-map') !== -1) {
                const whoLow = String(localStorage.getItem('journal_callsign') || '').trim().toLowerCase();
                const unitLow = String(localStorage.getItem('journal_user') || '').trim().toLowerCase();
                const isAdm = (whoLow === 'муравей' || whoLow === 'админ' || unitLow === 'администратирование');
                const tok = isAdm
                    ? (localStorage.getItem('msb_admin_token') || '')
                    : (localStorage.getItem('msb_session_token') || '');
                if (tok) {
                    init = Object.assign({}, init || {});
                    const hdrs = new Headers(init.headers || (input && input.headers) || {});
                    if (!hdrs.has('x-msb-token')) hdrs.set('x-msb-token', tok);
                    init.headers = hdrs;
                }
            }
        } catch (e) {}
        return _baseFetch(input, init);
    };
})();

window.setMsbActiveRoute = function(newOrigin) {
    if (!IS_LOCAL_APK || !newOrigin || API_ORIGIN === newOrigin) return;
    API_ORIGIN = newOrigin;
    window.API_ORIGIN = newOrigin;
    try { localStorage.setItem('msb_active_route_origin', newOrigin); } catch (e) {}
    if (typeof connectWS === 'function') connectWS(true);
};

window.probeWhiteListRoute = async function() {
    if (!IS_LOCAL_APK) return;
    const candidates = [AMVERA_ORIGIN, SELECTEL_WHITE_ORIGIN];
    for (let i = 0; i < candidates.length; i++) {
        const origin = candidates[i];
        try {
            const ctrl = new AbortController();
            const tmr = setTimeout(function() { ctrl.abort(); }, 3500);
            const r = await fetch(origin + '/api/ping?t=' + Date.now(), { cache: 'no-store', signal: ctrl.signal });
            clearTimeout(tmr);
            if (r && r.ok) {
                window.setMsbActiveRoute(origin);
                return;
            }
        } catch (e) {}
    }
};

window.resolveMsbMediaUrl = function(u) {
    if (!u) return '';
    if (typeof u === 'string') {
        if (u.startsWith('data:') || u.startsWith('blob:')) return u;
        if (u.startsWith('/') && !u.startsWith('//')) {
            return (window.API_ORIGIN || API_ORIGIN || AMVERA_ORIGIN) + u;
        }
        if (IS_LOCAL_APK && u.indexOf(SELECTEL_WHITE_ORIGIN + '/') === 0 && (window.API_ORIGIN || API_ORIGIN) === AMVERA_ORIGIN) {
            return u.replace(SELECTEL_WHITE_ORIGIN, AMVERA_ORIGIN);
        }
    }
    return u;
};


if (IS_LOCAL_APK) {
    const origFetch = window.fetch.bind(window);
    window.fetch = function(input, init) {
        if (typeof input === 'string' && input.startsWith('/')) {
            const relPath = input;
            return origFetch(API_ORIGIN + relPath, init).catch(function(err) {
                const altOrigin = (API_ORIGIN === AMVERA_ORIGIN) ? SELECTEL_WHITE_ORIGIN : AMVERA_ORIGIN;
                return origFetch(altOrigin + relPath, init).then(function(res) {
                    if (res && res.ok) window.setMsbActiveRoute(altOrigin);
                    return res;
                });
            });
        }
        return origFetch(input, init);
    };
    setTimeout(window.probeWhiteListRoute, 800);
}
const USERS_CONFIG = Array.of(
    { name: "ШР", color: "#3b82f6" },
    { name: "РОТА-1", color: "#a855f7" },
    { name: "РОТА-2", color: "#22c55e" },
    { name: "РОТА-3", color: "#eab308" },
    { name: "222", color: "#06b6d4" },
    { name: "ОБОЗ", color: "#f97316" },
    { name: "РАЗВЕДКА", color: "#10b981" },
    { name: "МИН.БАТ", color: "#f59e0b" },
    { name: "СВЯЗЬ", color: "#38bdf8" },
    { name: "БПЛА", color: "#8b5cf6" },
    { name: "МЕД.ПУНКТ", color: "#ec4899" },
    { name: "ОГНЕМЕТКА", color: "#fb923c" },
    { name: "ШКОЛА-154", color: "#14b8a6" },
    { name: "АДМИНИСТРАТИРОВАНИЕ", color: "#ef4444" }
);

const ADMIN_NAME = "АДМИНИСТРАТИРОВАНИЕ";

const COLUMNS_CONFIG = Array.of(
    { label: "ГРУППА", options: Array.of("1", "2", "3", "4", "5") },
    { label: "ИСХОДНИКИ", options: Array.of(
        "НАЧАЛИ ДВИЖЕНИЕ", "ЖДУТ", "ИДУТ", "ПЕРЕСЕКАЮТ ОТКРЫТКУ",
        "ПРОШЛИ ИСХОДНЫЙ ПУНКТ", "ЗАНЯТИЕ Р-НА ФОР-Я ГРУПП",
        "ЗАНЯТИЕ ПЕРЕФОР-Я Р-НА ГРУПП", "ВЫХОД НА РУБЕЖ АТАКИ",
        "ВЫХОД НА РУБЕЖ ШТУРМА", "ЗАНИМАЮТСЯ МЕДИЦИНОЙ",
        "ЗАНИМАЮТСЯ СВЯЗЬЮ", "ОБОРОНА", "РАБОТАЮТ В ОБОРОНЕ",
        "ШТУРМУЮТ", "РВБС"
    )},
    { label: "ЦВЕТ ТОЧКИ", options: Array.of(
        "ФИОЛЕТОВЫЙ", "БИРЮЗОВАЯ", "БИРЮЗОВАЯ-А", "СЕРАЯ", "ЗЕЛЕНАЯ",
        "СИНИЯ", "ЖЕЛТАЯ", "ОРАНЖЕВАЯ", "КРАСНАЯ", "РОЗОВАЯ",
        "РОЗОВАЯ-А", "БЕЖЕВАЯ", "КОРИЧНЕВАЯ", "ЧЕРНАЯ", "БОРДОВАЯ"
    )},
    { label: "НОМЕР ТОЧКИ", options: new Array(), digitsOnly: true },
    { label: "ЛЕСОПОЛОСА", options: Array.of(
        "ФАКС", "ЗУБР1", "ПОЭТ", "СУДЬЯ", "СОР4", "СМОГ-1", "КИЛТ", "ЗАЯЦ", "ЗАМЕНА", "КРАСКА",
        "МАСТАК1", "ВОЛК3", "АНГЕЛ", "ВАЛИК1", "ЛЕЖАК", "ЛОТ ", "ПРИНТ7",
        "ГОН1", "СТОП-3", "ТАБЛА", "ПОКЕР", "ЛОКОН", "КАЛЫМ", "КАРМАН1",
        "ИРБИС", "СЕЗОН", "КАРАЗ", "КВАС", "КАФР", "СТЕНА", "ТРАКТ",
        "СЛЕЖКА", "МОНАРХ", "ГИК", "МУРАЛ", "ГРЕК", "БАКУ", "БАКУ-1",
        "САЛАТ", "САЛАТ-1", "ГУК", "СМЕНА-1", "КАБАН", "КАБАН-2",
        "КАБАН-3", "ЛИС-1", "ЛИС-2", "ЛИС-3",
        "-->ФАКС", "-->ЗУБР1", "-->ПОЭТ", "-->ЗАЯЦ", "-->СМОГ-1", "-->СУДЬЯ", "-->СОР4",
        "-->ЗАМЕНА", "-->КРАСКА", "-->МАСТАК1", "-->ВОЛК3", "-->АНГЕЛ",
        "-->ВАЛИК1", "-->ЛЕЖАК", "-->ЛОТ ", "-->КИЛТ", "-->ПРИНТ7", "-->ГОН1",
        "-->СТОП-3", "-->ТАБЛА", "-->ПОКЕР", "-->ЛОКОН", "-->КАЛЫМ",
        "-->КАРМАН1", "-->ИРБИС", "-->СЕЗОН", "-->КАРАЗ", "-->КВАС",
        "-->КАФР", "-->СТЕНА", "-->ТРАКТ", "-->СЛЕЖКА", "-->МОНАРХ",
        "-->ГИК", "-->МУРАЛ", "-->ГРЕК", "-->БАКУ", "-->БАКУ-1",
        "-->САЛАТ", "-->САЛАТ-1", "-->ГУК", "-->СМЕНА-1", "-->КАБАН",
        "-->КАБАН-2", "-->КАБАН-3", "-->ЛИС-1", "-->ЛИС-2", "-->ЛИС-3"
    )},
    { label: "ПРИМЕЧАНИЯ", options: new Array() }
);

let ws = null;
let currentUser = null;
let currentCallsign = "";
let userColor = '#fff';
let myPermissions = { row: false, stream: false, maps: false, archive: false, table: false };
let selectedSoundId = localStorage.getItem('msb_sound_id') || 'alarm1';
let myMessengerFriends = new Array();
let allUsersAvatars = {};
let lastTargetOptionsSig = "";
let currentAlertId = null;
let currentAlertText = "";
let currentAlertTarget = "";
let currentAlertSender = "";
let pendingAlerts = {};
let allNotifications = new Array();
let allMaps = new Array();
let archiveData = {};
let calYear = new Date().getFullYear();
let calMonth = new Date().getMonth();
let selectedArchiveDate = "";
let activeStream = { active: false, url: "" };
let titleInterval = null;
let soundInterval = null;
let audioCtx = null;
let sirenAudio = null;
let publicVapidKey = localStorage.getItem('msb_vapid_pub') || null;
let deferredPrompt = null;
let knownServerBootId = sessionStorage.getItem('msb_server_boot_id') || null;
let pendingServerBootId = null;
function saveLocalJournalCache(key, data) {
    try {
        localStorage.setItem('msb_jcache_' + key, JSON.stringify(data));
    } catch (e) {}
}

function loadLocalJournalCache(key, fallback) {
    try {
        const raw = localStorage.getItem('msb_jcache_' + key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
        return fallback;
    }
}

function getStaticDateTime() {
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return dd + '.' + mm + '.' + yyyy + ' ' + hh + ':' + min;
}

const SPLASH_FILES = Array.of(
    "boot/kernel_msb55115.sys", "crypto/cipher_channel_v4.dat", "net/websocket_sync_protocol.dll",
    "maps/tactical_forest_sectors.db", "auth/unit_credentials_guard.bin", "push/vapid_service_worker.js",
    "stream/salutejazz_rtc_bridge.mod", "journal/history_storage_engine.json", "audio/siren_emergency_synth.wav",
    "system/msb55115_ready_state.ok"
);

function runSplash() {
    const s = document.getElementById('splash-screen');
    const b = document.getElementById('splash-bar');
    const p = document.getElementById('splash-percent');
    const f = document.getElementById('splash-file');
    const g = document.getElementById('splash-tag');
    if (!s) return;
    let cur = 0;
    const timer = setInterval(function() {
        cur += 4;
        if (cur > 100) cur = 100;
        if (b) b.style.width = cur + '%';
        if (p) p.innerText = 'ЗАГРУЗКА СИСТЕМЫ: ' + cur + '%';
        const idx = Math.min(Math.floor((cur / 100) * SPLASH_FILES.length), SPLASH_FILES.length - 1);
        if (f) f.innerText = SPLASH_FILES.at(idx);
        if (g) g.innerText = (cur < 100) ? '[' + cur + '%]' : '[ГОТОВО]';
        if (cur >= 100) {
            clearInterval(timer);
            s.style.opacity = '0';
            setTimeout(function() { s.style.display = 'none'; }, 250);
        }
    }, 25);
}

async function installPWA() { return; }
async function subscribeToWebPush() { return; }
function loginAsViewer() { return; }

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function(ev) {
        if (!ev || !ev.data) return;
        if (ev.data.type === 'resubscribe_push') subscribeToWebPush(true);
        if (ev.data.type === 'wake_sync') {
            connectWS(true);
            if (typeof fetchMessages === 'function') fetchMessages();
            if (typeof loadFriendsAndRequests === 'function') loadFriendsAndRequests(true);
        }
    });
}

function createWavUrl(freq, durationSec, volume) {
    const sr = 8000;
    const numSamples = sr * durationSec;
    const buf = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buf);
    const writeStr = function(off, s) { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    writeStr(0, 'RIFF'); view.setUint32(4, 36 + numSamples * 2, true); writeStr(8, 'WAVE');
    writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, 1, true); view.setUint32(24, sr, true); view.setUint32(28, sr * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true); writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);
    for (let i = 0; i < numSamples; i++) {
        let sample = 0;
        if (volume > 0) {
            const f = (i % sr < sr / 2) ? freq : freq * 1.3;
            sample = Math.sin(2 * Math.PI * f * (i / sr)) * volume * 32767;
        }
        view.setInt16(44 + i * 2, sample, true);
    }
    return URL.createObjectURL(new Blob(Array.of(buf), { type: 'audio/wav' }));
}
function unlockMobileFeatures() {
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        if (!sirenAudio) {
            sirenAudio = new Audio(createWavUrl(880, 1, 0.9));
            sirenAudio.loop = true;
        }
    } catch (e) {}
    if ('wakeLock' in navigator) {
        navigator.wakeLock.request('screen').catch(function() {});
    }
}

const SOUND_PRESETS = Array.of(
    { id: 'alarm1', name: '🚨 Тревога 1 (Сирена МСБ — стандарт)', type: 'alarm' },
    { id: 'alarm2', name: '🚨 Тревога 2 (Двойной радарный импульс)', type: 'alarm' },
    { id: 'nice1',  name: '🎵 Красивый 1 (Хрустальный аккорд)', type: 'nice' },
    { id: 'nice2',  name: '🎵 Красивый 2 (Космическое эхо)', type: 'nice' },
    { id: 'nice3',  name: '🎵 Красивый 3 (Тёплая маримба)', type: 'nice' },
    { id: 'bank1',  name: '🏦 Банк 1 (Сбер / Перевод зачислен)', type: 'bank' },
    { id: 'bank2',  name: '🏦 Банк 2 (Премиум Банк / Push)', type: 'bank' }
);

function playToneNotes(notes, waveType) {
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;
        notes.forEach(function(n) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = n.type || waveType || 'sine';
            osc.frequency.setValueAtTime(n.f, now + n.t);
                       if (n.fEnd) osc.frequency.exponentialRampToValueAtTime(n.fEnd, now + n.t + n.d);
            gain.gain.setValueAtTime(0.001, now + n.t);
            gain.gain.linearRampToValueAtTime(n.v || 0.35, now + n.t + 0.02);

            gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
            osc.connect(gain);

            gain.connect(audioCtx.destination);
            osc.start(now + n.t);
            osc.stop(now + n.t + n.d + 0.02);
        });
    } catch (e) {}
}

function playSoundById(soundId, isPreview) {
    const id = soundId || selectedSoundId || 'alarm1';
    try {
        if (navigator.vibrate) {
            navigator.vibrate(id.startsWith('alarm') ? Array.of(600, 200, 600) : Array.of(200, 100, 200));
        }
        if (id === 'alarm1') {
            if (!isPreview && sirenAudio) sirenAudio.play().catch(function() {});
            playToneNotes(Array.of(
                { f: 880, fEnd: 1140, t: 0, d: 0.25, v: 0.4, type: 'sawtooth' },
                { f: 1140, fEnd: 880, t: 0.25, d: 0.25, v: 0.4, type: 'sawtooth' }
            ));
        } else if (id === 'alarm2') {
            if (sirenAudio) sirenAudio.pause();
            playToneNotes(Array.of(
                { f: 960, t: 0, d: 0.14, v: 0.45, type: 'square' },
                { f: 960, t: 0.18, d: 0.14, v: 0.45, type: 'square' },
                { f: 1280, t: 0.38, d: 0.28, v: 0.45, type: 'square' }
            ));
        } else if (id === 'nice1') {
            if (sirenAudio) sirenAudio.pause();
            playToneNotes(Array.of(
                { f: 523.25, t: 0, d: 0.45, v: 0.3, type: 'sine' },
                { f: 659.25, t: 0.10, d: 0.45, v: 0.3, type: 'sine' },
                { f: 783.99, t: 0.20, d: 0.55, v: 0.3, type: 'sine' },
                { f: 1046.50, t: 0.30, d: 0.70, v: 0.35, type: 'sine' }
            ));
        } else if (id === 'nice2') {
            if (sirenAudio) sirenAudio.pause();
            playToneNotes(Array.of(
                { f: 440, t: 0, d: 0.35, v: 0.3, type: 'triangle' },
                { f: 554.37, t: 0.18, d: 0.35, v: 0.3, type: 'triangle' },
                { f: 659.25, t: 0.36, d: 0.65, v: 0.35, type: 'triangle' }
            ));
        } else if (id === 'nice3') {
            if (sirenAudio) sirenAudio.pause();
            playToneNotes(Array.of(
                { f: 587.33, t: 0, d: 0.22, v: 0.35, type: 'sine' },
                { f: 880, t: 0.14, d: 0.22, v: 0.35, type: 'sine' },
                { f: 739.99, t: 0.28, d: 0.22, v: 0.35, type: 'sine' },
                { f: 1174.66, t: 0.42, d: 0.55, v: 0.4, type: 'sine' }
            ));
        } else if (id === 'bank1') {
            if (sirenAudio) sirenAudio.pause();
            playToneNotes(Array.of(
                { f: 783.99, t: 0, d: 0.16, v: 0.4, type: 'sine' },
                { f: 1567.98, t: 0.12, d: 0.15, v: 0.18, type: 'triangle' },
                { f: 1174.66, t: 0.14, d: 0.48, v: 0.45, type: 'sine' },
                { f: 2349.32, t: 0.14, d: 0.35, v: 0.18, type: 'triangle' }
            ));
        } else if (id === 'bank2') {
            if (sirenAudio) sirenAudio.pause();
            playToneNotes(Array.of(
                { f: 1046.50, t: 0, d: 0.11, v: 0.38, type: 'sine' },
                { f: 1318.51, t: 0.09, d: 0.11, v: 0.38, type: 'sine' },
                { f: 1567.98, t: 0.18, d: 0.45, v: 0.45, type: 'sine' }
            ));
        }
    } catch (e) {}
}

function playBeep() {
    playSoundById(selectedSoundId, false);
}
function openSoundModal() {
    const modal = document.getElementById('sound-modal');
    const list = document.getElementById('sound-options-list');
    if (!modal || !list) return;
    list.innerHTML = '';
    SOUND_PRESETS.forEach(function(s) {
        const isSel = (s.id === selectedSoundId);
        const row = document.createElement('div');
        row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:8px; padding:10px 12px; border-radius:8px; cursor:pointer; background:' + (isSel ? 'rgba(59,130,246,0.22)' : '#0f172a') + '; border:1px solid ' + (isSel ? '#38bdf8' : '#334155') + ';';
        row.innerHTML = '<span style="color:#f8fafc; font-size:13px; font-weight:' + (isSel ? 'bold' : 'normal') + ';">' + (isSel ? '🔘 ' : '⚪ ') + s.name + '</span>' +
            '<button type="button" style="width:auto; padding:6px 12px; background:#0284c7; font-size:12px; border-radius:6px;">▶️ Тест</button>';
        row.onclick = function() {
            selectedSoundId = s.id;
            localStorage.setItem('msb_sound_id', s.id);
            if (window.MsbNative && typeof window.MsbNative.setSound === 'function') {
                try { window.MsbNative.setSound(s.id); } catch (e) {}
            }
            if (typeof sendFcmTokenToServer === 'function') {
                sendFcmTokenToServer();
            }
            playSoundById(s.id, true);
            openSoundModal();
        };

        list.appendChild(row);
    });
    modal.style.display = 'flex';
}

function closeSoundModal() {
    const modal = document.getElementById('sound-modal');
    if (modal) modal.style.display = 'none';
}

function handleStreamBtnClick() {
    if (currentUser === ADMIN_NAME) {
        const box = document.getElementById('admin-stream-box');
        box.style.display = (box.style.display === 'block') ? 'none' : 'block';
    } else {
        if (activeStream && activeStream.active && activeStream.url) {
            const uBox = document.getElementById('user-stream-box');
            uBox.style.display = (uBox.style.display === 'block') ? 'none' : 'block';
        } else {
            alert('Видеострим сейчас не запущен администратором.');
        }
    }
}

function openStreamInAppPage(url) {
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer,width=1100,height=750');
}

function closeStreamPage() {
    const page = document.getElementById('stream-page');
    const iframe = document.getElementById('stream-iframe');
    if (page) page.style.display = 'none';
    if (iframe) iframe.src = 'about:blank';
}

function openStreamExternalFallback() {
    const url = (activeStream && activeStream.url) ? activeStream.url : document.getElementById('stream-url-input').value.trim();
    if (url) window.open(url, '_blank', 'noopener,noreferrer,width=1100,height=750');
}

function isSafeHttpUrl(rawUrl) {
    try {
        const parsed = new URL(String(rawUrl || '').trim());
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (e) {
        return false;
    }
}

function openActiveStreamWindow() {
    if (activeStream && activeStream.url && isSafeHttpUrl(activeStream.url)) {
        window.open(activeStream.url, '_blank', 'noopener,noreferrer,width=1100,height=750');
    }
}

function startVideoStream() {
    if (currentUser !== ADMIN_NAME) return;
    const url = document.getElementById('stream-url-input').value.trim();
    if (!url) return alert('Вставьте ссылку на стрим!');
    const now = new Date();
    const timeString = now.toLocaleDateString() + ' ' + now.toLocaleTimeString().slice(0, 5);
    ws.send(JSON.stringify({
        type: 'stream_start', url: url, sender: currentUser, color: userColor, time: timeString
    }));
    window.open(url, '_blank', 'noopener,noreferrer,width=1100,height=750');
}

function stopVideoStream() {
    if (currentUser !== ADMIN_NAME) return;
    ws.send(JSON.stringify({ type: 'stream_stop' }));
    closeStreamPage();
}

function updateStreamUI() {
    const mainBtn = document.getElementById('stream-main-btn');
    const userBox = document.getElementById('user-stream-box');
    const viewerPanel = document.getElementById('viewer-stream-panel');
    const urlInput = document.getElementById('stream-url-input');
    if (activeStream && activeStream.active && activeStream.url) {
        if (urlInput && currentUser !== ADMIN_NAME) urlInput.value = activeStream.url;
        if (mainBtn) { mainBtn.classList.add('live'); mainBtn.innerText = '🔴 ИДЕТ ВИДЕОСТРИМ МСБ-55115'; }
        if (currentUser && currentUser !== ADMIN_NAME && userBox) userBox.style.display = 'block';
        if (!currentUser && viewerPanel) viewerPanel.style.display = 'block';
    } else {
        if (mainBtn) { mainBtn.classList.remove('live'); mainBtn.innerText = '🎥 ВИДЕОСТРИМ МСБ-55115'; }
        if (userBox) userBox.style.display = 'none';
        if (viewerPanel) viewerPanel.style.display = 'none';
    }
}
let mapsLastFetchedAt = 0;
let archiveLastFetchedAt = 0;

function toggleMapsSection() {
    const box = document.getElementById('maps-section-box');
    if (!box) return;
    const isOpening = (box.style.display !== 'block');
    box.style.display = isOpening ? 'block' : 'none';
    if (isOpening) fetchMapsFromServer(true);
    else renderMapsGrid();
}

function isMapVisibleForMe(m) {
    if (!m) return false;
    if (m.target === "ВСЕМ") return true;
    if (currentUser === ADMIN_NAME) return true;
    if (currentUser && (m.target === currentUser || m.sender === currentUser)) return true;
    if (currentCallsign && (m.target === currentCallsign || m.sender === currentCallsign)) return true;
    return false;
}

let photoZoom = 1, photoPanX = 0, photoPanY = 0, isDraggingPhoto = false, dragStartX = 0, dragStartY = 0, zoomEventsBound = false;

function applyPhotoTransform() {
    const img = document.getElementById('lightbox-img');
    const lbl = document.getElementById('zoom-level-label');
    if (img) img.style.transform = 'translate(' + photoPanX + 'px, ' + photoPanY + 'px) scale(' + photoZoom + ')';
    if (lbl) lbl.innerText = Math.round(photoZoom * 100) + '%';
}

function changePhotoZoom(delta) {
    photoZoom = Math.min(5, Math.max(1, photoZoom + delta));
    if (photoZoom === 1) { photoPanX = 0; photoPanY = 0; }
    applyPhotoTransform();
}

function resetPhotoZoom() {
    photoZoom = 1; photoPanX = 0; photoPanY = 0;
    applyPhotoTransform();
}

function bindPhotoZoomEvents() {
    if (zoomEventsBound) return;
    zoomEventsBound = true;
    const vp = document.getElementById('lb-viewport');
    if (!vp) return;
    vp.addEventListener('wheel', function(e) { e.preventDefault(); changePhotoZoom(e.deltaY < 0 ? 0.35 : -0.35); }, { passive: false });
    vp.addEventListener('pointerdown', function(e) {
        if (photoZoom <= 1) return;
        isDraggingPhoto = true; dragStartX = e.clientX - photoPanX; dragStartY = e.clientY - photoPanY;
        vp.setPointerCapture(e.pointerId);
    });
    vp.addEventListener('pointermove', function(e) {
        if (!isDraggingPhoto) return;
        photoPanX = e.clientX - dragStartX; photoPanY = e.clientY - dragStartY;
        applyPhotoTransform();
    });
    vp.addEventListener('pointerup', function() { isDraggingPhoto = false; });
    vp.addEventListener('pointercancel', function() { isDraggingPhoto = false; });
}

function openPhotoLightbox(src, caption) {
    const lb = document.getElementById('photo-lightbox');
    const img = document.getElementById('lightbox-img');
    const cap = document.getElementById('lightbox-caption');
    if (lb && img) {
        img.src = src;
        if (cap) cap.innerText = caption || '';
        resetPhotoZoom(); bindPhotoZoomEvents();
        lb.style.display = 'flex';
    }
}

function closePhotoLightbox() {
    const lb = document.getElementById('photo-lightbox');
    if (lb) lb.style.display = 'none';
}
function renderMapsGrid() {
    const grid = document.getElementById('maps-tiles-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const myMaps = allMaps.filter(isMapVisibleForMe).slice(-6).reverse();
    if (myMaps.length === 0) {
        grid.innerHTML = '<div style="color:#64748b; font-size:13px; grid-column: 1 / -1; padding:10px 0;">Нет загруженных карт или вводных</div>';
        return;
    }
    myMaps.forEach(function(m, idx) {
        const tile = document.createElement('div');
        tile.className = 'map-tile';
        const badge = (idx === 0) ? '<span class="map-tile-fresh">СВЕЖЕЕ</span>' : '';
        tile.innerHTML =
            badge +
            '<img src="' + m.image + '" loading="lazy" alt="Карта">' +
            '<div class="map-tile-overlay">' +
                '<span class="map-tile-time">🕒 ' + m.time + '</span>' +
                '<span class="map-tile-target">' + m.target + '</span>' +
            '</div>';
        tile.onclick = function() {
            openPhotoLightbox(m.image, 'КОМУ: ' + m.target + ' | ВРЕМЯ: ' + m.time);
        };
        grid.appendChild(tile);
    });
}

function fetchMapsFromServer(force) {
    if (allMaps.length === 0) {
        const cachedMaps = loadLocalJournalCache('maps', new Array());
        if (Array.isArray(cachedMaps) && cachedMaps.length > 0) {
            allMaps = cachedMaps;
            renderMapsGrid();
        }
    }
    if (!force && (Date.now() - mapsLastFetchedAt < 45000)) return;
    mapsLastFetchedAt = Date.now();
    fetch('/maps-list?t=' + Date.now())
        .then(function(r) { return r.json(); })
        .then(function(list) {
            if (Array.isArray(list)) {
                allMaps = list;
                saveLocalJournalCache('maps', list);
                renderMapsGrid();
            }
        })
        .catch(function() {});
}

function uploadMapPhoto() {
    if (currentUser !== ADMIN_NAME) return alert('Загружать карты может только АДМИН!');
    const fileInput = document.getElementById('map-file-input');
    const targetSelect = document.getElementById('map-target-select');
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
        return alert('Сначала выберите фотографию или карту!');
    }
    const file = fileInput.files.item(0);
    const target = (targetSelect && targetSelect.value) ? targetSelect.value : 'ВСЕМ';
    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            const canvas = document.createElement('canvas');
            let w = img.width || 600, h = img.height || 600;
            const maxS = 750;
            if (w > maxS || h > maxS) {
                if (w > h) { h = Math.round(h * (maxS / w)); w = maxS; }
                else { w = Math.round(w * (maxS / h)); h = maxS; }
            }
            canvas.width = w; canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            const finalDataUrl = canvas.toDataURL('image/jpeg', 0.65);
            const now = new Date();
            const timeStr = now.toLocaleDateString() + ' ' + now.toLocaleTimeString().slice(0, 5);
            fetch('/upload-map', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sender: currentUser, color: userColor, target: target, time: timeStr, image: finalDataUrl })
            })
            .then(function(res) { return res.json(); })
            .then(function(data) {
                fileInput.value = '';
                if (data && Array.isArray(data.maps)) {
                    allMaps = data.maps;
                    saveLocalJournalCache('maps', data.maps);
                    renderMapsGrid();
                } else fetchMapsFromServer(true);
            })
            .catch(function() { alert('Ошибка при отправке фото на сервер!'); });
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}
const MONTH_NAMES = Array.of(
    "ЯНВАРЬ", "ФЕВРАЛЬ", "МАРТ", "АПРЕЛЬ", "МАЙ", "ИЮНЬ",
    "ИЮЛЬ", "АВГУСТ", "СЕНТЯБРЬ", "ОКТЯБРЬ", "НОЯБРЬ", "ДЕКАБРЬ"
);

function formatIsoDate(y, m, d) {
    return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}

function formatRuDateFromIso(iso) {
    if (!iso) return '';
    const parts = iso.split('-');
    return (parts.length === 3) ? (parts.at(2) + '.' + parts.at(1) + '.' + parts.at(0)) : iso;
}

function fetchArchiveFromServer(force) {
    if (Object.keys(archiveData).length === 0) {
        const cachedArch = loadLocalJournalCache('archive', {});
        if (cachedArch && typeof cachedArch === 'object' && Object.keys(cachedArch).length > 0) {
            archiveData = cachedArch;
            renderArchiveCalendar();
            if (selectedArchiveDate) selectArchiveDate(selectedArchiveDate);
        }
    }
    if (!force && (Date.now() - archiveLastFetchedAt < 60000)) return;
    archiveLastFetchedAt = Date.now();
    fetch('/archive-data?t=' + Date.now())
        .then(function(r) { return r.json(); })
        .then(function(data) {
            if (data && typeof data === 'object') {
                archiveData = data;
                saveLocalJournalCache('archive', data);
                renderArchiveCalendar();
                if (selectedArchiveDate) selectArchiveDate(selectedArchiveDate);
            }
        }).catch(function() {});
}

function openArchivePage() {
    const page = document.getElementById('archive-page');
    if (!page) return;
    const now = new Date();
    calYear = now.getFullYear();
    calMonth = now.getMonth();
    const todayKey = formatIsoDate(calYear, calMonth, now.getDate());
    if (!selectedArchiveDate) selectedArchiveDate = todayKey;
    page.style.display = 'flex';
    renderArchiveCalendar();
    selectArchiveDate(selectedArchiveDate);
    fetchArchiveFromServer(true);
}

function closeArchivePage() {
    const page = document.getElementById('archive-page');
    if (page) page.style.display = 'none';
}

function changeArchiveMonth(delta) {
    calMonth += delta;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderArchiveCalendar();
}

function renderArchiveCalendar() {
    const titleEl = document.getElementById('cal-month-label');
    const gridEl = document.getElementById('cal-days-grid');
    if (!titleEl || !gridEl) return;
    titleEl.innerText = MONTH_NAMES.at(calMonth) + ' ' + calYear;
    gridEl.innerHTML = '';
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const startOffset = (firstDay === 0) ? 6 : (firstDay - 1);
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    for (let i = 0; i < startOffset; i++) {
        const emptyDiv = document.createElement('div');
        emptyDiv.className = 'cal-day empty';
        gridEl.appendChild(emptyDiv);
    }
    for (let d = 1; d <= daysInMonth; d++) {
        const dateKey = formatIsoDate(calYear, calMonth, d);
        const rowsForDay = archiveData[dateKey] || new Array();
        const count = Array.isArray(rowsForDay) ? rowsForDay.length : 0;
        const cell = document.createElement('div');
        cell.className = 'cal-day' + (count > 0 ? ' has-data' : '') + (selectedArchiveDate === dateKey ? ' selected' : '');
        cell.innerHTML = '<span>' + d + '</span>' + (count > 0 ? '<span class="cal-dot">' + count + ' зап.</span>' : '');
        cell.onclick = function() { selectArchiveDate(dateKey); };
        gridEl.appendChild(cell);
    }
}
function selectArchiveDate(dateKey) {
    selectedArchiveDate = dateKey;
    renderArchiveCalendar();
    const ruDate = formatRuDateFromIso(dateKey);
    const lbl = document.getElementById('archive-selected-label');
    const tTitle = document.getElementById('archive-table-title');
    const badge = document.getElementById('archive-count-badge');
    const tbody = document.getElementById('archive-table-body');
    if (lbl) lbl.innerText = '📅 ' + ruDate;
    if (tTitle) tTitle.innerText = '📊 Архив журнала за ' + ruDate;
    const rows = Array.isArray(archiveData[dateKey]) ? archiveData[dateKey] : new Array();
    if (badge) badge.innerText = rows.length + ' записей';
    if (!tbody) return;
    tbody.innerHTML = '';
    if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="' + (COLUMNS_CONFIG.length + 2) + '" style="color:#64748b; padding:20px;">За ' + ruDate + ' записей в архиве нет</td></tr>';
        return;
    }
    const frag = document.createDocumentFragment();
    rows.forEach(function(row) {
        const tr = document.createElement('tr');
        const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(String(row.color || '')) ? row.color : '#ffffff';
        let html = '<td class="time-cell">' + escapeJournalHtml(row.time || '-') + '</td><td class="user-cell" style="color:' + safeColor + '">' + escapeJournalHtml(row.user || '-') + '</td>';
        for (let i = 0; i < COLUMNS_CONFIG.length; i++) {
            const val = (row.values && row.values.at(i) !== undefined) ? row.values.at(i) : '-';
            html += '<td>' + escapeJournalHtml(val || '-') + '</td>';
        }
        tr.innerHTML = html;
        frag.appendChild(tr);
    });

    tbody.appendChild(frag);
}

function isNotificationVisibleForMe(notif) {
    if (!notif) return false;
    if (notif.target === "ВСЕМ") return true;
    if (currentUser === ADMIN_NAME) return true;
    const tLow = String(notif.target || '').trim().toLowerCase();
    const sLow = String(notif.sender || '').trim().toLowerCase();
    const myCallLow = String(currentCallsign || '').trim().toLowerCase();
    const myUserLow = String(currentUser || '').trim().toLowerCase();
    if (myCallLow && (tLow === myCallLow || sLow === myCallLow || sLow.indexOf('(' + myCallLow + ')') !== -1)) return true;
    if (myUserLow && (tLow === myUserLow || sLow === myUserLow)) return true;
    return false;
}

function renderNotificationsWindow() {
    const list = document.getElementById('notifications-list');
    if (!list) return;
    list.innerHTML = '';
    const myNotifs = allNotifications.filter(isNotificationVisibleForMe).slice(-10);
    if (myNotifs.length === 0) {
        list.innerHTML = '<div style="color:#64748b; font-size:13px;" id="no-notif-placeholder">Нет уведомлений</div>';
    } else {
        const frag = document.createDocumentFragment();
        myNotifs.forEach(function(notif) {
            const item = document.createElement('div');
            item.className = 'notif-item' + (notif.read ? ' read' : '');
            const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(String(notif.color || '')) ? notif.color : '#ef4444';
            const statusText = notif.read ? ('✅ ПРОЧИТАНО' + (notif.readBy ? ' (' + escapeJournalHtml(notif.readBy) + ')' : '')) : '⏳ НЕ ПРОЧИТАНО';
            item.innerHTML =
                '<span class="notif-time">' + escapeJournalHtml(notif.time) + '</span>' +
                '<span class="notif-sender" style="color:' + safeColor + '">' + escapeJournalHtml(notif.sender) + '</span>' +
                '<span class="notif-target">КОМУ: ' + escapeJournalHtml(notif.target) + '</span>' +
                '<span class="notif-text">' + escapeJournalHtml(notif.text) + '</span>' +
                '<span class="notif-status">' + statusText + '</span>';

            item.onclick = function() {
                openMessengerWindow(notif.sender);
            };
            frag.appendChild(item);
        });
        list.appendChild(frag);
        list.scrollTop = list.scrollHeight;
    }
    updateBroadcastTicker();
}

function updateBroadcastTicker() {
    const oldWrap = document.querySelector('#messenger-modal .msg-ticker-wrap');
    if (oldWrap) oldWrap.style.display = 'none';

    const creditsBox = document.getElementById('msb-matrix-credits-roll');
    if (!creditsBox) return;

    const allBroadcasts = allNotifications.filter(function(n) {
        return n && n.target === 'ВСЕМ';
    }).slice(-15).reverse();

    if (allBroadcasts.length === 0) {
        creditsBox.innerHTML =
            '<div class="msb-credit-line"><span class="msb-credit-code">[01001101]</span> 📢 СВОДКА «ВСЕМ»: Пока нет общих оповещений...</div>' +
            '<div class="msb-credit-line"><span class="msb-credit-code">[01010011]</span> 🛡️ КАНАЛ СВЯЗИ МСБ-55115 АКТИВЕН</div>';
        return;
    }

    const linesHtml = allBroadcasts.map(function(n, idx) {
        const hexCode = '[' + (0x55115 + idx * 17).toString(16).toUpperCase() + ']';
        const safeSender = String(n.sender || 'АДМИН').replace(/</g, '&lt;');
        const safeText = String(n.text || '').replace(/</g, '&lt;');
        const safeTime = String(n.time || '').replace(/</g, '&lt;');
        return '<div class="msb-credit-line">' +
            '<span class="msb-credit-code">' + hexCode + '</span> ' +
            '<span class="msb-credit-time">[' + safeTime + ']</span> ' +
            '<b class="msb-credit-sender">' + safeSender + ' ➔ ВСЕМ:</b> ' +
            '<span class="msb-credit-msg">' + safeText + '</span>' +
        '</div>';
    }).join('');

    // Дублируем ленту для бесконечного плавного хода титров как в кино
    creditsBox.innerHTML = linesHtml + linesHtml;
}
function getAlertsQueue(target) {
    if (!target) return new Array();
    const tLow = String(target).trim().toLowerCase();
    let raw = pendingAlerts[target];
    if (!raw) {
        const matchKey = Object.keys(pendingAlerts).find(function(k) {
            return k.trim().toLowerCase() === tLow;
        });
        if (matchKey) raw = pendingAlerts[matchKey];
    }
    if (!raw) return new Array();
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
        return Array.of({ id: null, text: raw, sender: ADMIN_NAME, readList: new Array() });
    }
    return Array.of(raw);
}

function getPendingUpdatesList() {
    try {
        const raw = localStorage.getItem('msb_pending_updates_list');
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
    } catch (e) {
        return [];
    }
}

function savePendingUpdatesList(arr) {
    try {
        localStorage.setItem('msb_pending_updates_list', JSON.stringify(arr));
    } catch (e) {}
}

function syncTopUpdateBadgeUI() {
    const list = getPendingUpdatesList();
    const count = list.length;
    const btn = document.getElementById('msb-top-update-btn');
    const badge = document.getElementById('msb-top-update-count');

    const oldModal = document.getElementById('server-update-modal');
    if (oldModal) oldModal.style.display = 'none';
    const oldOtaBanner = document.getElementById('msb-ota-update-banner');
    if (oldOtaBanner) oldOtaBanner.style.display = 'none';

    if (!btn) return;
    if (count > 0) {
        btn.style.display = 'inline-flex';
        if (badge) badge.innerText = String(count);
        btn.title = 'Обновите интерфейс МСБ-55115 (накопилось обновлений: ' + count + ')';
    } else {
        btn.style.display = 'none';
    }
}
window.syncTopUpdateBadgeUI = syncTopUpdateBadgeUI;

function registerNewInterfaceUpdate(versionId, bootTime) {
    if (!versionId) return;
    const appliedId = localStorage.getItem('msb_applied_ver_id') || '';

    if (!appliedId && !knownServerBootId) {
        knownServerBootId = versionId;
        localStorage.setItem('msb_applied_ver_id', versionId);
        sessionStorage.setItem('msb_server_boot_id', versionId);
        syncTopUpdateBadgeUI();
        return;
    }

    if (versionId === appliedId && getPendingUpdatesList().length === 0) {
        knownServerBootId = versionId;
        return;
    }

    if (versionId !== knownServerBootId && versionId !== appliedId) {
        knownServerBootId = versionId;
        pendingServerBootId = versionId;
        const list = getPendingUpdatesList();
        if (!list.includes(versionId)) {
            list.push(versionId);
            savePendingUpdatesList(list);
            playSoundById('bank2', true);
        }
        const timeEl = document.getElementById('update-server-time');
        if (timeEl) timeEl.innerText = bootTime || getStaticDateTime();
    }
    syncTopUpdateBadgeUI();
}

function checkServerVersionChange(bootId, bootTime) {
    if (!bootId) return;
    registerNewInterfaceUpdate(bootId, bootTime);
}

setInterval(function() {
    if (document.visibilityState === 'hidden') return;
    fetch('/api/web-ota?t=' + Date.now())
        .then(function(r) { return r.json(); })
        .then(function(d) {
            if (d && d.ok && d.version) {
                const otaKey = 'ota_' + d.version;
                const lastOta = localStorage.getItem('msb_last_ota_hash');
                if (!lastOta) {
                    localStorage.setItem('msb_last_ota_hash', otaKey);
                } else if (lastOta !== otaKey) {
                    localStorage.setItem('msb_next_ota_hash', otaKey);
                    registerNewInterfaceUpdate(otaKey);
                }
            }
        })
        .catch(function() {});
}, 45000);

async function forceReloadApp() {
    const list = getPendingUpdatesList();
    const latestVer = pendingServerBootId || (list.length > 0 ? list[list.length - 1] : knownServerBootId);

    if (latestVer) {
        localStorage.setItem('msb_applied_ver_id', latestVer);
        sessionStorage.setItem('msb_server_boot_id', latestVer);
    }
    const nextOta = localStorage.getItem('msb_next_ota_hash');
    if (nextOta) {
        localStorage.setItem('msb_last_ota_hash', nextOta);
        localStorage.removeItem('msb_next_ota_hash');
    }

    savePendingUpdatesList([]);
    syncTopUpdateBadgeUI();

    if (IS_LOCAL_APK) {
        // Очищаем ранее скачанный OTA-кэш, чтобы APK всегда использовал свои встроенные файлы из www/
        try {
            localStorage.removeItem('msb_ota_cache_v1');
            localStorage.removeItem('msb_last_ota_hash');
            localStorage.removeItem('msb_next_ota_hash');
        } catch (e) {}
        if (typeof checkApkRemoteUpdate === 'function') {
            checkApkRemoteUpdate(true);
        }
        location.reload();
        return;
    }


    try {
        if ('caches' in window) {
            const keys = await caches.keys();
            for (let k of keys) {
                if (k !== 'msb55115-media-v1') await caches.delete(k);
            }
        }
        if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            for (let r of regs) await r.unregister();
        }
    } catch (e) {}
    window.location.href = window.location.pathname + '?v=' + Date.now();
}

window.applyPendingInterfaceUpdate = forceReloadApp;


let lastPongTime = Date.now();
let wsReconnectTimer = null;

function connectWS(forceReconnect) {
    if (wsReconnectTimer) {
        clearTimeout(wsReconnectTimer);
        wsReconnectTimer = null;
    }
    if (forceReconnect && ws) {
        try {
            ws.onclose = null;
            ws.close();
        } catch (e) {}
        ws = null;
    }
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
    try {
        ws = new WebSocket(API_ORIGIN.replace(/^http/, 'ws'));
    } catch (e) {
        wsReconnectTimer = setTimeout(function() { connectWS(false); }, 2000);
        return;
    }

    ws.onopen = function() {
        lastPongTime = Date.now();
        var uInit = currentUser || localStorage.getItem('journal_user') || '';
        var cInit = currentCallsign || localStorage.getItem('journal_callsign') || '';
        if (uInit || cInit) {
            try {
                ws.send(JSON.stringify({
                    type: 'ping',
                    user: uInit,
                    callsign: cInit,
                    admtok: localStorage.getItem('msb_admin_token') || '',
                    sestok: localStorage.getItem('msb_session_token') || ''
                }));
            } catch (e) {}
        }

        subscribeToWebPush(false);
        if (typeof flushOutboxQueue === 'function') flushOutboxQueue();
        if (typeof window.rejoinMsbStreamRoomAfterReconnect === 'function') {
            window.rejoinMsbStreamRoomAfterReconnect();
        }
    };

    ws.onmessage = handleWsIncomingEvent;

    ws.onclose = function() {
        updateWeakNetworkUI();
        wsReconnectTimer = setTimeout(function() { connectWS(false); }, 1800);
    };
}
function handleWsIncomingEvent(event) {
    lastPongTime = Date.now();
    if (event.data instanceof Blob || event.data instanceof ArrayBuffer) {
        if (typeof window.handleMsbBinaryStreamFrame === 'function') {
            window.handleMsbBinaryStreamFrame(event.data);
        }
        return;
    }
    let msg = null;
    try { msg = JSON.parse(event.data); } catch (e) { return; }
    if (!msg) return;

    if (typeof window.markMsbServerAlive === 'function') {
        window.markMsbServerAlive(msg.type === 'init');
    }
    if (msg.serverBootId) {
        checkServerVersionChange(msg.serverBootId, msg.serverBootTime);
    }
    if (msg.type === 'pong') return;

    if (msg.type && msg.type.indexOf('call_') === 0 && typeof window.handleMsbAudioCallWS === 'function') {
        window.handleMsbAudioCallWS(msg);
        return;
    }

    if (msg.type && msg.type.indexOf('sroom_') === 0 && typeof window.handleMsbStreamRoomWS === 'function') {
        window.handleMsbStreamRoomWS(msg);
        if (
            (msg.type === 'sroom_list_updated' || msg.type === 'sroom_broadcaster_started' || msg.type === 'sroom_broadcast_stopped') &&
            typeof window.syncMsbStreamLiveDots === 'function'
        ) {
            window.syncMsbStreamLiveDots();
        }
        return;
    }

     if (msg.type === 'presence_update' && typeof window.handlePresenceUpdateWS === 'function') {
        window.handlePresenceUpdateWS(msg);
        return;
    }

       if ((msg.type === 'chat_typing' || msg.type === 'typing') && typeof window.handleIncomingTypingWS === 'function') {
        window.handleIncomingTypingWS(msg);
        return;
    }

    if (msg.type === 'pin_unlocked_by_admin' && msg.user) {
        const who = String(currentCallsign || currentUser || '').trim().toLowerCase();
        if (who && who === String(msg.user).trim().toLowerCase()) {
            localStorage.removeItem('msb_user_has_pin_' + who);
            sessionStorage.setItem('msb_pin_verified_' + who, '1');
            const lockModal = document.getElementById('msb-pin-lock-modal');
            if (lockModal) lockModal.style.display = 'none';
            alert('✅ Администратор подтвердил сброс ПИН-кода! Доступ открыт.');
        }
        return;
    }

    if (msg.type === 'chat_ack' && msg.clientMsgId && typeof completeOutboxDelivery === 'function') {
        completeOutboxDelivery(msg.clientMsgId, msg.room, null);
        return;
    }

    if ((msg.type === 'room_history' || msg.type === 'chat_new_msg' || msg.type === 'chat_msg_deleted' || msg.type === 'chat_msg_edited' || msg.type === 'chat_msg_reacted' || msg.type === 'chat_room_read' || msg.type === 'chat_room_cleared' || msg.type === 'avatar_updated') && typeof window.handleIncomingChatWS === 'function') {
        window.handleIncomingChatWS(msg);
        return;
    }

    if (msg.type === 'init') {
        const tbody = document.getElementById('table-body');
        if (tbody) {
            tbody.innerHTML = '';
            const frag = document.createDocumentFragment();
            (msg.data || []).forEach(function(r) { appendRowToContainer(frag, r, false); });
            tbody.appendChild(frag);
            if (tbody.lastElementChild) {
                requestAnimationFrame(function() {
                    tbody.lastElementChild.scrollIntoView({ behavior: 'auto', block: 'nearest' });
                });
            }
        }
        saveLocalJournalCache('table_rows', msg.data || []);
        allNotifications = msg.notifications || new Array();
        saveLocalJournalCache('notifs', allNotifications);
        renderNotificationsWindow();
        fetchMapsFromServer(false);
        if (msg.streamState) {
            activeStream = msg.streamState;
            updateStreamUI();
        }
        if (msg.vapidPublicKey) {
            publicVapidKey = msg.vapidPublicKey;
            localStorage.setItem('msb_vapid_pub', publicVapidKey);
            subscribeToWebPush(false);
        }
        if (msg.alerts) {
            pendingAlerts = msg.alerts;
            checkAndShowAlerts(true);
        }
        if (currentUser === ADMIN_NAME) fetchAdminUsersList();
        refreshMyPermissionsFromServer();
        if (typeof loadFriendsAndRequests === 'function') loadFriendsAndRequests(true);
        if (typeof currentRoomId !== 'undefined' && currentRoomId && typeof fetchMessages === 'function') {
            fetchMessages();
        }
        return;
    }
    if (msg.type === 'new_row') {
        appendRow(msg.row);
        const curRows = loadLocalJournalCache('table_rows', new Array());
        curRows.push(msg.row);
        saveLocalJournalCache('table_rows', curRows);
        return;
    }
    if (msg.type === 'daily_archived') {
        document.getElementById('table-body').innerHTML = '';
        saveLocalJournalCache('table_rows', new Array());
        fetchArchiveFromServer(true);
        return;
    }
    if (msg.type === 'new_map') {
        fetchMapsFromServer(true);
        if (!msg.target || msg.target === 'ВСЕМ' || currentUser === ADMIN_NAME || msg.target === currentUser || msg.target === currentCallsign) {
            const box = document.getElementById('maps-section-box');
            if (box && (currentUser === ADMIN_NAME || myPermissions.maps)) box.style.display = 'block';
        }
        return;
    }
    if (msg.type === 'stream_state') {
        activeStream = msg.streamState || { active: false, url: '' };
        updateStreamUI();
        return;
    }
    if (msg.type === 'app_link_updated' && msg.url) {
        window.msbActualAppUrl = msg.url;
        window.msbActualAppSig = buildAppReleaseSig(msg.url, msg.updatedAt || Date.now());
        localStorage.setItem('msb_actual_app_url', msg.url);
        localStorage.setItem('msb_actual_app_sig', window.msbActualAppSig);
        if (typeof syncProfileAppUpdateBtnUI === 'function') syncProfileAppUpdateBtnUI();
        var adminInp = document.getElementById('msb-admin-applink-input');
        if (adminInp) adminInp.value = msg.url;
        return;
    }

    if (msg.type === 'apk_updated') {
        syncMsbActualAppLink();
        return;
    }
    if (msg.type === 'channels_updated') {
        if (typeof loadMsbChannelsFeed === 'function') loadMsbChannelsFeed();
        return;
    }

    if (msg.type === 'user_deleted' && msg.user) {
        const meLow = String(currentCallsign || currentUser || '').trim().toLowerCase();
        if (meLow && meLow === String(msg.user).trim().toLowerCase() && meLow !== 'муравей') {
            alert('⛔ Ваш аккаунт был удалён администратором.');
            logoutUser();
        }
        return;
    }

    if (msg.type === 'admin_session_reset') {
        const meLow = String(currentCallsign || currentUser || '').trim().toLowerCase();
        const myAdmTok = localStorage.getItem('msb_admin_token') || '';
        if ((meLow === 'муравей' || currentUser === ADMIN_NAME) && msg.newToken && myAdmTok !== msg.newToken) {
            logoutUser();
        }
        return;
    }

    if (msg.type === 'users_updated') {
        if (currentUser === ADMIN_NAME) fetchAdminUsersList();
        refreshMyPermissionsFromServer();
        if (typeof loadFriendsAndRequests === 'function') loadFriendsAndRequests(true);
        return;
    }

    if (msg.type === 'history_cleared') {
        document.getElementById('table-body').innerHTML = '';
        allNotifications = new Array(); allMaps = new Array(); pendingAlerts = {};
        saveLocalJournalCache('table_rows', new Array());
        saveLocalJournalCache('notifs', new Array());
        saveLocalJournalCache('maps', new Array());
        stopAlertVisuals(); renderNotificationsWindow(); renderMapsGrid();
        return;
    }
    if (msg.type === 'all_chats_cleared') {
        try {
            Object.keys(localStorage).forEach(function(k) {
                if (k.startsWith('msb_cache_room_') || k === 'msb_edge_q') {
                    localStorage.removeItem(k);
                }
            });
        } catch (e) {}
        if (typeof msbOutboxQueue !== 'undefined') msbOutboxQueue = new Array();
        if (typeof renderedMsgIds !== 'undefined') renderedMsgIds.clear();
        if (typeof lastMessagesCount !== 'undefined') lastMessagesCount = 0;
        var mDiv = document.getElementById('messages');
        if (mDiv) mDiv.innerHTML = '<div class="chat-placeholder">Все сообщения очищены администратором.</div>';
        if (typeof loadFriendsAndRequests === 'function') loadFriendsAndRequests(true);
        return;
    }

    if (msg.type === 'admin_alert') {
        if (msg.notif) {
            const exists = allNotifications.some(function(n) { return n.id === msg.notif.id; });
            if (!exists) {
                allNotifications.push(msg.notif);
                saveLocalJournalCache('notifs', allNotifications);
            }
            renderNotificationsWindow();
        }
        const queue = getAlertsQueue(msg.target);
        const alertId = msg.notif ? msg.notif.id : Date.now();
        if (!queue.some(function(a) { return a.id === alertId; })) {
            queue.push({ id: alertId, text: msg.text, sender: msg.sender || ADMIN_NAME, readList: new Array() });
        }
        pendingAlerts[msg.target] = queue;
        checkAndShowAlerts(true);
        return;
    }
    if (msg.type === 'alert_cleared') {
        handleAlertClearedMsg(msg);
    }
}
setInterval(function() {
    if (ws && ws.readyState === WebSocket.OPEN) {
        var inStreamNow = (typeof msbStreamHub !== 'undefined' && msbStreamHub.currentRoom);
        if (!inStreamNow && Date.now() - lastPongTime > 40000) {
            connectWS(true);
            return;
        }

        try {
            ws.send(JSON.stringify({
                type: 'ping',
                user: currentUser || '',
                callsign: currentCallsign || '',
                admtok: localStorage.getItem('msb_admin_token') || '',
                sestok: localStorage.getItem('msb_session_token') || '',
                hidden: document.visibilityState === 'hidden'
            }));
        } catch (e) {}
    } else if (navigator.onLine !== false) {
        connectWS(false);
    }
}, 5000);

window.addEventListener('online', function() {
    connectWS(true);
    subscribeToWebPush(false);
});

function restoreMsbActiveVisibility() {
    document.body.classList.remove('msb-app-hidden');
    var inStreamActive = (typeof msbStreamHub !== 'undefined' && msbStreamHub.currentRoom);
    if (!ws || ws.readyState !== WebSocket.OPEN || (!inStreamActive && Date.now() - lastPongTime > 20000)) {
        connectWS(true);
    } else {
        try {
            ws.send(JSON.stringify({
                type: 'ping',
                user: currentUser || '',
                callsign: currentCallsign || '',
                admtok: localStorage.getItem('msb_admin_token') || '',
                sestok: localStorage.getItem('msb_session_token') || '',
                hidden: false
            }));
        } catch (e) {}
        checkAndShowAlerts(false);

        if (typeof currentRoomId !== 'undefined' && currentRoomId && typeof fetchMessages === 'function') {
            fetchMessages();
        }
        if (typeof loadFriendsAndRequests === 'function') {
            loadFriendsAndRequests(true);
        }
    }
}

document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'hidden') {
        document.body.classList.add('msb-app-hidden');
        sendImmediateAwaySignal();
    } else {
        restoreMsbActiveVisibility();
    }
});

window.addEventListener('focus', restoreMsbActiveVisibility);
window.addEventListener('pageshow', restoreMsbActiveVisibility);
document.addEventListener('touchstart', function() {
    if (document.body.classList.contains('msb-app-hidden')) {
        restoreMsbActiveVisibility();
    }
}, { passive: true });

function sendImmediateAwaySignal() {
    if (typeof msbCall !== 'undefined' && msbCall.state !== 'idle') return;
    if (ws && ws.readyState === WebSocket.OPEN && (currentUser || currentCallsign)) {
        try {
            ws.send(JSON.stringify({
                type: 'user_away',
                user: currentUser || '',
                callsign: currentCallsign || ''
            }));
        } catch (e) {}
    }
}
window.addEventListener('pagehide', sendImmediateAwaySignal);
window.addEventListener('beforeunload', sendImmediateAwaySignal);

function handleAlertClearedMsg(msg) {
    const queue = getAlertsQueue(msg.target);
    if (msg.target === 'ВСЕМ') {
        queue.forEach(function(a) {
            if (!msg.notifId || a.id === msg.notifId) {
                if (!Array.isArray(a.readList)) a.readList = new Array();
                if (msg.who && a.readList.indexOf(msg.who) === -1) a.readList.push(msg.who);
            }
        });
        pendingAlerts[msg.target] = queue;
    } else {
        if (msg.notifId) {
            pendingAlerts[msg.target] = queue.filter(function(a) { return a.id !== msg.notifId; });
        } else {
            queue.shift();
            pendingAlerts[msg.target] = queue;
        }
        if (pendingAlerts[msg.target] && pendingAlerts[msg.target].length === 0) {
            delete pendingAlerts[msg.target];
        }
    }

    if (msg.notifId) {
        allNotifications.forEach(function(n) {
            if (n.id === msg.notifId) {
                n.read = true;
                n.readBy = msg.readBy || '';
            }
        });
    } else {
        let marked = false;
        allNotifications.forEach(function(n) {
            if (!marked && n.target === msg.target) {
                n.read = true;
                n.readBy = msg.readBy || '';
                marked = true;
            }
        });
    }
    if (!window._msbNotifDebounceTimer) {
        window._msbNotifDebounceTimer = setTimeout(function() {
            window._msbNotifDebounceTimer = null;
            saveLocalJournalCache('notifs', allNotifications);
            renderNotificationsWindow();
        }, 500);
    }

    const myName = currentCallsign || currentUser || 'Просмотр';
    if (currentAlertTarget === msg.target && (!msg.notifId || currentAlertId === msg.notifId)) {
        if (msg.target !== 'ВСЕМ' || msg.who === myName || msg.who === currentUser) {
            stopAlertVisuals();
        }
    }
    checkAndShowAlerts(false);
}
function populateTargetSelect() {
    const adminSelect = document.getElementById('admin-target');
    const miniSelect = document.getElementById('mini-notif-target');
    const mapSelect = document.getElementById('map-target-select');
    const onlyFriends = myMessengerFriends.filter(function(f) { return f && !f.isGroup; });
    const sigParts = Array.of(currentUser || '');
    onlyFriends.forEach(function(f) {
        sigParts.push(f.name + ':' + (f.online ? '1' : '0') + ':' + (f.unit || ''));
    });
    const newSig = sigParts.join('|');
    if (newSig !== lastTargetOptionsSig) {
        lastTargetOptionsSig = newSig;
        Array.of(adminSelect, miniSelect).forEach(function(sel) {
            if (!sel) return;
            const prevVal = sel.value;
            sel.innerHTML = '';
            let optAll = document.createElement('option');
            optAll.value = "ВСЕМ";
            optAll.innerText = "📢 ВСЕМ";
            sel.appendChild(optAll);
            onlyFriends.forEach(function(f) {
                let opt = document.createElement('option');
                opt.value = f.name;
                opt.innerText = (f.online ? "🟢 " : "⚫ ") + f.name + (f.unit ? " (" + f.unit + ")" : "");
                sel.appendChild(opt);
            });
            if (prevVal && Array.from(sel.options).some(function(o) { return o.value === prevVal; })) {
                sel.value = prevVal;
            }
        });
    }
    if (mapSelect && mapSelect.options.length === 0) {
        mapSelect.innerHTML = '<option value="ВСЕМ">📢 ВСЕМ</option>';
        USERS_CONFIG.forEach(function(u) {
            if (u.name !== currentUser) {
                let opt = document.createElement('option');
                opt.value = u.name;
                opt.innerText = u.name;
                mapSelect.appendChild(opt);
            }
        });
    }
}

function applyPermissionsUI() {
    const isAdmin = (currentUser === ADMIN_NAME);
    const canRow = isAdmin || (myPermissions && myPermissions.row);
    const canStream = isAdmin || (myPermissions && myPermissions.stream);
    const canMaps = isAdmin || (myPermissions && myPermissions.maps);
    const canArchive = isAdmin || (myPermissions && myPermissions.archive);
    const canTable = isAdmin || (myPermissions && myPermissions.table);

    const gridEl = document.getElementById('dynamic-inputs');
    if (gridEl) gridEl.style.display = canRow ? 'grid' : 'none';

    document.querySelectorAll('.send-btn, #submit-row-btn, #send-row-btn, button[onclick*="submitRow"]').forEach(function(btn) {
        btn.style.display = canRow ? 'block' : 'none';
    });

    document.querySelectorAll('button').forEach(function(btn) {
        if (btn.innerText && btn.innerText.includes('ЗАПИСАТЬ В ЖУРНАЛ')) {
            btn.style.display = canRow ? 'block' : 'none';
        }
    });

    const streamBtn = document.getElementById('stream-main-btn');
    const mapsBtn = document.getElementById('maps-main-btn');
    const archBtn = document.querySelector('.archive-main-btn');
    const notifArchBtn = document.getElementById('notif-archive-btn');
    const tableSection = document.getElementById('journal-table-section');

    if (streamBtn) streamBtn.style.display = canStream ? 'block' : 'none';
    if (mapsBtn) mapsBtn.style.display = canMaps ? 'block' : 'none';
    if (archBtn) archBtn.style.display = canArchive ? 'block' : 'none';
    if (notifArchBtn) notifArchBtn.style.display = canArchive ? 'inline-block' : 'none';
    if (tableSection) tableSection.style.display = canTable ? 'block' : 'none';
}

function applyUserUI() {
    document.getElementById('login-overlay').style.display = 'none';
    document.getElementById('input-panel').style.display = 'block';
    document.getElementById('my-name').innerText = currentUser;
    document.getElementById('my-name').style.color = userColor;
    const badge = document.getElementById('my-callsign-badge');
    if (badge) badge.innerText = currentCallsign ? ('[' + currentCallsign + ']') : '';
    const az = document.getElementById('admin-zone');
    if (az) az.style.display = 'none';
    const miniBar = document.getElementById('mini-notif-reply-bar');
    if (miniBar) miniBar.style.display = 'flex';
    lastTargetOptionsSig = "";
    applyPermissionsUI();
    populateTargetSelect();
    renderNotificationsWindow();
    renderMapsGrid();
    updateStreamUI();
    if (currentUser === ADMIN_NAME) {
        document.getElementById('admin-maps-upload').style.display = 'block';
        document.getElementById('admin-users-btn').style.display = 'inline-block';
        fetchAdminUsersList();
    } else {
        document.getElementById('admin-stream-box').style.display = 'none';
        document.getElementById('admin-maps-upload').style.display = 'none';
        document.getElementById('admin-users-btn').style.display = 'none';
    }
    if (typeof syncMessengerAuth === 'function') syncMessengerAuth();
    if (typeof checkPinOnAppEntry === 'function') {
        checkPinOnAppEntry();
    } else {
        openFriendsListDirectly();
    }
}

function openFriendsListDirectly() {
    setTimeout(function() {
        if (typeof openMessengerWindow === 'function') {
            openMessengerWindow();
        }
        var sb = document.getElementById('app-sidebar');
        if (sb) {
            sb.classList.remove('hidden');
        }
    }, 50);
}



function initApp() {
    runSplash();
    hideAuthMessages();
    const savedTheme = localStorage.getItem('msb_app_theme') || 'military';
    setAppTheme(savedTheme, true);
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
        document.querySelectorAll('.pwa-install-btn').forEach(function(btn) { btn.style.display = 'none'; });
    }
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(function(regs) {
            regs.forEach(function(r) { r.unregister(); });
        }).catch(function() {});
    }

    document.body.addEventListener('click', function firstTouch() {
        unlockMobileFeatures();
        subscribeToWebPush(false);
        document.body.removeEventListener('click', firstTouch);
    }, { once: true });

    const loginSelect = document.getElementById('login-select');
    const regSelect = document.getElementById('reg-unit-select');
    const loginCallsignInp = document.getElementById('login-callsign');
    const loginOverlayEl = document.getElementById('login-overlay');
    const regModalEl = document.getElementById('register-modal');

    if (loginSelect) {
        loginSelect.style.display = 'none';
        const prevLbl = loginSelect.previousElementSibling;
        if (prevLbl && prevLbl.tagName === 'LABEL') prevLbl.style.display = 'none';
    }
    if (loginCallsignInp) {
        loginCallsignInp.placeholder = 'Введите ваш позывной или ник...';
    }
    if (loginOverlayEl) {
        loginOverlayEl.querySelectorAll('label').forEach(function(lbl) {
            if ((lbl.textContent || '').toLowerCase().indexOf('подразделен') !== -1) {
                lbl.style.display = 'none';
            }
        });
        loginOverlayEl.querySelectorAll('button').forEach(function(btn) {
            if ((btn.textContent || '').toUpperCase().indexOf('РЕГИСТРАЦИЯ ПОЗЫВНОГО') !== -1) {
                btn.textContent = 'РЕГИСТРАЦИЯ';
            }
        });
    }
    if (regModalEl) {
        regModalEl.querySelectorAll('button').forEach(function(btn) {
            if ((btn.textContent || '').toUpperCase().indexOf('ОТПРАВИТЬ ЗАЯВКУ АДМИНУ') !== -1) {
                btn.textContent = 'ОТПРАВИТЬ ЗАЯВКУ В МСБ';
            }
        });
    }
    if (regSelect) {
        regSelect.innerHTML = '';
        Array.of('Батальон 1', 'Батальон 2', 'Батальон 3', 'Полк БПС', 'Гражданские/Дом').forEach(function(grpName) {
            let optG = document.createElement('option');
            optG.value = grpName;
            optG.innerText = grpName;
            regSelect.appendChild(optG);
        });
        regSelect.onchange = handleRegMainGroupChange;
        handleRegMainGroupChange();
    }

    const headerRow = document.getElementById('table-headers');
    const archHeaderRow = document.getElementById('archive-table-headers');
    const inputContainer = document.getElementById('dynamic-inputs');
    headerRow.innerHTML = '<th style="width: 130px;">🕒 Время</th><th style="width: 110px;">👤 Кто</th>';
    if (archHeaderRow) archHeaderRow.innerHTML = '<th style="width: 130px;">🕒 Время</th><th style="width: 110px;">👤 Кто</th>';
    inputContainer.innerHTML = '';
    const inputsFrag = document.createDocumentFragment();
    COLUMNS_CONFIG.forEach(function(col, index) {
        let th = document.createElement('th');
        th.innerText = col.label;
        headerRow.appendChild(th);
        if (archHeaderRow) {
            let thA = document.createElement('th');
            thA.innerText = col.label;
            archHeaderRow.appendChild(thA);
        }
        let div = document.createElement('div');
        div.className = 'field-group';
        let inputHtml = '';
        if (col.options && col.options.length > 0) {
            let opts = col.options.map(function(o) { return '<option>' + o + '</option>'; }).join('');
            inputHtml = '<select id="in-' + index + '"><option value="" disabled selected>-</option>' + opts + '</select>';
        } else if (col.digitsOnly) {
            inputHtml = '<input type="text" id="in-' + index + '" placeholder="Цифры, дробь, слэш..." oninput="this.value = this.value.replace(/[^0-9.,\\/\\\\]/g, \'\')">';
        } else {
            inputHtml = '<input type="text" id="in-' + index + '" placeholder="...">';
        }
        div.innerHTML = '<label>' + col.label + '</label>' + inputHtml;
        inputsFrag.appendChild(div);
    });
    inputContainer.appendChild(inputsFrag);

    const cachedRows = loadLocalJournalCache('table_rows', new Array());
    if (Array.isArray(cachedRows) && cachedRows.length > 0) {
        const tbody = document.getElementById('table-body');
        tbody.innerHTML = '';
        const rFrag = document.createDocumentFragment();
        cachedRows.forEach(function(r) { appendRowToContainer(rFrag, r, false); });
        tbody.appendChild(rFrag);
    }
    const cachedNotifs = loadLocalJournalCache('notifs', new Array());
    if (Array.isArray(cachedNotifs) && cachedNotifs.length > 0) {
        allNotifications = cachedNotifs;
    }

    const savedUser = localStorage.getItem('journal_user');
    const savedCall = localStorage.getItem('journal_callsign');
    const savedColor = localStorage.getItem('journal_color');
    const savedPerms = loadLocalJournalCache('my_perms', null);
    if (savedPerms) myPermissions = savedPerms;
    if (savedUser) {
        currentUser = savedUser;
        currentCallsign = savedCall || savedUser;
        userColor = savedColor || '#fff';
        if (window.MsbDesktop && typeof window.MsbDesktop.setUser === 'function') {
            try { window.MsbDesktop.setUser(currentCallsign || currentUser); } catch (e) {}
        }
        applyUserUI();
    }
    fetchMapsFromServer(false);
    connectWS(false);
if (
    window.MsbNative &&
    typeof window.MsbNative.setIdentity === 'function'
) {
    window.MsbNative.setIdentity(
        currentUser || '',
        currentCallsign || '',
        API_ORIGIN
    );
}

    if (typeof initNativeFcmPush === 'function') {
        initNativeFcmPush();
    }
}


function hideAuthMessages() {
    const err = document.getElementById('login-error');
    if (err) err.style.display = 'none';
}

function handleRegMainGroupChange() {
    const regSelect = document.getElementById('reg-unit-select');
    let subSelect = document.getElementById('reg-sub-unit-select');
    const callsignInp = document.getElementById('reg-callsign');
    if (!regSelect) return;

    if (!subSelect) {
        subSelect = document.createElement('select');
        subSelect.id = 'reg-sub-unit-select';
        subSelect.style.marginTop = '8px';
        regSelect.insertAdjacentElement('afterend', subSelect);
    }

    if (subSelect.options.length === 0) {
        USERS_CONFIG.forEach(function(u) {
            if (u.name !== ADMIN_NAME) {
                const o = document.createElement('option');
                o.value = u.name;
                o.innerText = u.name;
                subSelect.appendChild(o);
            }
        });
        subSelect.addEventListener('change', toggleRegBplaPinField);
    }

    const mainVal = regSelect.value;
    const isBat1 = (mainVal === 'Батальон 1');
    const isCivil = (mainVal === 'Гражданские/Дом');

    subSelect.style.display = isBat1 ? 'block' : 'none';
    if (callsignInp) {
        callsignInp.placeholder = isCivil ? 'Придумайте свой ник...' : 'Придумайте свой позывной...';
    }
    toggleRegBplaPinField();
}
window.handleRegMainGroupChange = handleRegMainGroupChange;

function getSelectedRegUnitValue() {
    const mainSel = document.getElementById('reg-unit-select');
    const subSel = document.getElementById('reg-sub-unit-select');
    if (!mainSel) return '';
    if (mainSel.value === 'Батальон 1' && subSel && subSel.value) {
        return subSel.value;
    }
    return mainSel.value;
}

function ensureRegBplaPinInput() {
    const unitSel = document.getElementById('reg-unit-select');
    const passInp = document.getElementById('reg-pass');
    if (!unitSel || !passInp) return null;

    if (!unitSel.getAttribute('data-bpla-bound')) {
        unitSel.setAttribute('data-bpla-bound', '1');
        unitSel.addEventListener('change', handleRegMainGroupChange);
    }

    let pinInp = document.getElementById('reg-bpla-pin');
    if (!pinInp) {
        pinInp = document.createElement('input');
        pinInp.type = 'text';
        pinInp.id = 'reg-bpla-pin';
        pinInp.setAttribute('inputmode', 'numeric');
        pinInp.maxLength = 4;
        pinInp.placeholder = '🔐 ПИН БПЛА для трансляций (4 цифры)...';
        pinInp.style.display = 'none';
        pinInp.oninput = function() {
            this.value = this.value.replace(/\D/g, '').slice(0, 4);
        };
        passInp.insertAdjacentElement('afterend', pinInp);
    }
    return pinInp;
}

function toggleRegBplaPinField() {
    const pinInp = ensureRegBplaPinInput();
    const effectiveUnit = getSelectedRegUnitValue();
    if (!pinInp) return;
    const isBpla = String(effectiveUnit || '').trim().toUpperCase() === 'БПЛА';
    pinInp.style.display = isBpla ? 'block' : 'none';
    if (!isBpla) pinInp.value = '';
}
window.toggleRegBplaPinField = toggleRegBplaPinField;

function openRegisterModal() {
    document.getElementById('register-modal').style.display = 'flex';
    document.getElementById('reg-status-msg').style.display = 'none';
    handleRegMainGroupChange();
}

function closeRegisterModal() {
    document.getElementById('register-modal').style.display = 'none';
}

function submitRegistration() {
    const unit = getSelectedRegUnitValue();
    const isCivil = (unit === 'Гражданские/Дом');
    const callsign = document.getElementById('reg-callsign').value.trim();
    const password = document.getElementById('reg-pass').value.trim();
    const bplaPinInp = document.getElementById('reg-bpla-pin');
    const bplaPin = bplaPinInp ? bplaPinInp.value.trim() : '';
    const isBpla = String(unit || '').trim().toUpperCase() === 'БПЛА';
    const msgEl = document.getElementById('reg-status-msg');
    if (!unit || !callsign || !password) {
        msgEl.style.color = '#ef4444';
        msgEl.innerText = isCivil ? '❌ Заполните ник и пароль!' : '❌ Заполните позывной и пароль!';
        msgEl.style.display = 'block';
        return;
    }
    if (isBpla && !/^\d{4}$/.test(bplaPin)) {
        msgEl.style.color = '#ef4444';
        msgEl.innerText = '❌ Для подразделения БПЛА укажите 4-значный ПИН трансляций!';
        msgEl.style.display = 'block';
        return;
    }
    fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unit: unit, username: callsign, password: password, streamPin: bplaPin })
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
        msgEl.style.display = 'block';
        if (data.success) {
            msgEl.style.color = '#4ade80';
            msgEl.innerText = '✅ Заявка отправлена в МСБ! Ожидайте одобрения,нажмите (Отмена),попробуйте ввести ваш позывной или ник через 2-5 минут';
            document.getElementById('reg-callsign').value = '';
            document.getElementById('reg-pass').value = '';
            if (bplaPinInp) bplaPinInp.value = '';
        } else {
            msgEl.style.color = '#ef4444';
            msgEl.innerText = '❌ ' + (data.message || 'Ошибка регистрации');
        }
    });
}

function refreshMyPermissionsFromServer() {
    if (!currentCallsign) return;
    var admTok = encodeURIComponent(localStorage.getItem('msb_admin_token') || '');
    fetch('/api/user/me?noav=1&user=' + encodeURIComponent(currentCallsign) + '&admtok=' + admTok + '&t=' + Date.now())
        .then(function(r) { return r.json(); })
        .then(function(data) {
            if (data && data.deleted) {
                if (IS_LOCAL_APK && API_ORIGIN !== AMVERA_ORIGIN) {
                    window.setMsbActiveRoute(AMVERA_ORIGIN);
                    return;
                }
                if (String(currentCallsign).trim().toLowerCase() === 'муравей') {
                    alert('⛔ Сессия администратора сброшена. Войдите с новым паролем.');
                } else {
                    alert('⛔ Ваш аккаунт был удалён администратором.');
                }
                logoutUser();
                return;
            }
            if (data && data.permissions) {
                myPermissions = data.permissions;
                saveLocalJournalCache('my_perms', myPermissions);
                applyPermissionsUI();
            }
        }).catch(function() {});
}

function attemptLogin() {
    unlockMobileFeatures();
    const callsignInput = document.getElementById('login-callsign').value.trim();
    const pass = document.getElementById('login-pass').value.trim();
    const errEl = document.getElementById('login-error');

    if (!callsignInput || !pass) {
        errEl.innerText = '❌ Введите ваш позывной (или ник) и пароль!';
        errEl.style.display = 'block';
        return;
    }
    const loginOverlay = document.getElementById('login-overlay');
    if (loginOverlay) loginOverlay.style.pointerEvents = 'auto';

    fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: callsignInput, password: pass })
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
        if (data.success) {
            if (data.adminToken) localStorage.setItem('msb_admin_token', data.adminToken);
            else localStorage.removeItem('msb_admin_token');
            if (data.sessionToken) localStorage.setItem('msb_session_token', data.sessionToken);
            else localStorage.removeItem('msb_session_token');
            const realUnit = (data.unit === 'АДМИН') ? ADMIN_NAME : (data.unit || 'МСБ-55115');
            const foundCfg = USERS_CONFIG.find(function(u) { return u.name === realUnit; });
            const resolvedColor = foundCfg
                ? foundCfg.color
                : (realUnit === 'Гражданские/Дом' ? '#38bdf8' : '#22c55e');
            myPermissions = data.permissions || { row: false, stream: false, maps: false, archive: false, table: false };
            saveLocalJournalCache('my_perms', myPermissions);
            completeLoginSuccess(realUnit, data.username || callsignInput, resolvedColor);
        } else {
            errEl.innerText = '❌ ' + (data.message || 'Неверный пароль или позывной не одобрен');
            errEl.style.display = 'block';
        }
    }).catch(function() {
        errEl.innerText = '❌ Ошибка связи с сервером';
        errEl.style.display = 'block';
    });
}

function completeLoginSuccess(unitName, callsign, color) {
    hideAuthMessages();
    currentUser = unitName;
    currentCallsign = callsign || unitName;
    userColor = color;
    localStorage.setItem('journal_user', currentUser);
    localStorage.setItem('journal_callsign', currentCallsign);
    localStorage.setItem('journal_color', userColor);
    localStorage.setItem('chat_username', currentCallsign);
    applyUserUI();
    refreshMyPermissionsFromServer();
    subscribeToWebPush(false);
    checkAndShowAlerts(false);

    if (ws && ws.readyState === WebSocket.OPEN) {
        try {
            ws.send(JSON.stringify({
                type: 'ping',
                user: currentUser || '',
                callsign: currentCallsign || '',
                admtok: localStorage.getItem('msb_admin_token') || '',
                sestok: localStorage.getItem('msb_session_token') || ''
            }));
        } catch (e) {}
    }
if (
    window.MsbNative &&
    typeof window.MsbNative.setIdentity === 'function'
) {
    window.MsbNative.setIdentity(
        currentUser || '',
        currentCallsign || '',
        API_ORIGIN
    );
}

    if (typeof sendFcmTokenToServer === 'function') sendFcmTokenToServer();
    if (typeof checkPinOnAppEntry === 'function') checkPinOnAppEntry();
}




function openAdminUsersModal() {
    if (currentUser !== ADMIN_NAME) return;
    document.getElementById('admin-users-modal').style.display = 'flex';
    fetchAdminUsersList();
}

function closeAdminUsersModal() {
    document.getElementById('admin-users-modal').style.display = 'none';
}

function escapeJsSingleQuote(str) {
    return String(str || '')
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/"/g, '&quot;');
}

function renderPermCheckboxes(u) {
    const p = u.permissions || { row: false, stream: false, maps: false, archive: false, table: false };
    const k = escapeJsSingleQuote(u.key);
    return '<div class="perm-grid">' +
        '<label class="perm-chip"><input type="checkbox" ' + (p.row ? 'checked' : '') + ' onchange="toggleUserPerm(\'' + k + '\', \'row\', this.checked)"> 📤 Запись</label>' +
        '<label class="perm-chip"><input type="checkbox" ' + (p.table ? 'checked' : '') + ' onchange="toggleUserPerm(\'' + k + '\', \'table\', this.checked)"> 📊 Таблица</label>' +
        '<label class="perm-chip"><input type="checkbox" ' + (p.stream ? 'checked' : '') + ' onchange="toggleUserPerm(\'' + k + '\', \'stream\', this.checked)"> 🎥 Стрим</label>' +
        '<label class="perm-chip"><input type="checkbox" ' + (p.maps ? 'checked' : '') + ' onchange="toggleUserPerm(\'' + k + '\', \'maps\', this.checked)"> 🗺️ Карта</label>' +
        '<label class="perm-chip"><input type="checkbox" ' + (p.archive ? 'checked' : '') + ' onchange="toggleUserPerm(\'' + k + '\', \'archive\', this.checked)"> 🗂️ Архив</label></div>';
}

function fetchAdminUsersList() {
    if (currentUser !== ADMIN_NAME) return;
    fetch('/api/admin/users?t=' + Date.now()).then(function(r) {
        if (r.status === 403) {
            alert('⛔ Сессия администратора истекла. Перезайдите в аккаунт.');
            logoutUser();
            return null;
        }
        return r.json();
    }).then(function(data) {
        if (!data) return;
        const pBox = document.getElementById('admin-pending-list');
        const aBox = document.getElementById('admin-approved-list');
        const badge = document.getElementById('pending-count-badge');
        if (!pBox || !aBox) return;
        pBox.innerHTML = '';
        aBox.innerHTML = '';
        const pending = data.pending || new Array();
        const approved = data.approved || new Array();
        const resets = data.pinResets || new Array();
        const totalActionCount = pending.length + resets.length;
        if (badge) {
            badge.style.display = totalActionCount > 0 ? 'inline-block' : 'none';
            badge.innerText = totalActionCount;
        }
        if (pending.length === 0 && resets.length === 0) {
            pBox.innerHTML = '<div style="color:#64748b;">Нет новых заявок</div>';
        }
        resets.forEach(function(r) {
            const safeKey = escapeJsSingleQuote(r.key);
            const rCard = document.createElement('div');
            rCard.className = 'user-row-card';
            rCard.style.borderColor = '#facc15';
            const ansBlock = r.userAnswer
                ? ('<div>Ответ бойца: <b style="color:#4ade80;">' + escapeJournalHtml(r.userAnswer) + '</b></div>')
                : '<div style="color:#94a3b8;">⏳ Ожидаем, пока боец введёт ответ на вопрос...</div>';
            rCard.innerHTML =
                '<div style="flex:1;">' +
                    '<div style="color:#facc15; font-weight:bold;">🔐 ЗАБЫТ ПИН-КОД: ' + escapeJournalHtml(r.username) + ' (' + escapeJournalHtml(r.unit) + ')</div>' +
                    '<div>Контрольный вопрос: <i>' + escapeJournalHtml(r.question) + '</i></div>' +
                    ansBlock +
                '</div>' +
                '<button class="lb-btn" style="background:#22c55e;" onclick="adminUserAction(\'' + safeKey + '\', \'approve_pin_reset\')">🔓 Подтвердить и сбросить ПИН</button>';
            pBox.appendChild(rCard);
        });
        pending.forEach(function(u) {
            const safeKey = escapeJsSingleQuote(u.key);
            const row = document.createElement('div');
            row.className = 'user-row-card';
            row.innerHTML = '<div style="flex:1;"><div><b>Позывной:</b> <span style="color:#38bdf8;">' + escapeJournalHtml(u.username) + '</span> | <b>Подр.:</b> ' + escapeJournalHtml(u.unit) + '</div>' + renderPermCheckboxes(u) + '</div>' +
                '<div style="display:flex; gap:6px;"><button class="lb-btn" style="background:#22c55e;" onclick="adminUserAction(\'' + safeKey + '\', \'approve\')">✅ Одобрить</button><button class="lb-btn" style="background:#ef4444;" onclick="adminUserAction(\'' + safeKey + '\', \'delete\')">❌ Отклонить</button></div>';
            pBox.appendChild(row);
        });
        if (approved.length === 0) aBox.innerHTML = '<div style="color:#64748b;">Пока нет пользователей</div>';
        approved.forEach(function(u) {
            const safeKey = escapeJsSingleQuote(u.key);
            const bplaPinBadge = u.streamPin
                ? (' | 🎥 ПИН БПЛА: <code style="color:#38bdf8; font-weight:bold;">' + escapeJournalHtml(u.streamPin) + '</code>')
                : '';
            const pinBadge = (u.pinCode
                ? (' | 🔐 ПИН: <code style="color:#facc15; font-weight:bold;">' + escapeJournalHtml(u.pinCode) + '</code> (Вопрос: <i>' + escapeJournalHtml(u.pinQuestion || '-') + '</i>)')
                : ' | <span style="color:#64748b;">ПИН не задан</span>') + bplaPinBadge;
            const row = document.createElement('div');
            row.className = 'user-row-card';
            row.innerHTML = '<div style="flex:1;"><div><b>' + escapeJournalHtml(u.username) + '</b> (' + escapeJournalHtml(u.unit) + ')' + pinBadge + '</div>' + renderPermCheckboxes(u) + '</div><button class="lb-btn" style="background:#ef4444; padding:5px 10px;" onclick="adminUserAction(\'' + safeKey + '\', \'delete\')">🗑️ Удалить</button>';
            aBox.appendChild(row);
        });
    }).catch(function() {});
}


function toggleUserPerm(userKey, permName, val) {
    fetch('/api/admin/users/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: userKey, action: 'set_perm', permName: permName, permVal: val })
    });
}

function adminUserAction(userKey, action) {
    fetch('/api/admin/users/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: userKey, action: action })
    }).then(function(r) {
        if (!r.ok) {
            alert('❌ Ошибка сервера (' + r.status + '). Перезайдите в аккаунт администратора.');
            return null;
        }
        return r.json();
    }).then(function(res) {
        if (res && res.ok === false) {
            alert('❌ ' + (res.message || 'Не удалось выполнить действие'));
        }
        fetchAdminUsersList();
    }).catch(function() {
        alert('❌ Ошибка связи с сервером');
    });
}


function logoutUser() {
    if (window.MsbDesktop && typeof window.MsbDesktop.setUser === 'function') {
        try { window.MsbDesktop.setUser(''); } catch (e) {}
    }
    if (typeof ws !== 'undefined' && ws && ws.readyState === WebSocket.OPEN) {
        try { ws.send(JSON.stringify({ type: 'user_logout' })); } catch (e) {}
    }
    if (typeof closeWorkNewWindow === 'function') closeWorkNewWindow();
    if (typeof closeMessengerWindow === 'function') closeMessengerWindow();
    const tok = localStorage.getItem('msb_fcm_token');
    if (tok) {
        fetch('/api/fcm/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user: 'ГОСТЬ', callsign: '', token: tok })
        }).catch(function() {});
    }
    try {
        Object.keys(localStorage).forEach(function(k) {
            if (k.startsWith('msb_cache_friends_') || k.startsWith('msb_cache_room_') || k === 'msb_edge_q') {
                localStorage.removeItem(k);
            }
        });
    } catch (e) {}
    localStorage.removeItem('journal_user');
    localStorage.removeItem('journal_callsign');
    localStorage.removeItem('journal_color');
    localStorage.removeItem('chat_username');
    localStorage.removeItem('msb_jcache_my_perms');
    localStorage.removeItem('msb_admin_token');
    localStorage.removeItem('msb_session_token');
    setTimeout(function() { location.reload(); }, 150);
}

function sendAdminAlert() {
    if (!currentUser) return;
    const target = document.getElementById('admin-target').value;
    const msg = document.getElementById('admin-msg').value.trim();
    if (!target || !msg) return alert("Заполните получателя и текст!");
    const senderLabel = (currentCallsign && currentCallsign !== currentUser) ? (currentUser + ' (' + currentCallsign + ')') : currentUser;
    ws.send(JSON.stringify({ type: 'admin_alert', sender: senderLabel, color: userColor, time: getStaticDateTime(), target: target, text: msg }));
    document.getElementById('admin-msg').value = '';
}

function sendMiniNotification() {
    if (!currentUser) return alert("Войдите в систему!");
    const target = document.getElementById('mini-notif-target').value;
    const input = document.getElementById('mini-notif-input');
    const msg = input.value.trim();
    if (!target || !msg) return;
    const senderLabel = (currentCallsign && currentCallsign !== currentUser) ? (currentUser + ' (' + currentCallsign + ')') : currentUser;
    ws.send(JSON.stringify({ type: 'admin_alert', sender: senderLabel, color: userColor, time: getStaticDateTime(), target: target, text: msg }));
    input.value = '';
}

function clearHistoryAdmin() {
    if (currentUser === ADMIN_NAME && confirm("⚠️ Очистить текущий журнал событий у всех?")) {
        ws.send(JSON.stringify({ type: 'clear_history' }));
    }
}

function createCleanBigAvatarIcon(senderName, themeName, callback) {
    const meta = getMsbThemeMeta(themeName);
    const palettes = {
        military: { bg1: '#102a1a', bg2: '#06120b', text: '#4ade80' },
        rocket:   { bg1: '#2e140d', bg2: '#120704', text: '#fb923c' },
        cosmic:   { bg1: '#1c1242', bg2: '#090618', text: '#c084fc' },
        neon:     { bg1: '#2e0836', bg2: '#090314', text: '#f472b6' },
        ocean:    { bg1: '#082f49', bg2: '#021322', text: '#22d3ee' },
        sunset:   { bg1: '#3b1506', bg2: '#140602', text: '#fbbf24' }
    };
    const pal = palettes[meta.id] || palettes.military;
    const size = 576;

    const cleanKey = String(senderName || '').replace(/^👥\s*/, '').trim().toLowerCase();
    const cachedAv = (typeof getCachedUserAvatar === 'function') ? getCachedUserAvatar(cleanKey, '') : '';

    const renderCanvas = function(imgObj) {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        if (imgObj) {
            const minSide = Math.min(imgObj.width, imgObj.height);
            const sx = (imgObj.width - minSide) / 2;
            const sy = (imgObj.height - minSide) / 2;
            ctx.drawImage(imgObj, sx, sy, minSide, minSide, 0, 0, size, size);
        } else {
            const grad = ctx.createLinearGradient(0, 0, size, size);
            grad.addColorStop(0, pal.bg1);
            grad.addColorStop(1, pal.bg2);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, size, size);

            ctx.fillStyle = pal.text;
            ctx.font = '900 180px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const initials = (cleanKey || 'МСБ').substring(0, 2).toUpperCase();
            ctx.fillText(initials, size / 2, size / 2);
        }
        callback(canvas.toDataURL('image/png'));
    };

    if (cachedAv) {
        const img = new Image();
        img.onload = function() { renderCanvas(img); };
        img.onerror = function() { renderCanvas(null); };
        img.src = cachedAv;
    } else {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = function() { renderCanvas(img); };
        img.onerror = function() { renderCanvas(null); };
        img.src = API_ORIGIN + '/api/avatar-img/' + encodeURIComponent(cleanKey) + '.jpg?v=' + Date.now();
    }
}

const shownSystemNotifIds = new Set();

function sendLocalNotification(target, text, sender, notifId) {
    const dedupKey = notifId ? String(notifId) : (String(sender) + '|' + String(text));
    if (shownSystemNotifIds.has(dedupKey)) return;
    shownSystemNotifIds.add(dedupKey);
    if (shownSystemNotifIds.size > 300) {
        const firstKey = shownSystemNotifIds.values().next().value;
        shownSystemNotifIds.delete(firstKey);
    }

    if (window.MsbNative && typeof window.MsbNative.notify === 'function') {
        if (document.visibilityState === 'visible') return;
    }



    const rawFrom = String(sender || 'АДМИН').trim();
    let unitStr = '';
    let callStr = rawFrom;
    const m = rawFrom.match(/^(.+?)\s*\((.+?)\)$/);
    if (m) {
        unitStr = m.at(1).trim();
        callStr = m.at(2).trim();
    } else if (Array.isArray(myMessengerFriends)) {
        const fr = myMessengerFriends.find(function(f) {
            return f && !f.isGroup && String(f.name || '').toLowerCase() === rawFrom.toLowerCase();
        });
        if (fr && fr.unit) unitStr = fr.unit;
    }
    const title = (unitStr && unitStr.toLowerCase() !== callStr.toLowerCase())
        ? (unitStr + ' • ' + callStr)
        : callStr;
    const body = String(text || '').replace(/^💬\s*Мессенджер:\s*/i, '');
    const meta = getMsbThemeMeta();

    if (window.MsbNative && typeof window.MsbNative.notify === 'function') {
        return;
    }

    if (window.MsbDesktop && typeof window.MsbDesktop.notify === 'function') {
        try {
            window.MsbDesktop.notify(title, body, String(notifId || dedupKey));
            return;
        } catch (e) {}
    }

    if ('serviceWorker' in navigator) {

        createCleanBigAvatarIcon(callStr, meta.id, function(bigAvatarDataUrl) {
            navigator.serviceWorker.ready.then(function(reg) {
                reg.showNotification(title, {
                    body: body,
                    icon: bigAvatarDataUrl || '/icon-192.png',
                    badge: '/icon-192.png',
                    vibrate: Array.of(800, 200, 800, 200, 1000),
                    silent: false,
                    requireInteraction: true,
                    renotify: false,
                    tag: 'msb-alert-' + (notifId || dedupKey)
                }).catch(function() {});
            });
        });
    }
}





function isUnreadForMe(a) {
    const myCall = String(currentCallsign || '').trim().toLowerCase();
    const myUnit = String(currentUser || '').trim().toLowerCase();
    const sLow = String(a.sender || '').trim().toLowerCase();
    if (myCall && (sLow === myCall || sLow.indexOf('(' + myCall + ')') !== -1)) return false;
    if (!myCall && myUnit && sLow === myUnit) return false;
    if (Array.isArray(a.readList)) {
        const alreadyRead = a.readList.some(function(r) {
            const rLow = String(r || '').trim().toLowerCase();
            return (myCall && rLow === myCall) || (myUnit && rLow === myUnit);
        });
        if (alreadyRead) return false;
    }
    return true;
}

function checkAndShowAlerts(isNew) {
    if (document.getElementById('alert-modal').style.display === 'flex' && !isNew) return;
    let targetToShow = null;
    let alertObj = null;
    if (currentCallsign) {
        const q = getAlertsQueue(currentCallsign).filter(isUnreadForMe);
        if (q.length > 0) { targetToShow = currentCallsign; alertObj = q.at(0); }
    }
    if (!targetToShow && currentUser) {
        const q = getAlertsQueue(currentUser).filter(isUnreadForMe);
        if (q.length > 0) { targetToShow = currentUser; alertObj = q.at(0); }
    }
    if (!targetToShow) {
        const q = getAlertsQueue("ВСЕМ").filter(isUnreadForMe);
        if (q.length > 0) { targetToShow = "ВСЕМ"; alertObj = q.at(0); }
    }
    if (targetToShow && alertObj) {
        showAlert(targetToShow, alertObj.text, alertObj.sender, alertObj.id, isNew);
    }
}

const dismissedAlertIds = new Set(
    JSON.parse(localStorage.getItem('msb_dismissed_alerts') || '[]')
);

function markAlertDismissedLocally(notifId, text, sender) {
    const key = notifId ? String(notifId) : (String(sender) + '|' + String(text));
    dismissedAlertIds.add(key);
    const arr = Array.from(dismissedAlertIds).slice(-200);
    localStorage.setItem('msb_dismissed_alerts', JSON.stringify(arr));
}

function isAlertDismissedLocally(notifId, text, sender) {
    const key = notifId ? String(notifId) : (String(sender) + '|' + String(text));
    return dismissedAlertIds.has(key);
}
function showAlert(target, text, sender, notifId, isNew) {
    if (isAlertDismissedLocally(notifId, text, sender)) {
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
                type: 'clear_alert',
                target: target,
                notifId: notifId,
                readBy: currentCallsign || currentUser || 'Просмотр'
            }));
        }
        return;
    }

    const updModal = document.getElementById('server-update-modal');
    if (updModal && updModal.style.display === 'flex') return;

    const msgModal = document.getElementById('messenger-modal');
    const txtStr = String(text || '');
    const isChatAlert = txtStr.indexOf('👥') === 0 || txtStr.indexOf('💬') === 0 || txtStr.indexOf('🎙️') === 0 || txtStr.indexOf('🎥') === 0 || txtStr.indexOf('📎') === 0 || txtStr.indexOf('🎬') === 0;
    if (msgModal && msgModal.style.display === 'flex' && isChatAlert) {
        if (isNew && !window.MsbNative) {
            playSoundById('nice1', true);
        }
        markAlertDismissedLocally(notifId, text, sender);
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
                type: 'clear_alert',
                target: target,
                notifId: notifId,
                readBy: currentCallsign || currentUser || 'Просмотр',
                readTime: new Date().toLocaleTimeString().slice(0, 5)
            }));
        }
        return;
    }

    const modal = document.getElementById('alert-modal');
    if (modal) modal.style.display = 'none';
    stopAlertVisuals();

    if (isNew || document.visibilityState === 'hidden') {
        if (!window.MsbNative || document.visibilityState === 'visible') {
            playSoundById(selectedSoundId, true);
        }
        sendLocalNotification(target, text, sender || ADMIN_NAME, notifId);
    }

    markAlertDismissedLocally(notifId, text, sender);
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
            type: 'clear_alert',
            target: target,
            notifId: notifId,
            readBy: currentCallsign || currentUser || 'Просмотр',
            readTime: new Date().toLocaleTimeString().slice(0, 5)
        }));
    }

}


function stopAlertVisuals() {
    document.getElementById('alert-modal').style.display = 'none';
    currentAlertId = null;
    currentAlertTarget = "";
    if (titleInterval) { clearInterval(titleInterval); titleInterval = null; }
    if (soundInterval) { clearInterval(soundInterval); soundInterval = null; }
    if (sirenAudio) { sirenAudio.pause(); sirenAudio.currentTime = 0; }
    if (navigator.vibrate) navigator.vibrate(0);
    document.title = "МСБ55115";
}

function confirmAlert() {
    unlockMobileFeatures();
    markAlertDismissedLocally(currentAlertId, currentAlertText, currentAlertSender);

    const whoConfirmed = currentCallsign || currentUser || 'Просмотр';
    const readTime = new Date().toLocaleTimeString().slice(0, 5);
    const targetToClear = currentAlertTarget;
    const idToClear = currentAlertId;
    const alertTextCopy = String(currentAlertText || '');
    const alertSenderCopy = String(currentAlertSender || '');

    if (targetToClear) {
        const q = getAlertsQueue(targetToClear);
        if (targetToClear === 'ВСЕМ') {
            q.forEach(function(a) {
                if (!idToClear || a.id === idToClear) {
                    if (!Array.isArray(a.readList)) a.readList = [];
                    if (a.readList.indexOf(whoConfirmed) === -1) a.readList.push(whoConfirmed);
                    if (currentUser && a.readList.indexOf(currentUser) === -1) a.readList.push(currentUser);
                }
            });
            pendingAlerts[targetToClear] = q;
        } else {
            pendingAlerts[targetToClear] = idToClear
                ? q.filter(function(a) { return a.id !== idToClear; })
                : q.slice(1);
        }
    }

    stopAlertVisuals();

    if (targetToClear && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
            type: 'clear_alert',
            target: targetToClear,
            notifId: idToClear,
            readBy: whoConfirmed,
            readTime: readTime
        }));
        if (currentUser && currentUser !== whoConfirmed) {
            ws.send(JSON.stringify({
                type: 'clear_alert',
                target: targetToClear,
                notifId: idToClear,
                readBy: currentUser,
                readTime: readTime
            }));
        }
    }

    const isFromMessenger = alertTextCopy.indexOf('👥') === 0 || alertTextCopy.indexOf('💬') === 0 || alertTextCopy.indexOf('🎙️') === 0 || alertTextCopy.indexOf('🎥') === 0 || alertTextCopy.indexOf('📎') === 0 || alertTextCopy.indexOf('🎬') === 0;
    if (isFromMessenger && typeof openMessengerWindow === 'function') {
        openMessengerWindow(alertSenderCopy);
        return;
    }
    checkAndShowAlerts(false);
}
function submitRow() {
    if (!currentUser) return;
    let values = new Array(), isEmpty = true;
    for (let i = 0; i < COLUMNS_CONFIG.length; i++) {
        let val = document.getElementById('in-' + i).value;
        if (COLUMNS_CONFIG.at(i).digitsOnly && val) val = val.replace(/[^0-9.,\/\\]/g, '');
        values.push(val);
        if (val) isEmpty = false;
    }
    if (isEmpty) return alert("Пустая строка!");
    const now = new Date();
    const authorLabel = (currentCallsign && currentCallsign !== currentUser) ? (currentUser + ' (' + currentCallsign + ')') : currentUser;
    ws.send(JSON.stringify({
        type: 'add_row',
        user: authorLabel,
        color: userColor,
        time: now.toLocaleDateString() + ' ' + now.toLocaleTimeString().slice(0, 5),
        values: values
    }));
    for (let i = 0; i < COLUMNS_CONFIG.length; i++) document.getElementById('in-' + i).value = "";
}

function appendRowToContainer(container, row, doScroll) {
    if (!container || !row) return;
    if (row.values && row.values.at(0)) {
        const firstCol = String(row.values.at(0));
        if (firstCol.indexOf("ОЗНАКОМЛЕН") !== -1 || firstCol.indexOf("УВЕДОМЛЕН") !== -1) return;
    }
    const tr = document.createElement('tr');
    const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(String(row.color || '')) ? row.color : '#ffffff';
    let html = '<td class="time-cell">' + escapeJournalHtml(row.time) + '</td><td class="user-cell" style="color:' + safeColor + '">' + escapeJournalHtml(row.user) + '</td>';
    for (let i = 0; i < COLUMNS_CONFIG.length; i++) {
        const cellVal = (row.values && row.values.at(i)) ? escapeJournalHtml(row.values.at(i)) : '-';
        html += '<td>' + cellVal + '</td>';
    }
    tr.innerHTML = html;

    container.appendChild(tr);
    if (doScroll) {
        requestAnimationFrame(function() { tr.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
    }
}

function appendRow(row) {
    const tbody = document.getElementById('table-body');
    appendRowToContainer(tbody, row, true);
}

function triggerCallInDev(callType, targetName) {
    if (callType === 'Аудиозвонок') {
        if (typeof window.startMsbAudioCall === 'function') {
            window.startMsbAudioCall(targetName, false);
        }
        return;
    }
    if (callType === 'Видеозвонок') {
        if (typeof window.startMsbAudioCall === 'function') {
            window.startMsbAudioCall(targetName, true);
        }
        return;
    }
    playSoundById('nice2', true);
    const modal = document.getElementById('call-dev-modal');
    const icon = document.getElementById('call-dev-icon');
    const title = document.getElementById('call-dev-title');
    const text = document.getElementById('call-dev-text');
    if (icon) icon.innerText = '🎥';
    if (title) title.innerText = callType + (targetName ? (' [' + targetName + ']') : '') + ' — МСБ-55115';
    if (text) text.innerHTML = 'Модуль <b>«' + callType + '»</b> в разработке системы <b>МСБ-55115</b>!';
    if (modal) modal.style.display = 'flex';
}


function closeCallDevModal() {
    const m = document.getElementById('call-dev-modal');
    if (m) m.style.display = 'none';
}

const GIF_TITLES = {
    military: Array.of(
        "🪖 Спецназ МСБ", "🛡️ Броня крепка", "🚁 Вертушка", "📡 Радар ПВО",
        "🎯 Снайпер", "🟩 ПНВ Разведка", "🚜 Танковый прорыв", "⚡ Штурм",
        "🎖️ Отвага", "📻 Радиосвязь", "🔥 Артиллерия", "🛩️ Су-57 в небе",
        "🧭 Маршрут", "💣 Саперы", "🐕 Дозор", "🚢 Флот",
        "🚁 Десант", "🛡️ Оборона", "🎆 Салют Победы", "🏆 МСБ-55115"
    ),
    rocket: Array.of(
        "🚀 Пуск из шахты", "🔥 Гиперзвук", "⚡ Тополь-М", "💥 Перехват ПВО",
        "🛰️ Баллистика", "🚀 РВСН Дежурство", "🌋 Огненный старт", "🎯 Точно в цель",
        "🚀 Комплекс Ярс", "🧭 Телеметрия", "🔥 Форсаж", "🛡️ Купол С-400",
        "⚡ Удар с неба", "🚀 Залп РСЗО", "🛰️ Орбитальный блок", "🔥 Плазма",
        "🚀 Калибр", "⏱️ Пуск 3..2..1", "💥 Ударная волна", "🚀 Щит МСБ"
    ),
    cosmic: Array.of(
        "🌌 Глубокий космос", "🛰️ Станция МКС", "👨‍🚀 Космонавт", "🌟 Сверхновая",
        "🛸 Варп-прыжок", "🪐 Сатурн", "☄️ Метеориты", "🌌 Андромеда",
        "🛰️ Спутник ВКС", "🌑 Лунная база", "⚡ Солнечный шторм", "🕳️ Черная дыра",
        "🚀 Стыковка", "🌠 Звездный флот", "🪐 Марс", "🛰️ Лазерная орбита",
        "🌌 Галактика", "👨‍🚀 Невесомость", "🌟 Пульсар", "🌌 Космос МСБ"
    )
};
var gifCacheStore = {};

function makeAnimatedSvgGif(cat, idx, title) {
    const cacheKey = cat + '_' + idx;
    if (gifCacheStore[cacheKey]) return gifCacheStore[cacheKey];
    const palettes = {
        military: Array.of('#051f10', '#14532d', '#22c55e', '#facc15'),
        rocket: Array.of('#260804', '#7c2d12', '#f97316', '#fde047'),
        cosmic: Array.of('#090422', '#3b0764', '#38bdf8', '#c084fc')
    };
    const pal = palettes[cat] || palettes.military;
    const parts = String(title || '').split(' ');
    const icon = parts.at(0) || '🚀';
    const label = parts.slice(1).join(' ') || 'МСБ-55115';
    const canvas = document.createElement('canvas');
    canvas.width = 320; canvas.height = 200;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 320, 200);
    grad.addColorStop(0, pal.at(0)); grad.addColorStop(1, pal.at(1));
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 320, 200);
    ctx.strokeStyle = pal.at(2); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(160, 78, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = pal.at(3); ctx.lineWidth = 2; ctx.setLineDash(Array.of(8, 6));
    ctx.beginPath(); ctx.arc(160, 78, 36, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash(new Array());
    ctx.font = '46px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(icon, 160, 78);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)'; ctx.fillRect(14, 144, 292, 42);
    ctx.strokeStyle = pal.at(2); ctx.lineWidth = 1.5; ctx.strokeRect(14, 144, 292, 42);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px "Segoe UI", monospace, sans-serif';
    ctx.fillText(label + ' #' + (idx + 1), 160, 166);
    const dataUrl = canvas.toDataURL('image/png');
    gifCacheStore[cacheKey] = dataUrl;
    return dataUrl;
}

function buildMsbChatTileUrl(fillCol, strokeCol) {
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.translate(120, 80);
    ctx.rotate(-0.26);
    ctx.font = '900 25px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = fillCol;
    ctx.fillText('МСБ55115', 0, 0);
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = strokeCol;
    ctx.strokeText('МСБ55115', 0, 0);
    ctx.restore();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = strokeCol;
    ctx.beginPath();
    ctx.arc(34, 32, 3, 0, Math.PI * 2);
    ctx.arc(204, 128, 3.5, 0, Math.PI * 2);
    ctx.fill();
    return 'url("' + c.toDataURL('image/png') + '")';
}

function applyCivilLiveWatermark() {
    const root = document.documentElement;
    if (!root.getAttribute('data-msb-wm-ready')) {
        root.setAttribute('data-msb-wm-ready', '1');
        root.style.setProperty('--msb-wm-neon', buildMsbChatTileUrl('#ec4899', '#22d3ee'));
        root.style.setProperty('--msb-wm-ocean', buildMsbChatTileUrl('#22d3ee', '#38bdf8'));
        root.style.setProperty('--msb-wm-sunset', buildMsbChatTileUrl('#fbbf24', '#f43f5e'));
    }
}

function getMsbThemeMeta(themeName) {
    const t = themeName || localStorage.getItem('msb_app_theme') || 'military';
    if (t === 'rocket') return { id: 'rocket', color: '#f97316', bgColor: '#2e140d', badge: '🚀', label: 'РАКЕТНЫЙ' };
    if (t === 'cosmic') return { id: 'cosmic', color: '#a855f7', bgColor: '#1c1242', badge: '🌌', label: 'КОСМОС' };
    if (t === 'neon')   return { id: 'neon',   color: '#ec4899', bgColor: '#2e0836', badge: '💎', label: 'КИБЕР-НЕОН' };
    if (t === 'ocean')  return { id: 'ocean',  color: '#06b6d4', bgColor: '#082f49', badge: '🌊', label: 'ОКЕАН' };
    if (t === 'sunset') return { id: 'sunset', color: '#f59e0b', bgColor: '#3b1506', badge: '🌅', label: 'ЗАКАТ' };
    return { id: 'military', color: '#22c55e', bgColor: '#102a1a', badge: '🪖', label: 'ВОЕННЫЙ' };
}

function setAppTheme(themeName, skipSync) {
    const allThemes = Array.of('military', 'rocket', 'cosmic', 'neon', 'ocean', 'sunset');
    const clean = allThemes.includes(themeName) ? themeName : 'military';
    applyCivilLiveWatermark();
    document.body.classList.remove(
        'theme-military', 'theme-rocket', 'theme-cosmic',
        'theme-neon', 'theme-ocean', 'theme-sunset'
    );
    document.body.classList.add('theme-' + clean);
    localStorage.setItem('msb_app_theme', clean);
    allThemes.forEach(function(t) {
        const b = document.getElementById('theme-btn-' + t);
        if (b) b.classList.toggle('active', t === clean);
    });
    const meta = getMsbThemeMeta(clean);
    if (window.MsbNative && typeof window.MsbNative.setTheme === 'function') {
        try { window.MsbNative.setTheme(meta.id, meta.color); } catch (e) {}
    }
    if (!skipSync && typeof sendFcmTokenToServer === 'function') {
        sendFcmTokenToServer();
    }
}




function toggleChatGifDrawer() {
    const drawer = document.getElementById('chat-gif-drawer');
    if (!drawer) { openThemeSettingsModal(); return; }
    if (drawer.style.display === 'none' || !drawer.style.display) {
        drawer.style.display = 'flex';
        switchGifCategory(currentGifCategory || 'military');
    } else {
        drawer.style.display = 'none';
    }
}

function switchGifCategory(cat) {
    currentGifCategory = (cat === 'rocket' || cat === 'cosmic') ? cat : 'military';
    Array.of('military', 'rocket', 'cosmic').forEach(function(t) {
        const tab = document.getElementById('gif-tab-' + t);
        if (tab) tab.classList.toggle('active', t === currentGifCategory);
    });
    const grid = document.getElementById('chat-gifs-grid') || document.getElementById('viewer-gifs-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const titles = GIF_TITLES[currentGifCategory] || GIF_TITLES.military;
    titles.forEach(function(title, idx) {
        const src = makeAnimatedSvgGif(currentGifCategory, idx, title);
        const card = document.createElement('div'); card.className = 'gif-card-item';
        const imgEl = document.createElement('img'); imgEl.src = src; imgEl.alt = title;
        const capEl = document.createElement('div'); capEl.className = 'gif-card-title'; capEl.innerText = title;
        card.appendChild(imgEl); card.appendChild(capEl);
        card.onclick = function() { sendGifToCurrentChat(src, title); };
        grid.appendChild(card);
    });
}

function sendGifToCurrentChat(gifSrc) {
    if (typeof currentRoomId === 'undefined' || !currentRoomId) {
        alert('Сначала выберите друга или конференцию слева, чтобы отправить гифку!');
        return;
    }
    const sender = (typeof getActiveChatIdentity === 'function') ? getActiveChatIdentity() : currentCallsign;
    if (!sender) return;
    fetch(gifSrc).then(function(r) { return r.blob(); }).then(function(blob) {
        if (typeof enqueueChatPayload === 'function') {
            enqueueChatPayload({ sender: sender, room: currentRoomId, type: 'file', blob: blob, fileName: 'gif_' + Date.now() + '.png' });
        }
        const drawer = document.getElementById('chat-gif-drawer');
        if (drawer) drawer.style.display = 'none';
        closeMsgPhotoViewer();
    });
}
var msgPanX = 0, msgPanY = 0, msgDragging = false, msgStartX = 0, msgStartY = 0, msgPanBound = false;

function updateMsgViewerTransform() {
    const img = document.getElementById('msg-viewer-img');
    const lbl = document.getElementById('msg-zoom-label');
    if (img) img.style.transform = 'translate(' + msgPanX + 'px, ' + msgPanY + 'px) scale(' + msgImageZoom + ')';
    if (lbl) lbl.innerText = Math.round(msgImageZoom * 100) + '%';
}

function bindMsgViewerPan() {
    if (msgPanBound) return;
    msgPanBound = true;
    const wrap = document.querySelector('.msg-viewer-img-wrap');
    if (!wrap) return;
    wrap.style.touchAction = 'none';
    wrap.style.cursor = 'grab';
    wrap.addEventListener('pointerdown', function(e) {
        if (msgImageZoom <= 1) return;
        msgDragging = true;
        msgStartX = e.clientX - msgPanX;
        msgStartY = e.clientY - msgPanY;
        wrap.setPointerCapture(e.pointerId);
    });
    wrap.addEventListener('pointermove', function(e) {
        if (!msgDragging) return;
        msgPanX = e.clientX - msgStartX;
        msgPanY = e.clientY - msgStartY;
        updateMsgViewerTransform();
    });
    wrap.addEventListener('pointerup', function() { msgDragging = false; });
    wrap.addEventListener('pointercancel', function() { msgDragging = false; });
}

function openMsgPhotoViewer(src, title, hideSettings, isMyOwnAvatar) {
    const modal = document.getElementById('msg-photo-viewer-modal');
    const img = document.getElementById('msg-viewer-img');
    const ttl = document.getElementById('msg-viewer-title');
    const settingsBox = modal ? modal.querySelector('.msg-viewer-settings') : null;
    if (settingsBox) {
        settingsBox.style.display = hideSettings ? 'none' : 'block';
    }
     if (modal) {
        let shareBtn = document.getElementById('msb-av-viewer-share-btn');
        if (!shareBtn) {
            shareBtn = document.createElement('button');
            shareBtn.type = 'button';
            shareBtn.id = 'msb-av-viewer-share-btn';
            shareBtn.className = 'msb-share-app-themed-btn';
            shareBtn.style.display = 'none';
            shareBtn.innerHTML = '<span>📤</span><span>Поделиться приложением</span>';
            shareBtn.onclick = function() { shareMsbAppToExternalApps(); };

            const cardBox = modal.querySelector('.login-box, .modal-box, .msb-themed-card') || modal.firstElementChild;
            const allBtns = cardBox ? Array.from(cardBox.querySelectorAll('button')) : [];
            const closeBtn = allBtns.find(function(b) {
                return b.classList.contains('viewer-btn') || (b.textContent && b.textContent.indexOf('Закрыть') !== -1);
            });
            if (closeBtn && closeBtn.parentElement) {
                closeBtn.parentElement.insertBefore(shareBtn, closeBtn);
            } else if (cardBox) {
                cardBox.appendChild(shareBtn);
            }
        }
        shareBtn.style.display = isMyOwnAvatar ? 'flex' : 'none';
    }
    msgImageZoom = 1; msgPanX = 0; msgPanY = 0;
    if (img) {
        img.src = src || makeAnimatedSvgGif('military', 0, '🪖 МСБ-55115');
        img.style.userSelect = 'none';
        img.ondragstart = function() { return false; };
    }
    if (ttl) ttl.innerText = title || '🖼️ Просмотр и настройки темы';
    updateMsgViewerTransform();
    bindMsgViewerPan();
    setAppTheme(localStorage.getItem('msb_app_theme') || 'military');
    if (modal) modal.style.display = 'flex';
}

var DEFAULT_MSB_APP_URL = ['https://disk.yandex', 'ru/d/kCkGjTmKWbmFMQ'].join('.');
window.msbActualAppUrl = localStorage.getItem('msb_actual_app_url') || DEFAULT_MSB_APP_URL;
window.msbActualAppSig = localStorage.getItem('msb_actual_app_sig') || window.msbActualAppUrl;

function buildAppReleaseSig(urlStr, updatedAt) {
    var cleanUrl = String(urlStr || '').trim();
    var stamp = updatedAt ? String(updatedAt).trim() : '';
    return stamp ? (cleanUrl + '|' + stamp) : cleanUrl;
}

function isMsbAppAlreadyDownloaded(sigToCheck) {
    var curSig = sigToCheck || window.msbActualAppSig || window.msbActualAppUrl;
    var savedSig = localStorage.getItem('msb_downloaded_app_sig') || '';
    if (!savedSig || !curSig) return false;
    if (savedSig === curSig) return true;
    // Совместимость, если у сервера нет поля updatedAt: сравниваем по самой ссылке
    var savedUrlOnly = savedSig.split('|')[0];
    var curUrlOnly = curSig.split('|')[0];
    return Boolean(!curSig.includes('|') && savedUrlOnly && savedUrlOnly === curUrlOnly);
}

function syncProfileAppUpdateBtnUI() {
    var btn = document.getElementById('msb-profile-update-app-btn');
    if (!btn) return;
    if (isMsbAppAlreadyDownloaded()) {
        btn.innerHTML = '<span>✅</span><span>Версия МСБ-55115 актуальна</span>';
        btn.style.opacity = '0.88';
    } else {
        btn.innerHTML = '<span>🔄</span><span>Обновить приложение (Доступно!)</span>';
        btn.style.opacity = '1';
    }
}
window.syncProfileAppUpdateBtnUI = syncProfileAppUpdateBtnUI;

function syncMsbActualAppLink() {
    return fetch('/api/app/link?t=' + Date.now())
        .then(function(r) { return r.json(); })
        .then(function(d) {
            if (d && d.ok && d.url) {
                window.msbActualAppUrl = d.url;
                window.msbActualAppSig = buildAppReleaseSig(d.url, d.updatedAt || d.version || d.ts);
                localStorage.setItem('msb_actual_app_url', d.url);
                localStorage.setItem('msb_actual_app_sig', window.msbActualAppSig);
                syncProfileAppUpdateBtnUI();
            }
            return window.msbActualAppUrl;
        })
        .catch(function() {
            syncProfileAppUpdateBtnUI();
            return window.msbActualAppUrl;
        });
}
window.syncMsbActualAppLink = syncMsbActualAppLink;
setTimeout(syncMsbActualAppLink, 1200);

function saveMsbAdminAppLink() {
    var inp = document.getElementById('msb-admin-applink-input');
    var newUrl = inp ? String(inp.value || '').trim() : '';
    if (!newUrl || newUrl.indexOf('http') !== 0) {
        alert('❌ Вставьте корректную ссылку, начинающуюся с https://');
        return;
    }
    var releaseTs = Date.now();
    fetch('/api/app/link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: newUrl, updatedAt: releaseTs })
    })
    .then(function(r) { return r.json(); })
    .then(function(d) {
        if (d && d.ok) {
            window.msbActualAppUrl = d.url;
            window.msbActualAppSig = buildAppReleaseSig(d.url, d.updatedAt || releaseTs);
            localStorage.setItem('msb_actual_app_url', d.url);
            localStorage.setItem('msb_actual_app_sig', window.msbActualAppSig);
            // У самого админа сбрасываем пометку, чтобы при желании он тоже мог протестировать скачивание новой сборки
            localStorage.removeItem('msb_downloaded_app_sig');
            syncProfileAppUpdateBtnUI();
            alert('✅ Новая версия опубликована и передана всем пользователям!\n\nТеперь каждый боец сможет скачать её 1 раз, после чего у него будет отображаться «Актуальная версия МСБ-55115», пока вы не сохраните следующую ссылку.');
        } else {
            alert('❌ ' + ((d && d.message) || 'Ошибка сохранения ссылки'));
        }
    })
    .catch(function() {
        alert('❌ Ошибка связи с сервером');
    });
}
window.saveMsbAdminAppLink = saveMsbAdminAppLink;

async function openMsbAppUpdateLink() {
    var btn = document.getElementById('msb-profile-update-app-btn');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>⏳</span><span>Проверка актуальной версии...</span>';
    }
    var actualUrl = await syncMsbActualAppLink();
    if (btn) btn.disabled = false;
    if (!actualUrl) actualUrl = DEFAULT_MSB_APP_URL;

    if (isMsbAppAlreadyDownloaded()) {
        syncProfileAppUpdateBtnUI();
        alert('✅ У вас установлена актуальная версия приложения МСБ-55115!\n\nПовторное скачивание не требуется. Как только администратор выложит новое обновление, кнопка снова станет активной.');
        return;
    }

    // Фиксируем в памяти устройства, что эта версия уже скачана пользователем
    var currentSig = window.msbActualAppSig || buildAppReleaseSig(actualUrl, '');
    localStorage.setItem('msb_downloaded_app_sig', currentSig);
    syncProfileAppUpdateBtnUI();

    if (!/^https:\/\/[a-zA-Z0-9.-]+/i.test(String(actualUrl || ''))) {
        alert('❌ Небезопасная ссылка обновления заблокирована');
        return;
    }
    if (window.MsbNative && typeof window.MsbNative.downloadFile === 'function' && actualUrl.indexOf('disk.yandex') !== -1) {
        window.MsbNative.downloadFile(API_ORIGIN + '/api/app/yandex-apk?t=' + Date.now(), 'MSB55115_update.apk');
        return;
    }
    window.open(actualUrl, '_blank', 'noopener,noreferrer');
}
window.openMsbAppUpdateLink = openMsbAppUpdateLink;

function shareMsbAppToExternalApps() {
    var actualUrl = window.msbActualAppUrl || localStorage.getItem('msb_actual_app_url') || DEFAULT_MSB_APP_URL;
    var shareCaption = '🛡️ МСБ-55115 — скачать и установить актуальную версию приложения:';
    var fullShareText = shareCaption + '\n' + actualUrl;

    if (window.MsbNative && typeof window.MsbNative.shareText === 'function') {
        window.MsbNative.shareText('МСБ-55115', fullShareText);
        return;
    }

    if (navigator.share) {
        navigator.share({
            title: 'МСБ-55115 (Android APK)',
            text: fullShareText,
            url: actualUrl
        }).catch(function() {});
        return;
    }

    if (typeof copyTextUniversal === 'function') {
        copyTextUniversal(fullShareText);
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(fullShareText).catch(function() {});
    }
    alert('✅ Актуальная ссылка для отправки в MAX / Telegram скопирована:\n\n' + fullShareText);
}
window.shareMsbAppToExternalApps = shareMsbAppToExternalApps;
function openAvatarInViewer(el, titleName) {
    const imgEl = el ? el.querySelector('img') : null;
    const fallback = makeAnimatedSvgGif(localStorage.getItem('msb_app_theme') || 'military', 0, '🎖️ ' + (titleName || currentCallsign || 'МСБ'));
    const myIdent = (typeof getActiveChatIdentity === 'function') ? String(getActiveChatIdentity() || '').trim().toLowerCase() : String(currentCallsign || '').trim().toLowerCase();
    const targetIdent = String(titleName || '').trim().toLowerCase();
    const isMine = Boolean(el && el.id === 'my-avatar') || (!targetIdent || !myIdent || targetIdent === myIdent);
    openMsgPhotoViewer(imgEl ? imgEl.src : fallback, '👤 Профиль: ' + (titleName || currentCallsign || 'Боец МСБ-55115'), true, isMine);
}

function openThemeSettingsModal() {
    const preview = makeAnimatedSvgGif(localStorage.getItem('msb_app_theme') || 'military', 19, '🎨 Тема МСБ-55115');
    openMsgPhotoViewer(preview, '🎨 Выбор темы оформления (Военный / Ракетный / Космос)');
}
window.openThemeAndGifHub = openThemeSettingsModal;

function closeMsgPhotoViewer() {
    const m = document.getElementById('msg-photo-viewer-modal');
    if (m) m.style.display = 'none';
}

function changeMsgImageZoom(delta) {
    msgImageZoom = Math.min(4.5, Math.max(1, msgImageZoom + delta));
    if (msgImageZoom === 1) { msgPanX = 0; msgPanY = 0; }
    updateMsgViewerTransform();
}


var msbInitialSyncDone = false;
var msbIsWeakNetwork = false;
var msbBootWaitTimer = null;
var lastEdgePullAt = 0;

function getMsbWeakPhraseHTML() {
    return '<span class="msb-max-net-dot"></span> Ожидание сети • <span class="msb-jumping-word">МСБ-55115</span>...';
}
window.getMsbWeakPhraseHTML = getMsbWeakPhraseHTML;

function ensureWeakBootOverlay() {
    // Полноэкранный блок отключён — интерфейс всегда открыт как в MAX
}

function evaluateNetworkWeakness() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
    if (typeof msbIsFlushing !== 'undefined' && msbIsFlushing) return false;
    if (ws && ws.readyState === WebSocket.OPEN && (Date.now() - lastPongTime < 22000)) return false;
    if (!msbInitialSyncDone && (Date.now() - lastPongTime > 7000)) return true;
    return (Date.now() - lastPongTime > 22000);
}

function updateWeakNetworkUI() {
    var weakNow = evaluateNetworkWeakness();
    msbIsWeakNetwork = weakNow;
    window.msbIsWeakNetwork = weakNow;

    // Если пользователь уже входил ранее — приложение работает мгновенно из кэша без перекрытия экраном
    if (localStorage.getItem('journal_user')) {
        msbInitialSyncDone = true;
    }

    var bootOv = document.getElementById('msb-weak-boot-overlay');
    if (bootOv) bootOv.style.display = 'none';
    if (typeof window.syncMessengerWeakBanner === 'function') {
        window.syncMessengerWeakBanner(weakNow);
    }
}



function triggerImmediateEdgePull() {
    var now = Date.now();
    if (now - lastEdgePullAt < 5000) return;
    lastEdgePullAt = now;
    connectWS(false);
    if (typeof flushOutboxQueue === 'function') flushOutboxQueue();
    fetch('/api/ping?t=' + now)
        .then(function(r) { if (r.ok) window.markMsbServerAlive(true); })
        .catch(function() {});
}

window.markMsbServerAlive = function(isFullInit) {
    if (isFullInit && !msbInitialSyncDone) {
        msbInitialSyncDone = true;
        if (msbBootWaitTimer) { clearTimeout(msbBootWaitTimer); msbBootWaitTimer = null; }
    }
    updateWeakNetworkUI();
};

(function initWeakNetworkWatcher() {
    msbBootWaitTimer = setTimeout(function() {
        if (!msbInitialSyncDone) {
            updateWeakNetworkUI();
            triggerImmediateEdgePull();
        }
    }, 2500);
    window.addEventListener('online', function() {
        if (typeof window.probeWhiteListRoute === 'function') window.probeWhiteListRoute();
        triggerImmediateEdgePull();
        setTimeout(updateWeakNetworkUI, 400);
    });
    window.addEventListener('offline', updateWeakNetworkUI);

    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn && typeof conn.addEventListener === 'function') {
        conn.addEventListener('change', function() {
            lastEdgePullAt = 0;
            if (typeof window.probeWhiteListRoute === 'function') window.probeWhiteListRoute();
            connectWS(true);
            if (typeof flushOutboxQueue === 'function') flushOutboxQueue();
            updateWeakNetworkUI();
        });
    }

    setInterval(function() {
        var edgeNow = (typeof isSlowEdgeConnection === 'function') && isSlowEdgeConnection();
        var pongLimit = edgeNow ? 15000 : 25000;
        if (ws && ws.readyState === WebSocket.OPEN && (Date.now() - lastPongTime > pongLimit)) {
            if (typeof window.probeWhiteListRoute === 'function') window.probeWhiteListRoute();
            connectWS(true);
        } else if ((!ws || ws.readyState !== WebSocket.OPEN) && navigator.onLine !== false) {
            triggerImmediateEdgePull();
        }
        updateWeakNetworkUI();
    }, 4500);
})();

var enteredLockPin = '';
var pinStatusPollTimer = null;

function ensurePinModals() {
    if (!document.getElementById('msb-pin-setup-modal')) {

        const m = document.createElement('div');
        m.id = 'msb-pin-setup-modal';
        m.className = 'custom-modal-overlay';
        m.style.zIndex = '240000';
        m.innerHTML = [
            '<div class="login-box msb-themed-card" style="max-width:360px;">',
            '<h3 class="msb-themed-title">🔐 Создать 4-значный ПИН</h3>',

            '<p style="font-size:12px; color:#94a3b8; margin:0 0 10px 0;">',
            'Введите 4 цифры и обязательный контрольный вопрос:',
            '</p>',
            '<input type="password" id="msb-pin-in1" inputmode="numeric" maxlength="4" placeholder="Новый ПИН (4 цифры)">',
            '<input type="password" id="msb-pin-in2" inputmode="numeric" maxlength="4" placeholder="Повторите ПИН (4 цифры)">',
            '<input type="text" id="msb-pin-question" placeholder="Контрольный вопрос">',
            '<input type="text" id="msb-pin-answer" placeholder="Ответ на вопрос">',
            '<div id="msb-pin-setup-msg" style="font-size:13px; margin-bottom:10px; display:none;"></div>',
            '<button type="button" onclick="submitNewUserPin()">✅ СОХРАНИТЬ</button>',
            '<button type="button" class="viewer-btn" onclick="closePinSetupModal()">Отмена</button>',
            '</div>'
        ].join('');
        document.body.appendChild(m);
    }

       if (!document.getElementById('msb-pin-lock-modal')) {
        const lock = document.createElement('div');
        lock.id = 'msb-pin-lock-modal';
        lock.className = 'custom-modal-overlay msb-pin-fullscreen';
        lock.style.zIndex = '260000';

        const digits = ['1','2','3','4','5','6','7','8','9'];
        const numBtns = digits.map(function(n) {
            return '<button type="button" onclick="pressPinDigit(\'' + n + '\')">' + n + '</button>';
        }).join('');

        lock.innerHTML = [
            '<div class="bank-pin-screen">',
            '<div class="bank-pin-badge">🛡️ ЗАЩИТА МСБ-55115</div>',
            '<div id="msb-pin-lock-user" class="bank-pin-user"></div>',
            '<div id="msb-pin-entry-view">',
            '<div class="bank-pin-subtitle">Введите 4-значный код</div>',
            '<div class="bank-pin-dots" id="bank-pin-dots">',
            '<span></span><span></span><span></span><span></span>',
            '</div>',
            '<div id="msb-pin-unlock-err" class="bank-pin-err">❌ Неверный ПИН-код</div>',
            '<div class="bank-keypad">',
            numBtns,
            '<button type="button" class="kp-sub" onclick="logoutUser()">Выход</button>',
            '<button type="button" onclick="pressPinDigit(\'0\')">0</button>',
            '<button type="button" class="kp-sub" onclick="backspacePinDigit()">⌫</button>',
            '</div>',
            '<button type="button" id="msb-pin-bio-retry-btn" class="msb-pin-bio-themed-btn" style="display:none;" onclick="triggerBiometricUnlockNow()">',
            '<span class="msb-bio-pulse-ico">👆</span>',
            '<span>Войти по отпечатку пальца</span>',
            '</button>',
            '<button type="button" class="msb-pin-support-themed-btn" onclick="requestForgotPinSupport()">',
            '<span class="msb-sup-ico">🆘</span>',
            '<span>Забыли ПИН-код? Служба поддержки МСБ-55115</span>',
            '</button>',
            '</div>',
            '<div id="msb-pin-recovery-view" style="display:none; width:100%;">',
            '<div class="pin-rec-info">',
            '📩 Оповещение отправлено Админу. Ответьте на ваш вопрос:',
            '</div>',
            '<div id="msb-recovery-question-text" class="pin-rec-q"></div>',
            '<input type="text" id="msb-recovery-answer-input" class="auth-input" placeholder="Ваш ответ...">',
            '<button type="button" class="auth-btn" onclick="submitPinRecoveryAnswer()">',
            '📤 ОТПРАВИТЬ ОТВЕТ',
            '</button>',
            '<div id="msb-recovery-wait-box" class="pin-rec-wait">',
            '⏳ Ожидайте подтверждения разблокировки от Админа...',
            '</div>',
            '<button type="button" class="bank-forgot-btn" style="margin-top:14px;" onclick="backToPinKeypad()">',
            '← Назад к вводу ПИН-кода',
            '</button>',
            '</div>',
            '</div>'
        ].join('');
        document.body.appendChild(lock);
    }
}

function closePinSetupModal() {
    const m = document.getElementById('msb-pin-setup-modal');
    if (m) m.style.display = 'none';
}

function updateBankPinDots() {
    const dotsBox = document.getElementById('bank-pin-dots');
    if (!dotsBox) return;
    dotsBox.querySelectorAll('span').forEach(function(sp, i) {
        sp.classList.toggle('filled', i < enteredLockPin.length);
    });
}

function pressPinDigit(d) {
    if (enteredLockPin.length >= 4) return;
    enteredLockPin += d;
    updateBankPinDots();
    const err = document.getElementById('msb-pin-unlock-err');
    if (err) err.style.visibility = 'hidden';
    if (enteredLockPin.length === 4) {
        setTimeout(verifyUnlockPin, 120);
    }
}

function backspacePinDigit() {
    enteredLockPin = enteredLockPin.slice(0, -1);
    updateBankPinDots();
}

function openPinSetupModal() {
    ensurePinModals();
    document.getElementById('msb-pin-in1').value = '';
    document.getElementById('msb-pin-in2').value = '';
    document.getElementById('msb-pin-question').value = '';
    document.getElementById('msb-pin-answer').value = '';
    document.getElementById('msb-pin-setup-msg').style.display = 'none';
    document.getElementById('msb-pin-setup-modal').style.display = 'flex';
}

function showSetupMsg(text, color) {
    const msg = document.getElementById('msb-pin-setup-msg');
    if (!msg) return;
    msg.style.color = color;
    msg.innerText = text;
    msg.style.display = 'block';
}

function submitNewUserPin() {
    const p1 = document.getElementById('msb-pin-in1').value.trim();
    const p2 = document.getElementById('msb-pin-in2').value.trim();
    const q = document.getElementById('msb-pin-question').value.trim();
    const a = document.getElementById('msb-pin-answer').value.trim();
    const who = currentCallsign || currentUser;

    if (!/^\d{4}$/.test(p1)) {
        return showSetupMsg('❌ Введите ровно 4 цифры!', '#ef4444');
    }
    if (p1 !== p2) {
        return showSetupMsg('❌ ПИН-коды не совпадают!', '#ef4444');
    }
    if (!q || !a) {
        return showSetupMsg('❌ Заполните вопрос и ответ!', '#ef4444');
    }

    fetch('/api/user/pin/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: who, pin: p1, question: q, answer: a })
    })
    .then(function(r) { return r.json(); })
    .then(function(d) {
        if (d && d.ok) {
            const k = who.toLowerCase();
            localStorage.setItem('msb_user_has_pin_' + k, '1');
            sessionStorage.setItem('msb_pin_verified_' + k, '1');
            showSetupMsg('✅ 4-значный ПИН сохранён!', '#4ade80');
            setTimeout(closePinSetupModal, 900);
        }
    });
}

function checkPinOnAppEntry() {
    const who = currentCallsign || currentUser;
    if (!who) return;
    const key = who.toLowerCase();
    if (sessionStorage.getItem('msb_pin_verified_' + key) === '1') {
        openFriendsListDirectly();
        return;
    }

    ensurePinModals();
    enteredLockPin = '';
    updateBankPinDots();

    const userLbl = document.getElementById('msb-pin-lock-user');
    const lockModal = document.getElementById('msb-pin-lock-modal');

    var bioRetryBtn = document.getElementById('msb-pin-bio-retry-btn');
    var canBioNow = isBiometricSupportedOnDevice() && isBiometricEnabledForUser(who);
    if (bioRetryBtn) bioRetryBtn.style.display = canBioNow ? 'block' : 'none';

    if (localStorage.getItem('msb_user_has_pin_' + key) === '1') {
        userLbl.innerText = 'Позывной: ' + who;
        lockModal.style.display = 'flex';
        if (canBioNow) {
            setTimeout(triggerBiometricUnlockNow, 250);
        }
    }

    const url = '/api/user/pin/status?user=' + encodeURIComponent(who) + '&t=' + Date.now();
    fetch(url)
        .then(function(r) { return r.json(); })
        .then(function(d) {
            if (d && d.hasPin) {
                localStorage.setItem('msb_user_has_pin_' + key, '1');
                if (sessionStorage.getItem('msb_pin_verified_' + key) !== '1') {
                    userLbl.innerText = 'Позывной: ' + who;
                    lockModal.style.display = 'flex';
                    const isWait = (d.resetState === 'waiting_user' || d.resetState === 'waiting_admin');
                    if (isWait) {
                        showPinRecoveryView(d.question, d.resetState === 'waiting_admin');
                    }
                }
                   } else {
                localStorage.removeItem('msb_user_has_pin_' + key);
                lockModal.style.display = 'none';
                openFriendsListDirectly();
            }

        })
        .catch(function() {});
}

function verifyUnlockPin() {
    const who = currentCallsign || currentUser;
    const err = document.getElementById('msb-pin-unlock-err');
    fetch('/api/user/pin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: who, pin: enteredLockPin })
    })
    .then(function(r) { return r.json(); })
    .then(function(d) {
        if (d && d.ok) {
            const k = who.toLowerCase();
            sessionStorage.setItem('msb_pin_verified_' + k, '1');
            document.getElementById('msb-pin-lock-modal').style.display = 'none';
            enteredLockPin = '';
            updateBankPinDots();
            openFriendsListDirectly();
            if (window._msbPendingChatAfterPin) {
                const pendingChat = window._msbPendingChatAfterPin;
                window._msbPendingChatAfterPin = '';
                setTimeout(function() {
                    if (typeof openMessengerWindow === 'function') openMessengerWindow(pendingChat);
                }, 150);
            }
        } else {
            enteredLockPin = '';
            updateBankPinDots();
            if (err) err.style.visibility = 'visible';
        }
    });
}


function requestForgotPinSupport() {
    const who = currentCallsign || currentUser;
    fetch('/api/user/pin/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: who })
    })
    .then(function(r) { return r.json(); })
    .then(function(d) {
        if (d && d.ok) showPinRecoveryView(d.question, false);
    });
}

function showPinRecoveryView(questionText, alreadyAnswered) {
    document.getElementById('msb-pin-entry-view').style.display = 'none';
    document.getElementById('msb-pin-recovery-view').style.display = 'block';
    const qEl = document.getElementById('msb-recovery-question-text');
    qEl.innerText = '❓ Вопрос: ' + (questionText || '');
    const wBox = document.getElementById('msb-recovery-wait-box');
    wBox.style.display = alreadyAnswered ? 'block' : 'none';

    if (pinStatusPollTimer) clearInterval(pinStatusPollTimer);
    pinStatusPollTimer = setInterval(function() {
        const who = currentCallsign || currentUser;
        if (!who) return;
        const url = '/api/user/pin/status?user=' + encodeURIComponent(who) + '&t=' + Date.now();
        fetch(url)
            .then(function(r) { return r.json(); })
            .then(function(st) {
                if (st && !st.hasPin) {
                    clearInterval(pinStatusPollTimer);
                    const k = who.toLowerCase();
                    localStorage.removeItem('msb_user_has_pin_' + k);
                    sessionStorage.setItem('msb_pin_verified_' + k, '1');
                    const m = document.getElementById('msb-pin-lock-modal');
                    if (m) m.style.display = 'none';
                }
            })
            .catch(function() {});
    }, 3500);
}

function submitPinRecoveryAnswer() {
    const who = currentCallsign || currentUser;
    const inp = document.getElementById('msb-recovery-answer-input');
    const ans = inp ? inp.value.trim() : '';
    if (!ans) return alert('Введите ответ на вопрос!');
    fetch('/api/user/pin/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: who, answer: ans })
    })
    .then(function(r) { return r.json(); })
    .then(function(d) {
        if (d && d.ok) {
            const w = document.getElementById('msb-recovery-wait-box');
            if (w) w.style.display = 'block';
        }
    });
}

function backToPinKeypad() {
    document.getElementById('msb-pin-recovery-view').style.display = 'none';
    document.getElementById('msb-pin-entry-view').style.display = 'block';
}

var msbBiometricActionMode = 'unlock'; // 'unlock' или 'enroll'

function isBiometricSupportedOnDevice() {
    if (window.MsbNative && typeof window.MsbNative.canUseBiometric === 'function') {
        try { return Boolean(window.MsbNative.canUseBiometric()); } catch (e) { return false; }
    }
    return false;
}

function getUserBiometricStorageKey(who) {
    var k = String(who || currentCallsign || currentUser || '').trim().toLowerCase();
    return k ? ('msb_bio_enabled_' + k) : '';
}

function isBiometricEnabledForUser(who) {
    var bKey = getUserBiometricStorageKey(who);
    return Boolean(bKey && localStorage.getItem(bKey) === '1');
}

function syncProfileBiometricUI() {
    var row = document.getElementById('msb-biometric-switch-row');
    var chk = document.getElementById('msb-profile-bio-chk');
    var sub = document.getElementById('msb-biometric-sub');
    if (!row || !chk) return;

    var supported = isBiometricSupportedOnDevice();
    if (!supported) {
        row.style.opacity = '0.6';
        chk.checked = false;
        if (sub) sub.textContent = 'Доступно в APK на устройстве со сканером';
        return;
    }
    row.style.opacity = '1';
    var enabled = isBiometricEnabledForUser();
    chk.checked = enabled;
    if (sub) sub.textContent = enabled ? 'Включено на этом телефоне' : 'Нажмите, чтобы привязать отпечаток';
}
window.syncProfileBiometricUI = syncProfileBiometricUI;

function toggleMyBiometricLogin(wantEnable) {
    var who = currentCallsign || currentUser;
    if (!who) return;
    var k = who.toLowerCase();
    var bKey = getUserBiometricStorageKey(who);
    var chk = document.getElementById('msb-profile-bio-chk');

    if (!wantEnable) {
        localStorage.removeItem(bKey);
        syncProfileBiometricUI();
        return;
    }

    if (!isBiometricSupportedOnDevice()) {
        if (chk) chk.checked = false;
        alert('⚠️ Сканер отпечатка пальца недоступен на этом устройстве или не добавлен в настройках Android.');
        return;
    }

    if (localStorage.getItem('msb_user_has_pin_' + k) !== '1') {
        if (chk) chk.checked = false;
        alert('🔐 Сначала установите 4-значный ПИН-код (как запасной способ входа), а затем включите отпечаток пальца!');
        if (typeof closeUserProfileModal === 'function') closeUserProfileModal();
        openPinSetupModal();
        return;
    }

    msbBiometricActionMode = 'enroll';
    window.MsbNative.authenticateBiometric(
        'Привязка отпечатка пальца',
        'Приложите палец, чтобы включить быстрый вход для ' + who
    );
}
window.toggleMyBiometricLogin = toggleMyBiometricLogin;

function triggerBiometricUnlockNow() {
    var who = currentCallsign || currentUser;
    if (!who || !isBiometricSupportedOnDevice() || !isBiometricEnabledForUser(who)) return;
    msbBiometricActionMode = 'unlock';
    window.MsbNative.authenticateBiometric(
        'Вход в МСБ-55115',
        'Позывной: ' + who + ' • Приложите палец'
    );
}
window.triggerBiometricUnlockNow = triggerBiometricUnlockNow;

window.onNativeBiometricResult = function(success, errMsg) {
    var who = currentCallsign || currentUser;
    if (!who) return;
    var k = who.toLowerCase();
    var bKey = getUserBiometricStorageKey(who);

    if (msbBiometricActionMode === 'enroll') {
        if (success) {
            localStorage.setItem(bKey, '1');
            syncProfileBiometricUI();
            alert('✅ Вход по отпечатку пальца успешно включён!');
        } else {
            localStorage.removeItem(bKey);
            syncProfileBiometricUI();
        }
        return;
    }

    if (msbBiometricActionMode === 'unlock' && success) {
        sessionStorage.setItem('msb_pin_verified_' + k, '1');
        var lockModal = document.getElementById('msb-pin-lock-modal');
        if (lockModal) lockModal.style.display = 'none';
        enteredLockPin = '';
        updateBankPinDots();
        openFriendsListDirectly();
        if (window._msbPendingChatAfterPin) {
            var pendingChatBio = window._msbPendingChatAfterPin;
            window._msbPendingChatAfterPin = '';
            setTimeout(function() {
                if (typeof openMessengerWindow === 'function') openMessengerWindow(pendingChatBio);
            }, 150);
        }
    }
};

(function syncNativeIdentityOnce() {
    var hasNat = window.MsbNative &&
        typeof window.MsbNative.setIdentity === 'function';
    if (!hasNat) return;
    var u = currentUser || localStorage.getItem('journal_user') || '';
    var c = currentCallsign || localStorage.getItem('journal_callsign') || '';
    if (u || c) {
        window.MsbNative.setIdentity(u, c, API_ORIGIN);
    }
})();

initApp();

async function initNativeFcmPush() {
    try {
        const cap = window.Capacitor;
        if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
        const PushNotifications = cap.Plugins && cap.Plugins.PushNotifications;
        if (!PushNotifications) return;

        let perm = await PushNotifications.checkPermissions();
        if (perm.receive !== 'granted') {
            perm = await PushNotifications.requestPermissions();
        }
        if (perm.receive !== 'granted') return;

        PushNotifications.addListener('registration', function(tokenObj) {
            if (!tokenObj || !tokenObj.value) return;
            localStorage.setItem('msb_fcm_token', tokenObj.value);
            sendFcmTokenToServer(tokenObj.value);
        });

        PushNotifications.addListener('pushNotificationReceived', function() {
            if (typeof connectWS === 'function') connectWS(true);
        });

        PushNotifications.addListener('pushNotificationActionPerformed', function() {
            if (typeof connectWS === 'function') connectWS(true);
        });

        await PushNotifications.register();
        const cachedTok = localStorage.getItem('msb_fcm_token');
        if (cachedTok) {
            sendFcmTokenToServer(cachedTok);
        }
    } catch (e) {}
}

function sendFcmTokenToServer(tok) {

    const token = tok || localStorage.getItem('msb_fcm_token');
    if (!token) return;
    const u = currentUser || localStorage.getItem('journal_user') || 'ГОСТЬ';
    const c = currentCallsign || localStorage.getItem('journal_callsign') || '';
    const th = localStorage.getItem('msb_app_theme') || 'military';
    const snd = localStorage.getItem('msb_sound_id') || 'alarm1';
    fetch('/api/fcm/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: u, callsign: c, token: token, theme: th, soundId: snd })
    }).catch(function() {});
}

function checkApkRemoteUpdate() {
    syncMsbActualAppLink();
}
window.downloadMsbApkDirect = openMsbAppUpdateLink;
window.manualCheckApkUpdate = openMsbAppUpdateLink;


var msbCall = {
    pc: null,
    lkRoom: null,
    stream: null,
    partner: '',
    state: 'idle',
    muted: false,
    speaker: true,
    timer: null,
    ringTimer: null,
    waitTimer: null,
    startTs: 0,
    offer: null,
    callId: '',
    iceQueue: [],
    minimized: false,
    isVideo: false,
    isGroup: false,
    facingMode: 'user',
    controlsCollapsed: true
};

async function connectMsbCallToLiveKit(callRoomId, withVideo) {
    var me = getMsbCallerName();
    var stEl = document.getElementById('msb-call-status');
    if (stEl && msbCall.state !== 'connected') stEl.textContent = '🔄 Подключение к SFU...';

    if (!window.LivekitClient && typeof ensureLiveKitScriptLoaded === 'function') {
        await ensureLiveKitScriptLoaded();
    }
    var LK = window.LivekitClient;
    if (!LK) throw new Error('Клиент LiveKit не загружен');

    var baseOrig = window.API_ORIGIN || location.origin;
    var res = await fetch(baseOrig + '/api/livekit/token?roomId=' + encodeURIComponent(callRoomId) + '&user=' + encodeURIComponent(me) + '&t=' + Date.now());
    var auth = await res.json();
    if (!auth || !auth.ok || !auth.token) throw new Error('Ошибка токена SFU');

    if (msbCall.lkRoom) {
        try { await msbCall.lkRoom.disconnect(); } catch (e) {}
        msbCall.lkRoom = null;
    }

    var slowNet = (typeof isSlowEdgeConnection === 'function') && isSlowEdgeConnection();
    var room = new LK.Room({
        adaptiveStream: true,
        dynacast: true,
        videoCaptureDefaults: {
            resolution: slowNet ? LK.VideoPresets.h540.resolution : LK.VideoPresets.h720.resolution,
            facingMode: msbCall.facingMode || 'user'
        },
        publishDefaults: {
            simulcast: true,
            videoEncoding: {
                maxBitrate: slowNet ? 700000 : 1800000,
                maxFramerate: slowNet ? 20 : 30
            },
            videoSimulcastLayers: [
                LK.VideoPresets.h360,
                LK.VideoPresets.h180
            ],
            degradationPreference: 'maintain-framerate'
        }
    });

    msbCall.lkRoom = room;

    function attachRemoteTrack(track, pub, participant) {
        if (!track) return;
        ensureMsbCallModal();
        var pid = (participant && participant.identity) ? participant.identity : 'peer';
        var pName = (participant && (participant.name || participant.identity)) || msbCall.partner || 'Боец';
        var safePid = String(pid).replace(/[^a-zA-Z0-9а-яА-ЯёЁ_-]/g, '_');

        if (track.kind === 'video') {
            var grid = document.getElementById('msb-call-video-grid');
            if (grid) {
                var tile = document.getElementById('lk-tile-' + safePid);
                if (!tile) {
                    tile = document.createElement('div');
                    tile.id = 'lk-tile-' + safePid;
                    tile.className = 'msb-call-grid-tile';
                    tile.innerHTML = '<video autoplay playsinline muted></video><div class="msb-call-tile-name"></div>';
                    tile.querySelector('.msb-call-tile-name').textContent = pName;
                    grid.appendChild(tile);
                }
                var vEl = tile.querySelector('video');
                track.attach(vEl);
                vEl.muted = true;
                vEl.play().catch(function() {});
            }
            onMsbCallConnected();
        } else if (track.kind === 'audio') {
            var audId = 'lk-aud-' + safePid;
            var aEl = document.getElementById(audId);
            if (!aEl) {
                aEl = document.createElement('audio');
                aEl.id = audId;
                aEl.className = 'msb-call-lk-audio';
                aEl.autoplay = true;
                aEl.setAttribute('playsinline', 'true');
                document.body.appendChild(aEl);
            }
            track.attach(aEl);
            aEl.muted = false;
            aEl.volume = 1.0;
            aEl.play().catch(function() {});
            onMsbCallConnected();
            if (window.MsbNative && typeof window.MsbNative.setSpeakerphone === 'function') {
                setTimeout(function() {
                    if (msbCall.state !== 'idle') window.MsbNative.setSpeakerphone(msbCall.speaker);
                }, 300);
                setTimeout(function() {
                    if (msbCall.state !== 'idle') window.MsbNative.setSpeakerphone(msbCall.speaker);
                }, 1200);
            }
        }
    }

    room.on(LK.RoomEvent.TrackSubscribed, attachRemoteTrack);

    room.on(LK.RoomEvent.ParticipantConnected, function(participant) {
        onMsbCallConnected();
        if (participant && participant.identity && typeof window.clearMsbCallInviteBadge === 'function') {
            window.clearMsbCallInviteBadge(participant.identity);
        }
    });

    room.on(LK.RoomEvent.ParticipantDisconnected, function(participant) {
        var pid = (participant && participant.identity) ? participant.identity : '';
        var safePid = String(pid).replace(/[^a-zA-Z0-9а-яА-ЯёЁ_-]/g, '_');
        var tile = document.getElementById('lk-tile-' + safePid);
        if (tile) tile.remove();
        var aud = document.getElementById('lk-aud-' + safePid);
        if (aud) aud.remove();
    });


    room.on(LK.RoomEvent.Reconnecting, function() {
        var stRec = document.getElementById('msb-call-status');
        if (stRec && msbCall.state !== 'idle') stRec.textContent = '⏳ Слабая сеть, переподключение...';
    });

    room.on(LK.RoomEvent.Reconnected, function() {
        var stRecOk = document.getElementById('msb-call-status');
        if (stRecOk && msbCall.state === 'connected') stRecOk.textContent = '🟢 На связи';
    });

    room.on(LK.RoomEvent.Disconnected, function() {
        if (msbCall.state !== 'idle') window.endMsbAudioCall(false, 'network_fail');
    });

    var lkConnectOpts = {
        autoSubscribe: true,
        peerConnectionTimeout: 6000,
        websocketTimeout: 5500,
        rtcConfig: {
            iceServers: MSB_RTC_CFG.iceServers,
            iceTransportPolicy: 'all'
        }
    };

    try {
        await room.connect(auth.url, auth.token, lkConnectOpts);
    } catch (connErr) {
        var directLkUrl = 'wss://' + [130, 49, 211, 32].join('-') + '.sslip.io/lk';
        await room.connect(directLkUrl, auth.token, lkConnectOpts);
    }

    if (room.remoteParticipants) {
        room.remoteParticipants.forEach(function(p) {
            onMsbCallConnected();
            if (p.trackPublications) {
                p.trackPublications.forEach(function(pub) {
                    if (pub.track) attachRemoteTrack(pub.track, pub, p);
                });
            }
        });
    }

    if (window.MsbNative && typeof window.MsbNative.ensureMicPermission === 'function') {
        try { window.MsbNative.ensureMicPermission(); } catch (e) {}
    }

    await room.localParticipant.setMicrophoneEnabled(!msbCall.muted);

    if (withVideo) {
        var locVid = document.getElementById('msb-local-call-video');
        if (locVid && locVid.srcObject) {
            try { locVid.srcObject.getTracks().forEach(function(t) { t.stop(); }); } catch (e) {}
            locVid.srcObject = null;
        }
        var camPub = null;
        try {
            var frontTrack = await openMsbCallVideoTrack(msbCall.facingMode || 'user');
            if (frontTrack) {
                camPub = await room.localParticipant.publishTrack(frontTrack, {
                    name: 'camera',
                    source: LK.Track.Source.Camera,
                    simulcast: true,
                    videoEncoding: {
                        maxBitrate: slowNet ? 700000 : 1800000,
                        maxFramerate: slowNet ? 20 : 30
                    }
                });
            }
        } catch (camErr1) {
            await new Promise(function(r) { setTimeout(r, 400); });
            try {
                camPub = await room.localParticipant.setCameraEnabled(true, {
                    facingMode: msbCall.facingMode || 'user'
                });
            } catch (camErr2) {
                var stWarn = document.getElementById('msb-call-status');
                if (stWarn) stWarn.textContent = '⚠️ Камера занята (идёт аудио)';
            }
        }
        if (locVid && camPub && camPub.track) {
            camPub.track.attach(locVid);
            locVid.style.transform = (msbCall.facingMode === 'environment') ? 'none' : 'scaleX(-1)';
            locVid.play().catch(function() {});
        }
    }
}

var DOT = String.fromCharCode(46);
var MSB_TURN_IP = ['130', '49', '211', '32'].join(DOT);
var MSB_RTC_CFG = {
    iceCandidatePoolSize: 2,
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require',
    iceTransportPolicy: 'all',
    iceServers: [
        {
            urls: [
                'stun:' + MSB_TURN_IP + ':3478',
                'turn:' + MSB_TURN_IP + ':3478?transport=udp',
                'turn:' + MSB_TURN_IP + ':3478?transport=tcp'
            ],
            username: 'msb55115',
            credential: 'msb_pass_55115'
        }
    ]
};

function getMsbCallerName() {
    var name = '';
    if (typeof getActiveChatIdentity === 'function') name = getActiveChatIdentity();
    else name = currentCallsign || currentUser || localStorage.getItem('journal_callsign') || '';
    name = String(name || '').trim();
    if (name.toLowerCase() === 'админ') return 'муравей';
    return name;
}


function sendMsbCallWS(obj) {
    if (ws && ws.readyState === WebSocket.OPEN) {
        try { ws.send(JSON.stringify(obj)); } catch (e) {}
    } else {
        connectWS(true);
        setTimeout(function() {
            if (ws && ws.readyState === WebSocket.OPEN) {
                try { ws.send(JSON.stringify(obj)); } catch (e) {}
            }
        }, 600);
    }
}

function ensureMsbCallModal() {
    var m = document.getElementById('msb-audio-call-modal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'msb-audio-call-modal';
    m.className = 'custom-modal-overlay';
    m.style.zIndex = '285000';

    var box = document.createElement('div');
    box.id = 'msb-call-card-box';
    box.className = 'login-box msb-themed-card msb-call-card';

    var badge = document.createElement('div');
    badge.id = 'msb-call-badge';
    badge.className = 'msb-call-badge';
    badge.textContent = '📞 ЗАЩИЩЕННЫЙ АУДИОКАНАЛ';

    var videoStage = document.createElement('div');
    videoStage.id = 'msb-call-video-stage';
    videoStage.style.cssText = 'display:none; position:relative; width:100%; height:300px; border-radius:16px; overflow:hidden; background:#020617; margin:8px 0 10px 0; border:1.5px solid rgba(56,189,248,0.45);';
    videoStage.innerHTML =
        '<div id="msb-call-video-grid"></div>' +
        '<video id="msb-local-call-video" autoplay playsinline muted style="position:absolute; right:10px; top:10px; width:96px; height:132px; object-fit:cover; border-radius:12px; border:2px solid #22c55e; background:#0f172a; z-index:5; transform:scaleX(-1); box-shadow:0 4px 14px rgba(0,0,0,0.65);"></video>' +
        '<button type="button" id="msb-call-add-user-btn" title="Добавить бойца в звонок">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>' +
                '<circle cx="8.5" cy="7" r="4"/>' +
                '<line x1="20" y1="8" x2="20" y2="14"/>' +
                '<line x1="17" y1="11" x2="23" y2="11"/>' +
            '</svg>' +
            '<span>+</span>' +
        '</button>' +
        '<div id="msb-call-invite-badge"><span class="msb-inv-dot"></span><span id="msb-call-invite-text"></span></div>';
    var addUsrBtn = videoStage.querySelector('#msb-call-add-user-btn');
    if (addUsrBtn) {
        addUsrBtn.onclick = function(e) {
            e.stopPropagation();
            window.openMsbCallAddParticipantModal();
        };
    }

    var av = document.createElement('div');
    av.id = 'msb-call-avatar';
    av.className = 'avatar msb-themed-avatar msb-call-av';
    av.textContent = 'МС';

    var nm = document.createElement('div');
    nm.id = 'msb-call-name';
    nm.className = 'msb-themed-subname';
    nm.style.marginBottom = '4px';

    var st = document.createElement('div');
    st.id = 'msb-call-status';
    st.className = 'msb-call-status-txt';

    var incRow = document.createElement('div');
    incRow.id = 'msb-call-incoming-btns';
    incRow.className = 'msb-call-btn-row';
    incRow.style.display = 'none';

    var btnAcc = document.createElement('button');
    btnAcc.type = 'button';
    btnAcc.className = 'msb-call-btn accept';
    btnAcc.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:5px;"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>Принять';
    btnAcc.onclick = function() { window.acceptMsbAudioCall(); };

    var btnDec = document.createElement('button');
    btnDec.type = 'button';
    btnDec.className = 'msb-call-btn hangup';
    btnDec.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" style="vertical-align:middle;margin-right:5px;"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>Сброс';
    btnDec.onclick = function() { window.endMsbAudioCall(true, 'declined'); };

    incRow.appendChild(btnAcc);
    incRow.appendChild(btnDec);

    var controlsDock = document.createElement('div');
    controlsDock.id = 'msb-call-controls-dock';
    controlsDock.style.cssText = 'width:100%; display:flex; flex-direction:column; align-items:center;';

    var actRow = document.createElement('div');
    actRow.id = 'msb-call-active-btns';
    actRow.className = 'msb-call-btn-row';

    var btnMute = document.createElement('button');
    btnMute.type = 'button';
    btnMute.id = 'msb-btn-mute-call';
    btnMute.className = 'msb-call-btn ctrl';
    btnMute.textContent = '🎙️ Микрофон';
    btnMute.onclick = function() { window.toggleMsbCallMute(); };

    var btnCamFlip = document.createElement('button');
    btnCamFlip.type = 'button';
    btnCamFlip.id = 'msb-btn-flip-call';
    btnCamFlip.className = 'msb-call-btn ctrl';
    btnCamFlip.style.display = 'none';
    btnCamFlip.textContent = '🔄 Камера';
    btnCamFlip.onclick = function() { window.switchMsbCallCamera(); };
    var btnSpk = document.createElement('button');
    btnSpk.type = 'button';
    btnSpk.id = 'msb-btn-spk-call';
    btnSpk.className = 'msb-call-btn ctrl active-spk';
    btnSpk.textContent = '🔊 Громкая';
    btnSpk.onclick = function() { window.toggleMsbCallSpeaker(); };

    var btnEnd = document.createElement('button');
    btnEnd.type = 'button';
    btnEnd.className = 'msb-call-btn hangup';
    btnEnd.textContent = '☎️ Завершить';
    btnEnd.onclick = function() { window.endMsbAudioCall(true, 'hangup'); };

    actRow.appendChild(btnMute);
    actRow.appendChild(btnCamFlip);
    actRow.appendChild(btnSpk);
    actRow.appendChild(btnEnd);

    var btnMin = document.createElement('button');
    btnMin.type = 'button';
    btnMin.id = 'msb-call-min-btn';
    btnMin.textContent = '🔽 Свернуть в чат';
    btnMin.style.cssText = 'margin-top:10px; padding:8px 14px; border-radius:10px; background:rgba(56,189,248,0.18); border:1px solid #38bdf8; color:#38bdf8; font-weight:800; font-size:13px; cursor:pointer; width:100%;';
    btnMin.onclick = function() { window.toggleMsbCallMinimize(true); };

    controlsDock.appendChild(actRow);
    controlsDock.appendChild(btnMin);

    var MSB_CALL_SVGS = {
        plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
        close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
        micOn: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
        micOff: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
        camFlip: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7h-3l-2-2H9L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M15 13a3 3 0 1 1-2.83-2.99"/><polyline points="15 8 15 11 12 11"/></svg>',
        spkOn: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
        spkOff: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
        fitToggle: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
        chatMin: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
        endCall: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="22" y1="2" x2="2" y2="22"/></svg>'
    };

    window.MSB_CALL_SVGS = MSB_CALL_SVGS;

    var videoBottomHub = document.createElement('div');
    videoBottomHub.id = 'msb-video-bottom-hub';
    videoBottomHub.style.cssText = 'display:none; position:absolute; bottom:6px; left:50%; transform:translateX(-50%); z-index:25; flex-direction:row; align-items:center; gap:8px; background:rgba(15,23,42,0.88); border:1.5px solid rgba(56,189,248,0.55); border-radius:999px; padding:5px 10px; box-shadow:0 8px 24px rgba(0,0,0,0.8); max-width:96vw;';
    videoBottomHub.innerHTML =
        '<button type="button" id="msb-vid-plus-toggle" style="width:40px;height:40px;min-width:40px;margin:0;padding:0;border-radius:50%;background:linear-gradient(135deg,#0284c7,#0369a1);border:1.5px solid #38bdf8;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;">' + MSB_CALL_SVGS.plus + '</button>' +
        '<div id="msb-vid-horizontal-drawer" style="display:none; flex-direction:row; align-items:center; gap:8px;">' +
            '<button type="button" id="msb-vid-mini-mute" style="width:40px;height:40px;min-width:40px;margin:0;padding:0;border-radius:50%;background:rgba(30,41,59,0.95);border:1.5px solid #38bdf8;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;" title="Микрофон">' + MSB_CALL_SVGS.micOn + '</button>' +
            '<button type="button" id="msb-vid-mini-flip" style="width:40px;height:40px;min-width:40px;margin:0;padding:0;border-radius:50%;background:rgba(30,41,59,0.95);border:1.5px solid #38bdf8;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;" title="Перевернуть камеру">' + MSB_CALL_SVGS.camFlip + '</button>' +
            '<button type="button" id="msb-vid-mini-spk" style="width:40px;height:40px;min-width:40px;margin:0;padding:0;border-radius:50%;background:rgba(22,101,52,0.95);border:1.5px solid #4ade80;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;" title="Громкая связь">' + MSB_CALL_SVGS.spkOn + '</button>' +
            '<button type="button" id="msb-vid-mini-fit" style="width:40px;height:40px;min-width:40px;margin:0;padding:0;border-radius:50%;background:rgba(30,41,59,0.95);border:1.5px solid #38bdf8;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;" title="Масштаб видео (Весь экран / Целиком)">' + MSB_CALL_SVGS.fitToggle + '</button>' +
            '<button type="button" id="msb-vid-mini-chat" style="width:40px;height:40px;min-width:40px;margin:0;padding:0;border-radius:50%;background:rgba(30,41,59,0.95);border:1.5px solid #38bdf8;color:#38bdf8;display:flex;align-items:center;justify-content:center;cursor:pointer;" title="Свернуть в чат">' + MSB_CALL_SVGS.chatMin + '</button>' +
        '</div>' +
        '<button type="button" id="msb-vid-mini-hangup" style="width:40px;height:40px;min-width:40px;margin:0;padding:0;border-radius:50%;background:#dc2626;border:1.5px solid #f87171;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;" title="Завершить">' + MSB_CALL_SVGS.endCall + '</button>';

    var aud = document.createElement('audio');
    aud.id = 'msb-remote-call-audio';
    aud.autoplay = true;
    aud.setAttribute('playsinline', 'true');
    aud.style.cssText = 'width:1px;height:1px;opacity:0.01;position:absolute;pointer-events:none;';

    box.appendChild(badge);
    box.appendChild(videoStage);
    box.appendChild(av);
    box.appendChild(nm);
    box.appendChild(st);
    box.appendChild(incRow);
    box.appendChild(controlsDock);
    box.appendChild(videoBottomHub);
    box.appendChild(aud);
    m.appendChild(box);
    document.body.appendChild(m);
    document.getElementById('msb-vid-plus-toggle').onclick = function(e) {
        e.stopPropagation();
        window.toggleMsbCallControlsPanel();
    };
    document.getElementById('msb-vid-mini-mute').onclick = function(e) {
        e.stopPropagation();
        window.toggleMsbCallMute();
    };
    document.getElementById('msb-vid-mini-flip').onclick = function(e) {
        e.stopPropagation();
        window.switchMsbCallCamera();
    };
    document.getElementById('msb-vid-mini-spk').onclick = function(e) {
        e.stopPropagation();
        window.toggleMsbCallSpeaker();
    };
    document.getElementById('msb-vid-mini-fit').onclick = function(e) {
        e.stopPropagation();
        window.toggleMsbCallVideoFit();
    };
    document.getElementById('msb-vid-mini-chat').onclick = function(e) {
        e.stopPropagation();
        window.toggleMsbCallMinimize(true);
    };
    document.getElementById('msb-vid-mini-hangup').onclick = function(e) {
        e.stopPropagation();
        window.endMsbAudioCall(true, 'hangup');
    };

    if (!document.getElementById('msb-call-mini-pill')) {
        var pill = document.createElement('div');
        pill.id = 'msb-call-mini-pill';
        pill.style.cssText = 'display:none; position:fixed; top:max(10px, env(safe-area-inset-top)); left:50%; transform:translateX(-50%); z-index:290000; background:linear-gradient(135deg,#064e3b,#022c22); border:1.5px solid #4ade80; border-radius:999px; padding:6px 12px; align-items:center; gap:10px; box-shadow:0 6px 20px rgba(0,0,0,0.75); color:#f8fafc; font-size:13px; font-weight:800; cursor:pointer; max-width:92vw;';
        pill.innerHTML =
            '<span style="width:9px;height:9px;border-radius:50%;background:#4ade80;flex-shrink:0;"></span>' +
            '<span id="msb-mini-pill-text" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">📞 На связи</span>' +
            '<button type="button" id="msb-mini-pill-mute" style="width:auto;padding:4px 8px;margin:0;border-radius:999px;background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.25);color:#fff;font-size:12px;">🎙️</button>' +
            '<button type="button" id="msb-mini-pill-end" style="width:auto;padding:4px 9px;margin:0;border-radius:999px;background:#dc2626;border:none;color:#fff;font-size:12px;font-weight:900;">☎️</button>';

        pill.onclick = function(e) {
            if (e.target && (e.target.id === 'msb-mini-pill-mute' || e.target.id === 'msb-mini-pill-end')) return;
            window.toggleMsbCallMinimize(false);
        };
        document.body.appendChild(pill);

        document.getElementById('msb-mini-pill-mute').onclick = function(e) {
            e.stopPropagation();
            window.toggleMsbCallMute();
        };
        document.getElementById('msb-mini-pill-end').onclick = function(e) {
            e.stopPropagation();
            window.endMsbAudioCall(true, 'hangup');
        };
    }

    return m;
}

window.toggleMsbCallMinimize = function(minimize) {
    if (msbCall.state === 'idle') return;
    msbCall.minimized = (typeof minimize === 'boolean') ? minimize : !msbCall.minimized;
    var modal = document.getElementById('msb-audio-call-modal');
    var pill = document.getElementById('msb-call-mini-pill');
    if (modal) modal.style.display = msbCall.minimized ? 'none' : 'flex';

    // При разворачивании видеозвонка принудительно запускаем локальное и удалённое видео, чтобы картинка не висела
    if (!msbCall.minimized && msbCall.isVideo) {
        document.querySelectorAll('#msb-call-video-grid video').forEach(function(rv) {
            rv.play().catch(function() {});
        });
        var lv = document.getElementById('msb-local-call-video');
        if (lv && msbCall.stream) {
            var lTracks = msbCall.stream.getVideoTracks();
            if (lTracks.length > 0) {
                lTracks[0].enabled = true;
                lv.srcObject = new MediaStream(lTracks);
            }
            lv.play().catch(function() {});
        }
    }

    if (pill) {
        pill.style.display = msbCall.minimized ? 'flex' : 'none';
        var pTxt = document.getElementById('msb-mini-pill-text');
        var stEl = document.getElementById('msb-call-status');
        var ico = msbCall.isVideo ? '🎥 ' : '📞 ';
        if (pTxt) {
            pTxt.textContent = ico + (msbCall.partner || '') + (stEl ? (' • ' + stEl.textContent.replace(/^🟢\s*На связи\s*•\s*/, '')) : '');
        }
    }
};

function startMsbRing(isIncoming) {
    stopMsbRing();
    var ringStartedAt = Date.now();

    var beep = function() {
        if ((msbCall.state !== 'calling' && msbCall.state !== 'incoming') || (Date.now() - ringStartedAt > 46000)) {
            stopMsbRing();
            return;
        }
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') audioCtx.resume();
        } catch (e) {}

        if (isIncoming) {
            playSoundById('nice1', true);
        } else {
            playToneNotes([
                { f: 425, t: 0.00, d: 1.0, v: 0.65, type: 'sine' }
            ]);
        }
    };
    beep();
    msbCall.ringTimer = setInterval(beep, 2600);
}

function stopMsbRing() {
    if (msbCall.ringTimer) {
        clearInterval(msbCall.ringTimer);
        msbCall.ringTimer = null;
    }
    if (window.MsbNative && typeof window.MsbNative.stopNativeRingtone === 'function') {
        try { window.MsbNative.stopNativeRingtone(); } catch (e) {}
    }
}

window.toggleMsbCallControlsPanel = function(collapse) {
    msbCall.controlsCollapsed = (typeof collapse === 'boolean') ? collapse : !msbCall.controlsCollapsed;
    var isVid = Boolean(msbCall.isVideo);
    var cardBox = document.getElementById('msb-call-card-box');
    var vStage = document.getElementById('msb-call-video-stage');
    var dock = document.getElementById('msb-call-controls-dock');
    var vidHub = document.getElementById('msb-video-bottom-hub');
    var vidDrawer = document.getElementById('msb-vid-horizontal-drawer');
    var miniFlipBtn = document.getElementById('msb-vid-mini-flip');
    var miniFitBtn = document.getElementById('msb-vid-mini-fit');
    var plusBtn = document.getElementById('msb-vid-plus-toggle');
    var badgeEl = document.getElementById('msb-call-badge');
    var nmEl = document.getElementById('msb-call-name');
    var stEl = document.getElementById('msb-call-status');

    if (dock) dock.style.display = 'none';
    if (vidHub) vidHub.style.display = 'flex';
    if (miniFlipBtn) miniFlipBtn.style.display = isVid ? 'flex' : 'none';
    if (miniFitBtn) miniFitBtn.style.display = isVid ? 'flex' : 'none';

    if (cardBox) cardBox.classList.toggle('is-audio-call-mode', !isVid);
    if (!isVid) {
        if (cardBox) {
            cardBox.style.maxWidth = '360px';
            cardBox.style.width = '94vw';
            cardBox.style.height = 'auto';
            cardBox.style.padding = '24px 20px 96px 20px';
            cardBox.style.position = 'relative';
        }
        if (badgeEl) badgeEl.style.display = 'inline-block';
        if (nmEl) { nmEl.style.position = ''; nmEl.style.top = ''; nmEl.style.left = ''; nmEl.style.background = ''; nmEl.style.padding = ''; nmEl.style.fontSize = ''; }
        if (stEl) { stEl.style.position = ''; stEl.style.top = ''; stEl.style.left = ''; stEl.style.background = ''; stEl.style.padding = ''; stEl.style.fontSize = ''; stEl.style.marginBottom = '10px'; }
     } else {
        var modalOverlay = document.getElementById('msb-audio-call-modal');
        if (modalOverlay) {
            modalOverlay.style.padding = '0';
            modalOverlay.style.background = '#000000';
        }
        if (cardBox) {
            cardBox.style.setProperty('max-width', '100vw', 'important');
            cardBox.style.setProperty('width', '100vw', 'important');
            cardBox.style.setProperty('height', '100dvh', 'important');
            cardBox.style.setProperty('max-height', '100dvh', 'important');
            cardBox.style.setProperty('padding', '0', 'important');
            cardBox.style.setProperty('margin', '0', 'important');
            cardBox.style.setProperty('border', 'none', 'important');
            cardBox.style.setProperty('border-radius', '0', 'important');
            cardBox.style.setProperty('background', '#000000', 'important');
            cardBox.style.setProperty('box-shadow', 'none', 'important');
            cardBox.style.position = 'fixed';
            cardBox.style.inset = '0';
        }
        if (vStage) {
            vStage.style.width = '100%';
            vStage.style.height = '100%';
            vStage.style.margin = '0';
            vStage.style.border = 'none';
            vStage.style.borderRadius = '0';
        }
        if (badgeEl) badgeEl.style.display = 'none';
        if (nmEl) {
            nmEl.style.display = 'block';
            nmEl.style.position = 'absolute';
            nmEl.style.top = 'max(16px, env(safe-area-inset-top))';
            nmEl.style.left = '16px';
            nmEl.style.zIndex = '30';
            nmEl.style.background = 'rgba(0, 0, 0, 0.45)';
            nmEl.style.padding = '4px 12px';
            nmEl.style.borderRadius = '10px';
            nmEl.style.fontSize = '16px';
            nmEl.style.color = '#ffffff';
        }
        if (stEl) {
            stEl.style.display = 'block';
            stEl.style.position = 'absolute';
            stEl.style.top = 'calc(max(16px, env(safe-area-inset-top)) + 34px)';
            stEl.style.left = '16px';
            stEl.style.zIndex = '30';
            stEl.style.background = 'rgba(0, 0, 0, 0.45)';
            stEl.style.padding = '3px 10px';
            stEl.style.borderRadius = '10px';
            stEl.style.fontSize = '13px';
        }
        if (vidHub) {
            vidHub.style.bottom = 'max(18px, env(safe-area-inset-bottom))';
            vidHub.style.zIndex = '35';
        }
    }

    var expanded = !msbCall.controlsCollapsed;
    if (vidDrawer) vidDrawer.style.display = expanded ? 'flex' : 'none';
    if (plusBtn && window.MSB_CALL_SVGS) {
        plusBtn.innerHTML = expanded ? window.MSB_CALL_SVGS.close : window.MSB_CALL_SVGS.plus;
    }
};

window.toggleMsbCallVideoFit = function() {
    var vids = document.querySelectorAll('#msb-call-video-grid video');
    var fitBtn = document.getElementById('msb-vid-mini-fit');
    if (!vids.length) return;
    var toContain = (vids[0].style.objectFit !== 'contain');
    vids.forEach(function(v) {
        v.style.objectFit = toContain ? 'contain' : 'cover';
    });
    if (fitBtn) {
        fitBtn.style.background = toContain ? 'rgba(2,132,199,0.95)' : 'rgba(30,41,59,0.95)';
        fitBtn.style.borderColor = toContain ? '#7dd3fc' : '#38bdf8';
    }
};
function showMsbCallModal(peerName, statusTxt, incomingWait) {
    var modal = ensureMsbCallModal();
    var isVid = Boolean(msbCall.isVideo);
    var badgeEl = document.getElementById('msb-call-badge');
    if (badgeEl) badgeEl.textContent = isVid ? '🎥 ЗАЩИЩЕННЫЙ ВИДЕОКАНАЛ' : '📞 ЗАЩИЩЕННЫЙ АУДИОКАНАЛ';
    var vStage = document.getElementById('msb-call-video-stage');
    var avWrap = document.getElementById('msb-call-avatar');
    var flipBtn = document.getElementById('msb-btn-flip-call');
    var vidHub = document.getElementById('msb-video-bottom-hub');
    if (vStage) vStage.style.display = isVid ? 'block' : 'none';
    if (avWrap) avWrap.style.display = isVid ? 'none' : 'flex';
    if (flipBtn) flipBtn.style.display = (isVid && !incomingWait) ? 'inline-block' : 'none';

    document.getElementById('msb-call-name').textContent = peerName || 'Боец';
    document.getElementById('msb-call-status').textContent = statusTxt || '';

    var avEl = document.getElementById('msb-call-avatar');
    if (avEl && typeof renderAvatarElement === 'function') {
        var avUrl = (typeof getCachedUserAvatar === 'function') ? getCachedUserAvatar(peerName, '') : '';
        renderAvatarElement(avEl, peerName, avUrl);
    }
    document.getElementById('msb-call-incoming-btns').style.display = incomingWait ? 'flex' : 'none';
    document.getElementById('msb-call-active-btns').style.display = incomingWait ? 'none' : 'flex';
    var minBtn = document.getElementById('msb-call-min-btn');
    if (minBtn) minBtn.style.display = incomingWait ? 'none' : 'block';

    if (!incomingWait) {
        msbCall.controlsCollapsed = true;
        window.toggleMsbCallControlsPanel(true);
    } else {
        var cardBox = document.getElementById('msb-call-card-box');
        if (cardBox) {
            cardBox.classList.remove('is-audio-call-mode');
            cardBox.style.maxWidth = '';
            cardBox.style.width = '';
            cardBox.style.height = '';
            cardBox.style.padding = '';
        }
        if (vStage) vStage.style.height = '260px';
        document.getElementById('msb-call-controls-dock').style.display = 'none';
        if (vidHub) vidHub.style.display = 'none';
    }

    var pill = document.getElementById('msb-call-mini-pill');
    if (msbCall.minimized && !incomingWait) {
        modal.style.display = 'none';
        if (pill) pill.style.display = 'flex';
    } else {
        msbCall.minimized = false;
        modal.style.display = 'flex';
        if (pill) pill.style.display = 'none';
    }
}

function openMsbCallContactPicker() {
    var list = (typeof friendsList !== 'undefined' && Array.isArray(friendsList))
        ? friendsList.filter(function(f) { return f && !f.isGroup; })
        : [];
    if (list.length === 0) {
        var typed = prompt('Введите позывной бойца для аудиозвонка:', '');
        if (typed && typed.trim()) window.startMsbAudioCall(typed.trim());
        return;
    }
    var picker = document.getElementById('msb-call-picker-modal');
    if (!picker) {
        picker = document.createElement('div');
        picker.id = 'msb-call-picker-modal';
        picker.className = 'modal-overlay';
        picker.style.zIndex = '280000';
        var pBox = document.createElement('div');
        pBox.className = 'modal-box msb-themed-card';
        var hdr = document.createElement('h3');
        hdr.className = 'msb-themed-title';
        hdr.innerHTML = '<span>📞 Кому позвонить?</span>';
        var clsBtn = document.createElement('button');
        clsBtn.className = 'modal-close';
        clsBtn.innerHTML = '&times;';
        clsBtn.onclick = function() { picker.style.display = 'none'; };
        hdr.appendChild(clsBtn);
        var pList = document.createElement('div');
        pList.id = 'msb-call-picker-list';
        pList.className = 'modal-list';
        pBox.appendChild(hdr);
        pBox.appendChild(pList);
        picker.appendChild(pBox);
        document.body.appendChild(picker);
    }
    var container = document.getElementById('msb-call-picker-list');
    container.innerHTML = '';
    list.forEach(function(c) {
        var item = document.createElement('div');
        item.className = 'modal-item';
        var stSpan = document.createElement('span');
        stSpan.textContent = (c.online ? '🟢 ' : '⚫ ') + c.name;
        var icoSpan = document.createElement('span');
        icoSpan.textContent = '📞';
        item.appendChild(stSpan);
        item.appendChild(icoSpan);
        item.onclick = function() {
            picker.style.display = 'none';
            window.startMsbAudioCall(c.name);
        };
        container.appendChild(item);
    });
    picker.style.display = 'flex';
}

function createMsbPeer(partnerName) {
    var me = getMsbCallerName();
    var pc;
    try {
        pc = new RTCPeerConnection(MSB_RTC_CFG);
    } catch (cfgErr) {
        pc = new RTCPeerConnection({ iceServers: [] });
    }
    msbCall.pc = pc;

    pc.onicecandidate = function(ev) {
        if (ev.candidate) {
            sendMsbCallWS({ type: 'call_ice', from: me, to: partnerName, candidate: ev.candidate });
        }
    };

    pc.ontrack = function(ev) {
        ensureMsbCallModal();
        if (ev.receiver && typeof ev.receiver.playoutDelayHint !== 'undefined') {
            ev.receiver.playoutDelayHint = 0.08;
        }
        var firstStream = (ev.streams && ev.streams.length > 0) ? ev.streams.at(0) : null;
        var remStream = firstStream || new MediaStream([ev.track]);

        if (ev.track && ev.track.kind === 'video') {
            var vEl = document.getElementById('msb-remote-call-video');
            if (vEl) {
                vEl.srcObject = remStream;
                vEl.muted = true;
                vEl.play().catch(function() {});
            }
            return;
        }

        var a = document.getElementById('msb-remote-call-audio');
        if (!a) return;
        a.srcObject = remStream;
        a.muted = false;
        a.volume = 1.0;

        // Программный усилитель голоса собеседника для громкой связи
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            if (msbCall._gainNode) {
                msbCall._gainNode.gain.value = msbCall.speaker ? 2.4 : 1.15;
            } else {
                var srcNode = audioCtx.createMediaStreamSource(remStream);
                var gainNode = audioCtx.createGain();
                gainNode.gain.value = msbCall.speaker ? 2.2 : 1.15;
                srcNode.connect(gainNode);
                gainNode.connect(audioCtx.destination);
                msbCall._gainNode = gainNode;
                a.muted = true; // звук идёт через усиленный канал AudioContext без дублирования
            }
        } catch (ampErr) {
            a.muted = false;
        }

        var tryPlay = function() {
            a.play().catch(function() {
                setTimeout(function() { a.play().catch(function() {}); }, 350);
            });
        };
         tryPlay();
        if (ev.track) {
            ev.track.onunmute = tryPlay;
        }
    };

    var triggerCallIceRestart = async function() {
        if (!msbCall.pc || msbCall.pc !== pc || msbCall.state === 'idle') return;
        var now = Date.now();
        if (msbCall._lastIceRestart && (now - msbCall._lastIceRestart < 4000)) return;
        msbCall._lastIceRestart = now;
        try {
            if (typeof pc.restartIce === 'function') pc.restartIce();
            if (pc.signalingState === 'stable') {
                var reOffer = await pc.createOffer({
                    iceRestart: true,
                    offerToReceiveAudio: true,
                    offerToReceiveVideo: msbCall.isVideo
                });
                await pc.setLocalDescription(reOffer);
                sendMsbCallWS({
                    type: 'call_renegotiate',
                    from: me,
                    to: partnerName,
                    sdp: pc.localDescription
                });
            }
        } catch (e) {}
    };

    pc.oniceconnectionstatechange = function() {
        if (!msbCall.pc) return;
        var ice = msbCall.pc.iceConnectionState;
        if (ice === 'checking') {
            var stChk = document.getElementById('msb-call-status');
            if (stChk && msbCall.state !== 'connected') stChk.textContent = '🔄 Пробиваем канал (TURN :3478)...';
        } else if (ice === 'connected' || ice === 'completed') {
            if (msbCall.discTimer) { clearTimeout(msbCall.discTimer); msbCall.discTimer = null; }
            onMsbCallConnected();
            startMsbCallAdaptiveLoop(pc);
        } else if (ice === 'disconnected') {
            var stEl = document.getElementById('msb-call-status');
            if (stEl) stEl.textContent = '⏳ Слабая сеть, перестроение канала...';
            setTimeout(function() {
                if (msbCall.pc === pc && pc.iceConnectionState === 'disconnected') {
                    triggerCallIceRestart();
                }
            }, 1800);
            if (msbCall.discTimer) clearTimeout(msbCall.discTimer);
            msbCall.discTimer = setTimeout(function() {
                if (msbCall.pc && (msbCall.pc.iceConnectionState === 'disconnected' || msbCall.pc.iceConnectionState === 'failed')) {
                    window.endMsbAudioCall(true, 'network_fail');
                }
            }, 25000);
        } else if (ice === 'failed') {
            triggerCallIceRestart();
            if (msbCall.discTimer) clearTimeout(msbCall.discTimer);
            msbCall.discTimer = setTimeout(function() {
                if (msbCall.pc === pc && pc.iceConnectionState === 'failed') {
                    window.endMsbAudioCall(true, 'network_fail');
                }
            }, 12000);
        }
    };

    pc.onconnectionstatechange = function() {
        if (!msbCall.pc) return;
        var st = msbCall.pc.connectionState;
        if (st === 'connected') {
            onMsbCallConnected();
        } else if (st === 'closed' && msbCall.state !== 'idle') {
            window.endMsbAudioCall(true, 'network_fail');
        }
    };

    return pc;
}

var MSB_CALL_TIERS = [
    { vBitrate: 1600000, vMin: 550000, aBitrate: 64000, scale: 1.0,  fps: 28 },
    { vBitrate: 900000,  vMin: 320000, aBitrate: 48000, scale: 1.15, fps: 24 },
    { vBitrate: 450000,  vMin: 160000, aBitrate: 32000, scale: 1.5,  fps: 18 },
    { vBitrate: 200000,  vMin: 80000,  aBitrate: 24000, scale: 2.0,  fps: 14 },
    { vBitrate: 95000,   vMin: 45000,  aBitrate: 18000, scale: 2.75, fps: 10 }
];

function applyMsbCallTier(pc, tierIdx) {
    var t = MSB_CALL_TIERS[tierIdx] || MSB_CALL_TIERS[1];
    try {
        pc.getSenders().forEach(function(sender) {
            if (!sender.track) return;
            var params = sender.getParameters();
            if (!params.encodings || !params.encodings.length) params.encodings = [{}];
            if (sender.track.kind === 'video') {
                if ('contentHint' in sender.track) sender.track.contentHint = 'motion';
                params.encodings[0].maxBitrate = t.vBitrate;
                params.encodings[0].minBitrate = t.vMin;
                params.encodings[0].maxFramerate = t.fps;
                params.encodings[0].scaleResolutionDownBy = t.scale;
                params.encodings[0].networkPriority = 'medium';
                params.encodings[0].priority = 'medium';
                params.degradationPreference = 'maintain-framerate';
            } else if (sender.track.kind === 'audio') {
                params.encodings[0].maxBitrate = t.aBitrate;
                params.encodings[0].networkPriority = 'high';
                params.encodings[0].priority = 'high';
            }
            sender.setParameters(params).catch(function() {});
        });
    } catch (e) {}
}

function startMsbCallAdaptiveLoop(pc) {
    if (msbCall.statsTimer) clearInterval(msbCall.statsTimer);
    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    var eff = conn ? String(conn.effectiveType || '').toLowerCase() : '';
    var dl = conn ? Number(conn.downlink || 10) : 10;
    var tier = (eff === '2g' || eff === 'slow-2g' || dl <= 0.3) ? 4 : ((eff === '3g' || dl <= 1.4) ? 2 : 1);
    var goodStreak = 0, prevSent = 0, prevLost = 0;
    applyMsbCallTier(pc, tier);

    msbCall.statsTimer = setInterval(async function() {
        if (!msbCall.pc || msbCall.pc !== pc || msbCall.state === 'idle') {
            clearInterval(msbCall.statsTimer);
            msbCall.statsTimer = null;
            return;
        }
        try {
            var stats = await pc.getStats();
            var rtt = 0, sent = 0, lost = 0, availOut = 0;
            stats.forEach(function(rep) {
                if (rep.type === 'outbound-rtp') sent += (rep.packetsSent || 0);
                if (rep.type === 'remote-inbound-rtp') {
                    lost += (rep.packetsLost || 0);
                    if (rep.roundTripTime) rtt = Math.max(rtt, rep.roundTripTime);
                }
                if (rep.type === 'candidate-pair' && rep.state === 'succeeded') {
                    availOut = rep.availableOutgoingBitrate || 0;
                    if (!rtt && rep.currentRoundTripTime) rtt = rep.currentRoundTripTime;
                }
            });
            var dSent = Math.max(0, sent - prevSent);
            var dLost = Math.max(0, lost - prevLost);
            prevSent = sent; prevLost = lost;
            var lossRate = (dSent + dLost) > 0 ? (dLost / (dSent + dLost)) : 0;
            var curTarget = MSB_CALL_TIERS[tier].vBitrate;

            var severeCongestion = (lossRate > 0.09) || (rtt > 0.55);
            var mildCongestion = (lossRate > 0.035) || (rtt > 0.30) || (msbCall.isVideo && availOut > 0 && availOut < curTarget * 0.72);

            if (severeCongestion && tier < MSB_CALL_TIERS.length - 1) {
                tier = Math.min(MSB_CALL_TIERS.length - 1, tier + 2);
                goodStreak = 0;
                applyMsbCallTier(pc, tier);
            } else if (mildCongestion && tier < MSB_CALL_TIERS.length - 1) {
                tier++;
                goodStreak = 0;
                applyMsbCallTier(pc, tier);
            } else if (lossRate < 0.015 && (rtt === 0 || rtt < 0.22) && tier > 0) {
                goodStreak++;
                if (goodStreak >= 4) {
                    tier--;
                    goodStreak = 0;
                    applyMsbCallTier(pc, tier);
                }
            } else {
                goodStreak = 0;
            }
        } catch (e) {}
    }, 1500);
}

function onMsbCallConnected() {


    if (msbCall.state === 'connected') return;
    msbCall.state = 'connected';
    stopMsbRing();
    if (msbCall.waitTimer) { clearTimeout(msbCall.waitTimer); msbCall.waitTimer = null; }
    if (window.MsbNative && typeof window.MsbNative.setSpeakerphone === 'function') {
        try { window.MsbNative.setSpeakerphone(msbCall.speaker); } catch (e) {}
        setTimeout(function() {
            if (msbCall.state === 'connected' && window.MsbNative) {
                try { window.MsbNative.setSpeakerphone(msbCall.speaker); } catch (e) {}
            }
        }, 450);
    }
    var a = document.getElementById('msb-remote-call-audio');

    if (a && a.paused && a.srcObject) a.play().catch(function() {});
    msbCall.startTs = Date.now();
    document.getElementById('msb-call-status').textContent = '🟢 На связи • 00:00';
    if (msbCall.timer) clearInterval(msbCall.timer);

    msbCall.timer = setInterval(function() {
        var sec = Math.floor((Date.now() - msbCall.startTs) / 1000);
        var mm = String(Math.floor(sec / 60)).padStart(2, '0');
        var ss = String(sec % 60).padStart(2, '0');
        var el = document.getElementById('msb-call-status');
        if (el) el.textContent = '🟢 На связи • ' + mm + ':' + ss;
        var pillTxt = document.getElementById('msb-mini-pill-text');
        if (pillTxt) pillTxt.textContent = '📞 ' + (msbCall.partner || '') + ' • ' + mm + ':' + ss;
    }, 1000);
}
async function openMsbCallVideoTrack(facing) {
    var base = { width: { ideal: 640, max: 960 }, height: { ideal: 480, max: 720 }, aspectRatio: { ideal: 1.3333 }, frameRate: { ideal: 24, max: 30 } };
    try {
        var s1 = await navigator.mediaDevices.getUserMedia({ video: Object.assign({}, base, { facingMode: { exact: facing } }), audio: false });
        if (s1 && s1.getVideoTracks().length > 0) return s1.getVideoTracks()[0];
    } catch (e1) {}

    try {
        var devs = await navigator.mediaDevices.enumerateDevices();
        var cams = devs.filter(function(d) { return d.kind === 'videoinput'; });
        if (cams.length > 0) {
            var wantFront = (facing === 'user');
            var pick = cams.find(function(d) {
                var l = String(d.label || '').toLowerCase();
                return wantFront
                    ? (l.indexOf('front') !== -1 || l.indexOf('user') !== -1 || l.indexOf('передн') !== -1)
                    : (l.indexOf('back') !== -1 || l.indexOf('rear') !== -1 || l.indexOf('environment') !== -1 || l.indexOf('задн') !== -1);
            }) || (wantFront ? cams[0] : cams[cams.length - 1]);
            if (pick && pick.deviceId) {
                var s2 = await navigator.mediaDevices.getUserMedia({ video: Object.assign({}, base, { deviceId: { exact: pick.deviceId } }), audio: false });
                if (s2 && s2.getVideoTracks().length > 0) return s2.getVideoTracks()[0];
            }
        }
    } catch (e2) {}

    var s3 = await navigator.mediaDevices.getUserMedia({ video: Object.assign({}, base, { facingMode: facing }), audio: false });
    return s3.getVideoTracks()[0];
}

async function getMsbMicStream(withVideo) {
    if (window.MsbNative && typeof window.MsbNative.ensureMicPermission === 'function') {
        var granted = false;
        try { granted = Boolean(window.MsbNative.ensureMicPermission()); } catch (e) {}
        if (!granted) {
            for (var i = 0; i < 25; i++) {
                await new Promise(function(r) { setTimeout(r, 400); });
                try { if (window.MsbNative.ensureMicPermission()) { granted = true; break; } } catch (e2) {}
            }
        }
    }
    var audioStream = null;
    try {
        audioStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, sampleRate: 48000 },
            video: false
        });
    } catch (e1) {
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    }
    if (!withVideo) return audioStream;

    try {
        var vTrack = await openMsbCallVideoTrack(msbCall.facingMode || 'user');
        if (vTrack) audioStream.addTrack(vTrack);
    } catch (vErr) {
        audioStream.getTracks().forEach(function(t) { try { t.stop(); } catch (e) {} });
        throw vErr;
    }
    return audioStream;
}

window.switchMsbCallCamera = async function() {
    if (!msbCall.isVideo || !msbCall.lkRoom || !msbCall.lkRoom.localParticipant) return;
    var nextFacing = (msbCall.facingMode === 'user') ? 'environment' : 'user';
    var localVid = document.getElementById('msb-local-call-video');
    var LK = window.LivekitClient;
    try {
        var oldCamPub = null;
        msbCall.lkRoom.localParticipant.videoTrackPublications.forEach(function(pub) {
            if (pub && pub.track) {
                oldCamPub = pub;
                try { pub.track.detach(); } catch (e) {}
                try { pub.track.stop(); } catch (e) {}
            }
        });
        if (oldCamPub && oldCamPub.track) {
            await msbCall.lkRoom.localParticipant.unpublishTrack(oldCamPub.track, true);
        }

        var newTrack = await openMsbCallVideoTrack(nextFacing);
        if (newTrack) {
            var newPub = await msbCall.lkRoom.localParticipant.publishTrack(newTrack, {
                name: 'camera',
                source: LK ? LK.Track.Source.Camera : undefined
            });
            msbCall.facingMode = nextFacing;
            if (localVid && newPub && newPub.track) {
                newPub.track.attach(localVid);
                localVid.style.transform = (nextFacing === 'user') ? 'scaleX(-1)' : 'none';
                localVid.play().catch(function() {});
            }
        }
    } catch (e) {}
};

window.startMsbAudioCall = async function(targetName, isVideoCall) {
    var me = getMsbCallerName();
    if (!me) return alert('Сначала войдите под своим позывным!');
    var callModalEl = document.getElementById('msb-audio-call-modal');
    var isCallUiHidden = !callModalEl || callModalEl.style.display === 'none';
    if (msbCall.state !== 'idle') {
        if (isCallUiHidden && !msbCall.minimized) {
            window.endMsbAudioCall(false);
        } else {
            return;
        }
    }
    if (msbCall._startingLock && (Date.now() - msbCall._startingLock < 1200)) return;
    msbCall._startingLock = Date.now();
    var partner = String(targetName || '').trim();
    if (!partner && typeof isCurrentGroup !== 'undefined' && !isCurrentGroup && typeof currentPartner !== 'undefined' && currentPartner) {
        partner = currentPartner;
    }
    if (!partner || (typeof isCurrentGroup !== 'undefined' && isCurrentGroup && !targetName)) {
        openMsbCallContactPicker(Boolean(isVideoCall));
        return;
    }
    partner = partner.replace(/^👥\s*/, '').trim();
    if (partner.toLowerCase() === me.toLowerCase()) return alert('Нельзя позвонить самому себе!');

    unlockMobileFeatures();
    if (typeof stopActiveMsbAudio === 'function') stopActiveMsbAudio();
    msbCall.partner = partner;
    msbCall.state = 'calling';
    msbCall.muted = false;
    msbCall.speaker = true;
    msbCall.isVideo = Boolean(isVideoCall);
    msbCall.facingMode = 'user';
    msbCall.callId = 'call_' + Date.now();
    msbCall.iceQueue = [];
    syncMsbCallControls();
    showMsbCallModal(partner, msbCall.isVideo ? '🎥 Видеовызов абонента...' : '📡 Вызов абонента...', false);
    startMsbRing(false);

    try {
        var offerPayload = {
            type: 'call_offer',
            callId: msbCall.callId,
            from: me,
            to: partner,
            isVideo: msbCall.isVideo,
            sdp: { type: 'sfu' }
        };
        sendMsbCallWS(offerPayload);
        fetch('/api/call/offer', {
            method: 'POST',
            keepalive: true,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(offerPayload)
        }).catch(function() {});

        await connectMsbCallToLiveKit(msbCall.callId, msbCall.isVideo);

        msbCall.waitTimer = setTimeout(function() {
            if (msbCall.state === 'calling') {
                stopMsbRing();
                playToneNotes([
                    { f: 480, t: 0.00, d: 0.22, v: 0.8, type: 'sawtooth' },
                    { f: 360, t: 0.26, d: 0.22, v: 0.8, type: 'sawtooth' },
                    { f: 280, t: 0.52, d: 0.35, v: 0.85, type: 'sawtooth' }
                ]);
                var stEl = document.getElementById('msb-call-status');
                if (stEl) {
                    stEl.style.color = '#ef4444';
                    stEl.textContent = '📵 Боец МСБ-55115 недоступен';
                }
                window.endMsbAudioCall(true, 'timeout', 3000);
            }
        }, 45000);

    } catch (sfuErr) {
        alert('❌ Ошибка подключения к SFU: ' + (sfuErr && sfuErr.message ? sfuErr.message : 'сбой'));
        window.endMsbAudioCall(true, 'error');
    }
};

window.acceptMsbAudioCall = async function() {
    if (msbCall.state !== 'incoming') return;
    msbCall.offer = null;
    msbCall.state = 'connecting';

    var me = getMsbCallerName();
    unlockMobileFeatures();
    if (typeof stopActiveMsbAudio === 'function') stopActiveMsbAudio();
    stopMsbRing();
    showMsbCallModal(msbCall.partner, '🔄 Подключение к SFU...', false);

    var audEl = document.getElementById('msb-remote-call-audio');
    if (audEl) { audEl.muted = false; audEl.play().catch(function() {}); }

    try {
        if (!msbCall.callId) {
            var pRes = await fetch('/api/call/pending?user=' + encodeURIComponent(me) + '&t=' + Date.now());
            var pData = await pRes.json();
            if (pData && pData.ok && pData.offerMsg && pData.offerMsg.callId) {
                msbCall.callId = pData.offerMsg.callId;
                msbCall.isVideo = Boolean(pData.offerMsg.isVideo);
                msbCall.isGroup = Boolean(pData.offerMsg.isGroup);
            }
        }

        if (!msbCall.callId) {
            throw new Error('Вызов уже завершён или не найден');
        }

        sendMsbCallWS({
            type: 'call_answer',
            callId: msbCall.callId,
            from: me,
            to: msbCall.partner,
            sdp: { type: 'sfu' }
        });

        await connectMsbCallToLiveKit(msbCall.callId, msbCall.isVideo);
    } catch (sfuErr) {
        alert('❌ Сбой при ответе через SFU: ' + (sfuErr && sfuErr.message ? sfuErr.message : 'сбой'));
        window.endMsbAudioCall(true, 'error');
    }
};

function syncMsbCallControls() {
    ensureMsbCallModal();
    var mBtn = document.getElementById('msb-btn-mute-call');
    var sBtn = document.getElementById('msb-btn-spk-call');
    if (mBtn) {
        mBtn.textContent = msbCall.muted ? '🔇 Выкл.' : '🎙️ Микрофон';
        mBtn.classList.toggle('muted', msbCall.muted);
    }
    var miniMute = document.getElementById('msb-mini-pill-mute');
    if (miniMute && window.MSB_CALL_SVGS) {
        miniMute.innerHTML = msbCall.muted ? window.MSB_CALL_SVGS.micOff : window.MSB_CALL_SVGS.micOn;
        miniMute.style.background = msbCall.muted ? '#dc2626' : 'rgba(255,255,255,0.14)';
    }
    var vidMute = document.getElementById('msb-vid-mini-mute');
    if (vidMute && window.MSB_CALL_SVGS) {
        vidMute.innerHTML = msbCall.muted ? window.MSB_CALL_SVGS.micOff : window.MSB_CALL_SVGS.micOn;
        vidMute.style.background = msbCall.muted ? '#dc2626' : 'rgba(30,41,59,0.95)';
    }
    if (sBtn) {
        sBtn.textContent = msbCall.speaker ? '🔊 Громкая' : '🔈 Телефон';
        sBtn.classList.toggle('active-spk', msbCall.speaker);
    }
    var vidSpk = document.getElementById('msb-vid-mini-spk');
    if (vidSpk && window.MSB_CALL_SVGS) {
        vidSpk.innerHTML = msbCall.speaker ? window.MSB_CALL_SVGS.spkOn : window.MSB_CALL_SVGS.spkOff;
        vidSpk.style.background = msbCall.speaker ? 'rgba(22,101,52,0.95)' : 'rgba(30,41,59,0.95)';
    }
}


window.toggleMsbCallMute = function() {
    msbCall.muted = !msbCall.muted;
    if (msbCall.lkRoom && msbCall.lkRoom.localParticipant) {
        msbCall.lkRoom.localParticipant.setMicrophoneEnabled(!msbCall.muted).catch(function() {});
    }
    syncMsbCallControls();
};


window.toggleMsbCallSpeaker = function() {
    msbCall.speaker = !msbCall.speaker;
    if (msbCall._gainNode) {
        msbCall._gainNode.gain.value = msbCall.speaker ? 2.4 : 1.15;
    }
    if (window.MsbNative && typeof window.MsbNative.setSpeakerphone === 'function') {
        try { window.MsbNative.setSpeakerphone(msbCall.speaker); } catch (e) {}
    }
    syncMsbCallControls();
};

window.endMsbAudioCall = function(notifyRemote, reason, closeDelayMs) {
    msbCall._startingLock = 0;
    msbCall.answerReceived = false;
    var me = getMsbCallerName();
    var prevPartner = msbCall.partner;
    stopMsbRing();
    if (window.MsbNative && typeof window.MsbNative.stopNativeRingtone === 'function') {
        try { window.MsbNative.stopNativeRingtone(); } catch (e) {}
    }

    if (msbCall.timer) { clearInterval(msbCall.timer); msbCall.timer = null; }
    if (msbCall.waitTimer) { clearTimeout(msbCall.waitTimer); msbCall.waitTimer = null; }
    if (msbCall.discTimer) { clearTimeout(msbCall.discTimer); msbCall.discTimer = null; }
    if (msbCall.statsTimer) { clearInterval(msbCall.statsTimer); msbCall.statsTimer = null; }
  if (notifyRemote && prevPartner && me) {
      var endObj = { type: 'call_end', from: me, to: prevPartner, reason: reason || 'hangup' };
      sendMsbCallWS(endObj);
      fetch('/api/call/end', {
          method: 'POST',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(endObj)
      }).catch(function() {});
  }

    if (msbCall.lkRoom) {
        try {
            if (msbCall.lkRoom.localParticipant && msbCall.lkRoom.localParticipant.trackPublications) {
                msbCall.lkRoom.localParticipant.trackPublications.forEach(function(pub) {
                    if (pub && pub.track) {
                        try { pub.track.stop(); } catch (e) {}
                        try { pub.track.detach(); } catch (e) {}
                    }
                });
            }
            msbCall.lkRoom.disconnect();
        } catch (e) {}
        msbCall.lkRoom = null;
    }

    if (msbCall.stream) {
        msbCall.stream.getTracks().forEach(function(t) { try { t.stop(); } catch (e) {} });
        msbCall.stream = null;
    }
    if (msbCall.pc) {
        try {
            msbCall.pc.oniceconnectionstatechange = null;
            msbCall.pc.onconnectionstatechange = null;
            msbCall.pc.close();
        } catch (e) {}
        msbCall.pc = null;
    }
    var a = document.getElementById('msb-remote-call-audio');
    if (a) { try { a.pause(); a.srcObject = null; } catch (e) {} }
    var gridClear = document.getElementById('msb-call-video-grid');
    if (gridClear) gridClear.innerHTML = '';
    document.querySelectorAll('.msb-call-lk-audio').forEach(function(el) { el.remove(); });
    var lv = document.getElementById('msb-local-call-video');
    if (lv) { try { lv.pause(); lv.srcObject = null; } catch (e) {} }
    if (window.MsbNative && typeof window.MsbNative.resetAudioMode === 'function') {
        try { window.MsbNative.resetAudioMode(); } catch (e) {}
    }
    msbCall.state = 'idle';
    msbCall.partner = '';
    msbCall.offer = null;
    msbCall.callId = '';
    msbCall.iceQueue = [];
    msbCall.minimized = false;
    msbCall.isVideo = false;
    msbCall.isGroup = false;
    msbCall.controlsCollapsed = true;
    msbCall._gainNode = null;
    var pillHide = document.getElementById('msb-call-mini-pill');
    if (pillHide) pillHide.style.display = 'none';
    var addModalHide = document.getElementById('msb-call-add-modal');
    if (addModalHide) addModalHide.style.display = 'none';
    if (typeof window.clearMsbCallInviteBadge === 'function') {
        window.clearMsbCallInviteBadge();
    }
    var cardBoxReset = document.getElementById('msb-call-card-box');
    if (cardBoxReset) cardBoxReset.removeAttribute('style');
    var vStageReset = document.getElementById('msb-call-video-stage');
    if (vStageReset) {
        vStageReset.style.height = '300px';
        vStageReset.style.borderRadius = '16px';
        vStageReset.style.border = '1.5px solid rgba(56,189,248,0.45)';
    }
    var modal = document.getElementById('msb-audio-call-modal');
    if (modal) {
        modal.style.padding = '';
        modal.style.background = '';

        if (closeDelayMs && closeDelayMs > 0) {
            setTimeout(function() {
                if (msbCall.state === 'idle') {
                    modal.style.display = 'none';
                    var stReset = document.getElementById('msb-call-status');
                    if (stReset) stReset.style.color = '#facc15';
                }
            }, closeDelayMs);
        } else {

            modal.style.display = 'none';
            var stResetNow = document.getElementById('msb-call-status');
            if (stResetNow) stResetNow.style.color = '#facc15';
        }
    }

    if (msbCall.callOnlyMode) {
        msbCall.callOnlyMode = false;
        if (window.MsbNative && typeof window.MsbNative.minimizeApp === 'function') {
            try { window.MsbNative.minimizeApp(); } catch (e) {}
        }
    }
};


window.handleMsbAudioCallWS = async function(msg) {
    if (!msg || !msg.from) return;
    var me = getMsbCallerName();
    if (!me) return;

    if (msg.type === 'call_offer') {
        if ((msbCall.state === 'incoming' || msbCall.state === 'connecting') && (!msbCall.callId || msg.callId === msbCall.callId || msbCall.partner.toLowerCase() === String(msg.from || '').toLowerCase())) {
            if (!msbCall.offer && msbCall.state === 'incoming') msbCall.offer = msg.sdp;
            return;
        }
        if (msbCall.state !== 'idle') {

            sendMsbCallWS({ type: 'call_end', from: me, to: msg.from, reason: 'busy' });
            return;
        }
        msbCall.partner = msg.from;
        msbCall.state = 'incoming';
        msbCall.offer = msg.sdp;
        msbCall.callId = msg.callId || '';
        msbCall.isVideo = Boolean(msg.isVideo || (msg.sdp && msg.sdp.sdp && msg.sdp.sdp.indexOf('m=video') !== -1));
        msbCall.isGroup = Boolean(msg.isGroup);
        msbCall.facingMode = 'user';
        msbCall.iceQueue = [];
        msbCall.muted = false;
        msbCall.speaker = true;
        syncMsbCallControls();
        showMsbCallModal(msg.from, msbCall.isVideo ? '🎥 Входящий видеозвонок...' : '📲 Входящий аудиозвонок...', true);
        if (window.MsbDesktop && typeof window.MsbDesktop.notify === 'function') {
            window.MsbDesktop.notify('📞 ВХОДЯЩИЙ ЗВОНОК', 'Звонит: ' + msg.from + ' (нажмите, чтобы ответить)', 'call-' + (msg.callId || Date.now()));
        }
        startMsbRing(true);
        return;
    }

    if (msg.type === 'call_renegotiate' || msg.type === 'call_ice') {
        return;
    }

    if (msg.type === 'call_answer' && msbCall.state === 'calling') {
        msbCall.answerReceived = true;
        stopMsbRing();
        var stWait = document.getElementById('msb-call-status');
        if (stWait && msbCall.state !== 'connected') stWait.textContent = '🔄 Собеседник подключается к SFU...';
        return;
    }

    if (msg.type === 'call_ice' && msg.candidate) {
        if (msbCall.pc && msbCall.pc.remoteDescription && msbCall.pc.remoteDescription.type) {
            try { await msbCall.pc.addIceCandidate(new RTCIceCandidate(msg.candidate)); } catch (e) {}
        } else {
            msbCall.iceQueue.push(msg.candidate);
        }
        return;
    }

    if (msg.type === 'call_end') {
        var hasActivePeers = Boolean(
            msbCall.lkRoom &&
            msbCall.lkRoom.remoteParticipants &&
            msbCall.lkRoom.remoteParticipants.size > 0
        );
        var isOtherPeer = Boolean(
            msg.from &&
            String(msg.from).toLowerCase() !== String(msbCall.partner || '').toLowerCase()
        );
        if (hasActivePeers && (msbCall.isGroup || msbCall.lkRoom.remoteParticipants.size > 1 || isOtherPeer)) {
            if (msg.from && typeof window.clearMsbCallInviteBadge === 'function') {
                window.clearMsbCallInviteBadge(msg.from);
            }
            return;
        }

        stopMsbRing();
        if (msbCall.state !== 'idle') {
            var stEl = document.getElementById('msb-call-status');
            if (stEl) {
                stEl.textContent = (msg.reason === 'busy') ? '⛔ Абонент занят' :
                                   (msg.reason === 'declined') ? '❌ Вызов отклонён' : '☎️ Звонок завершён';
            }
            setTimeout(function() {
                if (msbCall.state !== 'idle') window.endMsbAudioCall(false);
            }, 650);
        } else {
            var modalHide = document.getElementById('msb-audio-call-modal');
            if (modalHide) modalHide.style.display = 'none';
        }
        return;
    }
};

window.onNativeCallIntent = function(callerName, action) {
    if (!callerName) return;
    var me = getMsbCallerName();

    if (action === 'decline') {
        window.endMsbAudioCall(true, 'declined');
        return;
    }

    // Если нажали "Ответить" из шторки — включаем режим "Только экран звонка"
    if (action === 'accept') {
        msbCall.callOnlyMode = true;
        var splash = document.getElementById('splash-screen');
        if (splash) splash.style.display = 'none';
        var msgModal = document.getElementById('messenger-modal');
        if (msgModal) msgModal.style.display = 'none';
    } else if (typeof openMessengerWindow === 'function') {
        openMessengerWindow(callerName);
    }

    connectWS(true);

    if (msbCall.state === 'idle') {
        msbCall.partner = callerName;
        msbCall.state = 'incoming';
        var modal = ensureMsbCallModal();
        modal.style.background = '#020617';
        showMsbCallModal(callerName, action === 'accept' ? '🔄 Соединение...' : '📲 Входящий аудиозвонок...', action !== 'accept');
    }

    var pullAndConnect = function() {
        if (msbCall.offer) {
            if (action === 'accept' && msbCall.state === 'incoming') {
                window.acceptMsbAudioCall();
            }
            return;
        }
        if (!me) return;
        fetch('/api/call/pending?user=' + encodeURIComponent(me) + '&t=' + Date.now())
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (d && d.ok && d.offerMsg && d.offerMsg.callId) {
                    msbCall.partner = d.offerMsg.from || callerName;
                    msbCall.offer = d.offerMsg.sdp || { type: 'sfu' };
                    msbCall.callId = d.offerMsg.callId;
                    msbCall.isVideo = Boolean(d.offerMsg.isVideo);
                    msbCall.isGroup = Boolean(d.offerMsg.isGroup);
                    if (Array.isArray(d.iceList)) {
                        d.iceList.forEach(function(icMsg) {
                            if (icMsg && icMsg.candidate) msbCall.iceQueue.push(icMsg.candidate);
                        });
                    }
                    if (action === 'accept' && msbCall.state === 'incoming') {
                        window.acceptMsbAudioCall();
                    }
                }
            })
            .catch(function() {});
    };

    pullAndConnect();
    var fastPoll = setInterval(function() {
        if (msbCall.state === 'connected' || msbCall.state === 'idle') {
            clearInterval(fastPoll);
            return;
        }
        if (msbCall.offer && action === 'accept') {
            clearInterval(fastPoll);
            window.acceptMsbAudioCall();
            return;
        }
        pullAndConnect();
    }, 300);
    setTimeout(function() { clearInterval(fastPoll); }, 10000);
};
window.openMsbCallAddParticipantModal = function() {
    if (msbCall.state === 'idle' || !msbCall.callId) return;
    var meLow = String(getMsbCallerName() || '').trim().toLowerCase();
    var alreadyIn = new Set([meLow]);
    if (msbCall.partner) alreadyIn.add(String(msbCall.partner).trim().toLowerCase());
    if (msbCall.lkRoom && msbCall.lkRoom.remoteParticipants) {
        msbCall.lkRoom.remoteParticipants.forEach(function(p) {
            if (p && p.identity) alreadyIn.add(String(p.identity).trim().toLowerCase());
        });
    }

    var list = (typeof friendsList !== 'undefined' && Array.isArray(friendsList))
        ? friendsList.filter(function(f) {
            return f && !f.isGroup && f.name && !alreadyIn.has(String(f.name).trim().toLowerCase());
        })
        : [];

    var m = document.getElementById('msb-call-add-modal');
    if (!m) {
        m = document.createElement('div');
        m.id = 'msb-call-add-modal';
        m.className = 'modal-overlay';
        m.style.zIndex = '295000';
        m.innerHTML =
            '<div class="modal-box msb-themed-card" style="max-width:360px;">' +
                '<h3 class="msb-themed-title"><span>👤+ Добавить в звонок</span>' +
                '<button type="button" class="modal-close" onclick="document.getElementById(\'msb-call-add-modal\').style.display=\'none\'">&times;</button></h3>' +
                '<div id="msb-call-add-list" class="modal-list"></div>' +
            '</div>';
        m.onclick = function(e) { if (e.target === m) m.style.display = 'none'; };
        document.body.appendChild(m);
    }

    var box = document.getElementById('msb-call-add-list');
    box.innerHTML = '';
    if (list.length === 0) {
        box.innerHTML = '<div style="text-align:center; color:#94a3b8; padding:14px;">Нет свободных контактов для добавления</div>';
    } else {
        list.forEach(function(c) {
            var item = document.createElement('div');
            item.className = 'modal-item';
            item.innerHTML =
                '<span>' + (c.online ? '🟢 ' : '⚫ ') + escapeJournalHtml(c.name) + '</span>' +
                '<span style="color:#4ade80; font-weight:800;">+ Подключить</span>';
            item.onclick = function() {
                m.style.display = 'none';
                window.inviteFriendToActiveCall(c.name);
            };
            box.appendChild(item);
        });
    }
    m.style.display = 'flex';
};

window._msbPendingInvites = {};

window.renderMsbCallInviteBadge = function() {
    var badge = document.getElementById('msb-call-invite-badge');
    var txt = document.getElementById('msb-call-invite-text');
    if (!badge || !txt) return;
    var names = Object.values(window._msbPendingInvites || {});
    if (names.length === 0) {
        badge.style.display = 'none';
        txt.textContent = '';
        return;
    }
    txt.textContent = 'Дозвон: ' + names.join(', ');
    badge.style.display = 'flex';
};

window.clearMsbCallInviteBadge = function(peerName) {
    if (!peerName) {
        window._msbPendingInvites = {};
    } else {
        delete window._msbPendingInvites[String(peerName).trim().toLowerCase()];
    }
    window.renderMsbCallInviteBadge();
};

window.inviteFriendToActiveCall = function(targetName) {
    var me = getMsbCallerName();
    if (!me || !targetName || !msbCall.callId) return;
    msbCall.isGroup = true;

    var offerPayload = {
        type: 'call_offer',
        callId: msbCall.callId,
        from: me,
        to: targetName,
        isVideo: Boolean(msbCall.isVideo),
        isGroup: true,
        sdp: { type: 'sfu' }
    };
    sendMsbCallWS(offerPayload);
    fetch('/api/call/offer', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(offerPayload)
    }).catch(function() {});

    var tKey = String(targetName).trim().toLowerCase();
    window._msbPendingInvites[tKey] = String(targetName).trim();
    window.renderMsbCallInviteBadge();
    setTimeout(function() {
        window.clearMsbCallInviteBadge(targetName);
    }, 45000);
};

window.syncMsbStreamLiveDots = function() {
    var me = getMsbCallerName();
    if (!me) return;
    fetch('/api/stream-rooms/list?user=' + encodeURIComponent(me) + '&t=' + Date.now())
        .then(function(r) { return r.json(); })
        .then(function(d) {
            try {
                var rooms = (d && d.ok && Array.isArray(d.rooms)) ? d.rooms : [];
                var liveRooms = rooms.filter(function(rm) { return rm && rm.broadcaster; });
                var anyLive = liveRooms.length > 0;

                document.querySelectorAll('.planet-stream-msb').forEach(function(el) {
                    el.classList.toggle('is-live-stream', anyLive);
                });

                document.querySelectorAll('.msb-stream-live-dot').forEach(function(dot) {
                    dot.remove();
                });
                liveRooms.forEach(function(rm) {
                    var rName = String(rm.name || '').trim();
                    if (!rName) return;
                    document.querySelectorAll('[data-sroom-id="' + rm.id + '"], .modal-item, .user-row-card').forEach(function(card) {
                        if (card.querySelector('.msb-stream-live-dot')) return;
                        if (card.closest('#msb-call-add-modal, #msb-call-picker-modal')) return;
                        var isExactRoom = (card.dataset.sroomId === rm.id);
                        var isNameMatch = (rName.length >= 2 && card.textContent && card.textContent.indexOf(rName) !== -1);
                        if (isExactRoom || isNameMatch) {
                            var dot = document.createElement('span');
                            dot.className = 'msb-stream-live-dot';
                            dot.title = 'Идёт прямой эфир';
                            var titleHost = isExactRoom ? (card.querySelector('div > div') || card) : card;
                            titleHost.insertBefore(dot, titleHost.firstChild);
                        }
                    });
                });
            } catch (e) {}
        })
        .catch(function() {});
};

setInterval(function() {
    if (document.visibilityState !== 'hidden') window.syncMsbStreamLiveDots();
}, 6000);


