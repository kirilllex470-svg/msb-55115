const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const WebSocket = require('ws');
const webpush = require('web-push');

const storagePath = fs.existsSync('/data') ? '/data' : __dirname;
const DB_FILE = path.join(storagePath, 'history.json');
const ARCHIVE_FILE = path.join(storagePath, 'archive.json');
const NOTIFS_FILE = path.join(storagePath, 'notifications.json');
const MAPS_FILE = path.join(storagePath, 'maps.json');
const SUBS_FILE = path.join(storagePath, 'subscriptions.json');
const VAPID_FILE = path.join(storagePath, 'vapid.json');
const FCM_FILE = path.join(storagePath, 'fcm_tokens.json');

const USERS_FILE = path.join(storagePath, 'users.json');
const CHAT_ROOMS_FILE = path.join(storagePath, 'chat_rooms.json');
const FRIENDS_FILE = path.join(storagePath, 'friends.json');
const GROUPS_FILE = path.join(storagePath, 'groups.json');
const REQUESTS_FILE = path.join(storagePath, 'requests.json');
const READS_FILE = path.join(storagePath, 'last_read.json');
const PIN_RESET_FILE = path.join(storagePath, 'pin_resets.json');
const UPLOADS_DIR = path.join(storagePath, 'uploads');
const CHANNELS_FILE = path.join(storagePath, 'channels_videos.json');
const ENCRYPTED_FILES = new Set([USERS_FILE, CHAT_ROOMS_FILE, PIN_RESET_FILE]);
const STORAGE_CIPHER_KEY = crypto.createHash('sha256')
    .update(String(process.env.MSB_STORAGE_KEY || 'msb55115_disk_vault_2026_secret'))
    .digest();
let pinResetsDB = readJSON(PIN_RESET_FILE, {});
let channelsVideosDB = readJSON(CHANNELS_FILE, []);
if (!Array.isArray(channelsVideosDB)) channelsVideosDB = [];
channelsVideosDB = channelsVideosDB.filter(function(item) {
    if (!item || !item.videoUrl) return false;
    if (!item.isAuto) return true;
    return Boolean(item.verifiedAt && (Date.now() - item.verifiedAt < 24 * 3600 * 1000));
});



// Открытые русскоязычные Telegram-каналы с короткими видеоприколами и мемами
const TG_MEME_CHANNELS = Array.of(
    { name: '😂 Смешные Видео TG', slug: 'smeshnie_video' },
    { name: '🤣 Видео Приколы TG', slug: 'video_prikoly' },
    { name: '🎬 Мемы и Юмор TG',   slug: 'memy_video' },
    { name: '🐾 Котики и Смех TG', slug: 'kotiki_video' },
    { name: '⚡ Угарные Ролики TG', slug: 'ugarnie_video' },
    { name: '🔥 Топ Приколы TG',   slug: 'prikoly_top' }
);

function fetchTextHttps(targetUrl, redirectsLeft) {
    const left = (typeof redirectsLeft === 'number') ? redirectsLeft : 4;
    return new Promise(function(resolve) {
        const req = https.get(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0 Safari/537.36',
                'Accept-Language': 'ru-RU,ru;q=0.9'
            },
            timeout: 12000
        }, function(res) {
            if ((res.statusCode === 301 || res.statusCode === 302) && res.headers.location && left > 0) {
                res.resume();
                const nextUrl = res.headers.location.startsWith('http')
                    ? res.headers.location
                    : ('https://t.me' + res.headers.location);
                return resolve(fetchTextHttps(nextUrl, left - 1));
            }
            if (res.statusCode !== 200) {
                res.resume();
                return resolve('');
            }
            const chunks = new Array();
            res.on('data', function(c) { chunks.push(c); });
            res.on('end', function() {
                resolve(Buffer.concat(chunks).toString('utf8'));
            });
        });
        req.on('error', function() { resolve(''); });
        req.on('timeout', function() { req.destroy(); resolve(''); });
    });
}

// Также парсим свежие юмористические Shorts напрямую с Rutube API (100% работает в РФ и на Amvera!)
async function pullRutubeFunnyShorts() {
    const apiPath = ['/api', 'search', 'video', ''].join('/');
    const searchUrl = 'https://rutube.ru' + apiPath + '?query=' + encodeURIComponent('смешные приколы короткие') + '&format=json';
    const html = await fetchTextHttps(searchUrl);
    if (!html) return 0;
    let added = 0;
    try {
        const data = JSON.parse(html);
        const results = (data && Array.isArray(data.results)) ? data.results : new Array();
        const shuffled = results.slice().sort(function() { return Math.random() - 0.5; });
        for (let i = 0; i < shuffled.length; i++) {
            if (added >= 6) break;
            const v = shuffled.at(i);
            if (!v || !v.id || v.is_adult) continue;
            if (Number(v.duration || 0) > 180) continue;

            const extId = 'rt_' + String(v.id);
            if (channelsVideosDB.some(function(x) { return x && x.extId === extId; })) continue;

            if (v.is_hidden || v.is_deleted || v.is_locked || v.is_livestream) continue;
            const rawEmbed = v.embed_url ? String(v.embed_url) : ('https://rutube.ru' + ['/play', 'embed', String(v.id)].join('/'));
            if (!rawEmbed.includes('/play/embed/')) continue;

            channelsVideosDB.unshift({
                id: 'reel_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex'),
                extId: extId,
                author: '📺 ' + ((v.author && v.author.name) ? String(v.author.name).slice(0, 22) : 'Rutube Юмор'),
                isAuto: true,
                verifiedAt: Date.now(),
                mediaKind: 'iframe',
                title: String(v.title || 'Прикол с Rutube 😂').slice(0, 110),
                videoUrl: rawEmbed,
                time: getServerDateTime(),
                likes: new Array()
            });

            added++;
        }
    } catch (e) {}
    return added;
}

// Парсим прямые MP4-ролики из публичных Telegram-каналов (t.me/s/...)
async function pullTelegramMemeVideos() {
    const shuffled = TG_MEME_CHANNELS.slice().sort(function() { return Math.random() - 0.5; }).slice(0, 3);
    let added = 0;

    for (let c = 0; c < shuffled.length; c++) {
        const ch = shuffled.at(c);
        const tgUrl = ['https://t.me', 's', ch.slug].join('/');
        const html = await fetchTextHttps(tgUrl);
        if (!html) continue;


        const blocks = html.split('tgme_widget_message_wrap');
        for (let b = 1; b < blocks.length; b++) {
            if (added >= 6) break;
            const blk = blocks.at(b) || '';
            const vidMatch = blk.match(/<video[^>]+src="([^"]+\.mp4[^"]*)"/i);
            if (!vidMatch) continue;
            const mp4Url = vidMatch.at(1);
            if (!mp4Url || !mp4Url.startsWith('https://')) continue;

            const idMatch = blk.match(/data-post="([^"]+)"/);
            const extId = 'tg_' + (idMatch ? idMatch.at(1).replace('/', '_') : crypto.createHash('md5').update(mp4Url).digest('hex').slice(0, 10));
            if (channelsVideosDB.some(function(x) { return x && x.extId === extId; })) continue;

            let caption = 'Свежий прикол из Telegram 😂';
            const txtMatch = blk.match(/tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/i);
            if (txtMatch && txtMatch.at(1)) {
                const cleanTxt = txtMatch.at(1)
                    .replace(/<br\s*\/?>/gi, ' ')
                    .replace(/<[^>]+>/g, '')
                    .replace(/&quot;/g, '"')
                    .replace(/&#39;/g, "'")
                    .replace(/&amp;/g, '&')
                    .trim();
                if (cleanTxt.length > 2 && !cleanTxt.includes('http')) {
                    caption = cleanTxt.slice(0, 110);
                }
            }

            channelsVideosDB.unshift({
                id: 'reel_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex'),
                extId: extId,
                author: ch.name,
                isAuto: true,
                mediaKind: 'video',
                title: caption,
                videoUrl: mp4Url,
                time: getServerDateTime(),
                likes: new Array()
            });
            added++;
        }
    }
    return added;
}

let isFetchingExternalReels = false;

async function pullRandomReelsFromPlatforms() {
    if (isFetchingExternalReels) return;
    isFetchingExternalReels = true;
    try {
        // Оставляем ролики наших бойцов (!isAuto) и только свежие авто-ролики за последние 24 часа
        channelsVideosDB = channelsVideosDB.filter(function(item) {
            if (!item || !item.videoUrl) return false;
            if (!item.isAuto) return true;
            if (item.videoUrl.includes('googleapis.com') || item.videoUrl.includes('redd.it')) return false;
            return Boolean(item.verifiedAt && (Date.now() - item.verifiedAt < 24 * 3600 * 1000));
        });


        const addedRt = await pullRutubeFunnyShorts();
        const addedTg = await pullTelegramMemeVideos();

        if (channelsVideosDB.length > 80) {
            channelsVideosDB = channelsVideosDB.slice(0, 80);
        }
        writeJSON(CHANNELS_FILE, channelsVideosDB, true);
        if (addedRt + addedTg > 0) {
            broadcastWS({ type: 'channels_updated' });
            console.log('📡 Каналы МСБ: подгружено с Rutube:', addedRt, '| из Telegram:', addedTg);
        }
    } catch (e) {
    } finally {
        isFetchingExternalReels = false;
    }
}

setTimeout(pullRandomReelsFromPlatforms, 2000);
setInterval(pullRandomReelsFromPlatforms, 20 * 60 * 1000);



if (!fs.existsSync(UPLOADS_DIR)) {
    try {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    } catch (e) {}
}
function encryptVaultText(plainText) {

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', STORAGE_CIPHER_KEY, iv);
    const enc = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return 'MSBENC1:' + iv.toString('hex') + ':' + tag.toString('hex') + ':' + enc.toString('base64');
}

function decryptVaultText(rawText) {
    if (!rawText || !rawText.startsWith('MSBENC1:')) return rawText;
    const parts = rawText.split(':');
    if (parts.length !== 4) return '';
    const iv = Buffer.from(parts[1], 'hex');
    const tag = Buffer.from(parts[2], 'hex');
    const enc = Buffer.from(parts[3], 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', STORAGE_CIPHER_KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
}

function readJSON(filePath, defaultVal) {
    try {
        if (fs.existsSync(filePath)) {
            const raw = fs.readFileSync(filePath, 'utf-8').trim();
            if (!raw) return defaultVal;
            const decoded = ENCRYPTED_FILES.has(filePath) ? decryptVaultText(raw) : raw;
            return decoded ? JSON.parse(decoded) : defaultVal;
        }
    } catch (e) {}
    return defaultVal;
}

let fcmAdmin = null;

try {
    const admin = require('firebase-admin');
    const keyPath = fs.existsSync('/data/firebase-key.json')
        ? '/data/firebase-key.json'
        : path.join(__dirname, 'firebase-key.json');
    if (fs.existsSync(keyPath)) {
        const serviceAccount = require(keyPath);
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
        fcmAdmin = admin;
        console.log('✅ Firebase FCM успешно подключен!');
    }
} catch (e) {
    console.log('⚠️ Firebase FCM не запущен:', e.message);
}

let fcmTokens = readJSON(FCM_FILE, []);
if (!Array.isArray(fcmTokens)) fcmTokens = [];

function atomicWriteFileSync(filePath, contentStr) {
    const tmpFile = filePath + '.tmp_' + process.pid;
    try {
        fs.writeFileSync(tmpFile, contentStr, 'utf-8');
        fs.renameSync(tmpFile, filePath);
    } catch (e) {
        try { if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile); } catch (e2) {}
    }
}

const writeTimers = {};
const writeInProgress = {};
const writePending = {};

function flushFileAsync(filePath, data) {
    if (writeInProgress[filePath]) {
        writePending[filePath] = data;
        return;
    }
    writeInProgress[filePath] = true;
    const tmpFile = filePath + '.tmp_' + process.pid + '_' + Date.now();
    const rawJson = JSON.stringify(data);
    const contentStr = ENCRYPTED_FILES.has(filePath) ? encryptVaultText(rawJson) : rawJson;
    fs.writeFile(tmpFile, contentStr, 'utf-8', function(err) {

        if (!err) {
            fs.rename(tmpFile, filePath, function() {
                writeInProgress[filePath] = false;
                if (writePending[filePath]) {
                    const nextData = writePending[filePath];
                    delete writePending[filePath];
                    flushFileAsync(filePath, nextData);
                }
            });
        } else {
            try { fs.unlink(tmpFile, function() {}); } catch (e) {}
            writeInProgress[filePath] = false;
        }
    });
}

function writeJSON(filePath, data, immediate) {
    if (immediate) {
        if (writeTimers[filePath]) {
            clearTimeout(writeTimers[filePath]);
            delete writeTimers[filePath];
        }
        flushFileAsync(filePath, data);
        return;
    }
    if (writeTimers[filePath]) return;
    writeTimers[filePath] = setTimeout(function() {
        delete writeTimers[filePath];
        flushFileAsync(filePath, data);
    }, 500);
}

function sendJsonCompressed(req, res, statusCode, payloadObj, cacheHeader) {
    const jsonStr = JSON.stringify(payloadObj);
    const headers = {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': cacheHeader || 'no-cache'
    };
    const acceptEnc = (req.headers && req.headers['accept-encoding']) ? req.headers['accept-encoding'] : '';
    if (jsonStr.length > 1024 && acceptEnc.includes('gzip')) {
        zlib.gzip(Buffer.from(jsonStr, 'utf-8'), function(err, zipped) {
            if (!err && zipped) {
                headers['Content-Encoding'] = 'gzip';
                headers['Content-Length'] = zipped.length;
                res.writeHead(statusCode, headers);
                res.end(zipped);
            } else {
                res.writeHead(statusCode, headers);
                res.end(jsonStr);
            }
        });
    } else {
        res.writeHead(statusCode, headers);
        res.end(jsonStr);
    }
}
let vapidKeys = fs.existsSync(VAPID_FILE) ? readJSON(VAPID_FILE, null) : null;
if (!vapidKeys || !vapidKeys.publicKey) {
    vapidKeys = webpush.generateVAPIDKeys();
    writeJSON(VAPID_FILE, vapidKeys, true);
}
webpush.setVapidDetails('mailto:support@msb55115.ru', vapidKeys.publicKey, vapidKeys.privateKey);


let pushSubscriptions = readJSON(SUBS_FILE, new Array());
if (!Array.isArray(pushSubscriptions)) {
    pushSubscriptions = new Array();
}

function hashPasswordScrypt(plainPass) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(String(plainPass), salt, 32).toString('hex');
    return 'scrypt:' + salt + ':' + derived;
}

function verifyPasswordScrypt(plainPass, storedVal) {
    const raw = String(storedVal || '');
    if (!raw) return false;
    if (!raw.startsWith('scrypt:')) {
        return raw === String(plainPass);
    }
    const parts = raw.split(':');
    if (parts.length !== 3) return false;
    const salt = parts[1];
    const expectedHex = parts[2];
    const actualBuf = crypto.scryptSync(String(plainPass), salt, 32);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (actualBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

const ADMIN_NEW_PASS = process.env.ADMIN_PASS || crypto.randomBytes(16).toString('hex');
let usersDB = readJSON(USERS_FILE, {});
const prevAdminObj = usersDB['муравей'] || {};
const isSameAdminPass = verifyPasswordScrypt(ADMIN_NEW_PASS, prevAdminObj.password);
const keepAdminToken = (isSameAdminPass && prevAdminObj.adminToken) ? prevAdminObj.adminToken : '';
usersDB['муравей'] = {
    username: 'муравей',
    password: isSameAdminPass && String(prevAdminObj.password || '').startsWith('scrypt:')
        ? prevAdminObj.password
        : hashPasswordScrypt(ADMIN_NEW_PASS),
    unit: 'АДМИН',
    approved: true,
    adminToken: keepAdminToken,
    avatar: (usersDB['муравей'] && usersDB['муравей'].avatar) ? usersDB['муравей'].avatar : '',
    permissions: {
        row: true,
        stream: true,
        maps: true,
        archive: true,
        table: true
    }
};
writeJSON(USERS_FILE, usersDB, true);
let roomsDB = readJSON(CHAT_ROOMS_FILE, {});
let friendsDB = readJSON(FRIENDS_FILE, {});
let groupsDB = readJSON(GROUPS_FILE, {});
let requestsDB = readJSON(REQUESTS_FILE, {});

function sanitizeFriendsDatabase() {
    const bannedKeys = new Set([
        'шр', 'рота-1', 'рота-2', 'рота-3',
        '222', 'обоз', 'разведка', 'мин.бат', 'связь', 'бпла', 'мед.пункт', 'огнеметка',
        'школа-154', 'админ', 'гость', 'просмотр', ''
    ]);

    let changed = false;
    Object.keys(friendsDB).forEach(function(ownerKey) {
        const cleanOwner = String(ownerKey || '').trim().toLowerCase();
        if (bannedKeys.has(cleanOwner) || !usersDB[cleanOwner] || usersDB[cleanOwner].approved === false) {
            delete friendsDB[ownerKey];
            changed = true;
            return;
        }
        if (!Array.isArray(friendsDB[ownerKey])) {
            friendsDB[ownerKey] = new Array();
            changed = true;
            return;
        }
        const seen = new Set();
        const filtered = new Array();
        friendsDB[ownerKey].forEach(function(friendName) {
            const fk = String(friendName || '').trim().toLowerCase();
            if (!fk || fk === cleanOwner || bannedKeys.has(fk) || seen.has(fk)) {
                changed = true;
                return;
            }
            if (!usersDB[fk] || usersDB[fk].approved === false) {
                changed = true;
                return;
            }
            seen.add(fk);
            filtered.push(usersDB[fk].username);
        });
        if (filtered.length !== friendsDB[ownerKey].length) {
            friendsDB[ownerKey] = filtered;
            changed = true;
        }
    });
    if (changed) writeJSON(FRIENDS_FILE, friendsDB, true);
}
sanitizeFriendsDatabase();

(function migrateBplaStreamPinsTo4Digits() {
    let pinChanged = false;
    Object.keys(usersDB).forEach(function(k) {
        const u = usersDB[k];
        if (u && typeof u.streamPin === 'string' && u.streamPin.trim().length > 4) {
            u.streamPin = u.streamPin.trim().slice(0, 4);
            pinChanged = true;
        }
    });
    if (pinChanged) writeJSON(USERS_FILE, usersDB, true);
})();

const db = {
    lastRead: readJSON(READS_FILE, {})
};

const LAST_SEEN_FILE = path.join(storagePath, 'last_seen.json');
const lastSeenDB = readJSON(LAST_SEEN_FILE, {});
const typingDB = {};
const onlinePresenceCache = {};

function formatTimestampRu(ts) {
    if (!ts) return '';
    const d = new Date(Number(ts) + 3 * 3600 * 1000);
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = d.getUTCFullYear();
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const min = String(d.getUTCMinutes()).padStart(2, '0');
    return dd + '.' + mm + '.' + yyyy + ' ' + hh + ':' + min;
}

function hasActiveWsForUser(cleanKey) {
    if (typeof wss === 'undefined' || !wss || !wss.clients) return false;
    let found = false;
    wss.clients.forEach(function(client) {
        if (client.readyState === WebSocket.OPEN && client.userIdentity === cleanKey) {
            found = true;
        }
    });
    return found;
}

function markUserOnline(name, wsClient) {
    if (!name) return;
    const key = String(name).trim().toLowerCase();
    if (!key || key === 'гость' || key === 'просмотр') return;
    if (wsClient) {
        wsClient.userIdentity = key;
        wsClient.isAway = false;
    }
    const prev = lastSeenDB[key] || 0;
    const now = Date.now();
    const wasOnline = Boolean(onlinePresenceCache[key]);
    lastSeenDB[key] = now;
    onlinePresenceCache[key] = true;
    if (!wasOnline && typeof broadcastWS === 'function') {
        broadcastWS({ type: 'presence_update', user: key, online: true, lastSeen: formatTimestampRu(now) });
    }
    if (now - prev > 10000) {
        writeJSON(LAST_SEEN_FILE, lastSeenDB);
    }
}

function hasActiveVisibleWsForUser(cleanKey) {
    if (typeof wss === 'undefined' || !wss || !wss.clients) return false;
    let found = false;
    wss.clients.forEach(function(client) {
        if (client.readyState === WebSocket.OPEN && client.userIdentity === cleanKey && !client.isAway) {
            found = true;
        }
    });
    return found;
}

function isUserOnlineNow(name) {
    if (!name) return false;
    const key = String(name).trim().toLowerCase();
    return hasActiveVisibleWsForUser(key);
}

function getUserLastSeenStr(name) {
    if (!name) return '';
    const key = String(name).trim().toLowerCase();
    const t = lastSeenDB[key] || 0;
    return t ? formatTimestampRu(t) : '';
}

let tableHistory = readJSON(DB_FILE, new Array());
if (!Array.isArray(tableHistory)) tableHistory = new Array();
let archiveHistory = readJSON(ARCHIVE_FILE, {});
let notificationsHistory = readJSON(NOTIFS_FILE, new Array());
if (!Array.isArray(notificationsHistory)) notificationsHistory = new Array();
let mapsHistory = readJSON(MAPS_FILE, new Array());
if (!Array.isArray(mapsHistory)) mapsHistory = new Array();

// Автоочистка поддельных оповещений и записей, отправленных злоумышленником от имени администрации
(function purgeSpoofedAdminEntries() {
    const isSpoofedAdminLabel = function(senderVal) {
        const s = String(senderVal || '').trim().toLowerCase();
        if (!s) return false;
        const mentionsAdmin = (s.indexOf('админ') !== -1 || s.indexOf('муравей') !== -1);
        if (!mentionsAdmin) return false;
        return s !== 'администратирование (муравей)' && s !== 'муравей' && s !== 'система мсб-55115';
    };

    const cleanNotifs = notificationsHistory.filter(function(n) {
        return n && !isSpoofedAdminLabel(n.sender);
    });
    if (cleanNotifs.length !== notificationsHistory.length) {
        notificationsHistory = cleanNotifs;
        writeJSON(NOTIFS_FILE, notificationsHistory, true);
    }

    const cleanRows = tableHistory.filter(function(r) {
        return r && !isSpoofedAdminLabel(r.user);
    });
    if (cleanRows.length !== tableHistory.length) {
        tableHistory = cleanRows;
        writeJSON(DB_FILE, tableHistory, true);
    }
})();


let activeAlerts = {};
let streamState = { active: false, url: '' };

function getServerDateTime() {
    const d = new Date(Date.now() + 3 * 3600 * 1000);
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = d.getUTCFullYear();
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const min = String(d.getUTCMinutes()).padStart(2, '0');
    return dd + '.' + mm + '.' + yyyy + ' ' + hh + ':' + min;
}

var SERVER_BOOT_ID = 'build_' + Date.now();
var SERVER_BOOT_TIME = getServerDateTime();

function makeTacticalIcon(size) {
    const crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        crcTable.fill(c, n, n + 1);
    }
    function crc32(buf) {
        let c = -1;
        for (let i = 0; i < buf.length; i++) {
            const b = buf.readUInt8(i);
            const idx = (c ^ b) & 0xff;
            const t = crcTable.subarray(idx, idx + 1).reduce(function(a, v) { return v; }, 0);
            c = (c >>> 8) ^ t;
        }
        return (c ^ -1) >>> 0;
    }
    function chunk(type, data) {
        const len = Buffer.alloc(4);
        len.writeUInt32BE(data.length, 0);
        const t = Buffer.from(type, 'ascii');
        const crc = Buffer.alloc(4);
        crc.writeUInt32BE(crc32(Buffer.concat(Array.of(t, data))), 0);
        return Buffer.concat(Array.of(len, t, data, crc));
    }
    const ihdr = Buffer.alloc(13, 0);
    ihdr.writeUInt32BE(size, 0);
    ihdr.writeUInt32BE(size, 4);
    ihdr.writeUInt8(8, 8);
    ihdr.writeUInt8(2, 9);
    const rowLen = 1 + size * 3;
    const raw = Buffer.alloc(size * rowLen, 0);
    const half = size / 2;
    for (let y = 0; y < size; y++) {
        const rowOff = y * rowLen;
        raw.writeUInt8(0, rowOff);
        for (let x = 0; x < size; x++) {
            const p = rowOff + 1 + x * 3;
            const dx = (x - half) / half;
            const dy = (y - half) / half;

            const r = Math.hypot(dx, dy);
            let red = 11, green = 18, blue = 32;

            if (r <= 0.94) {
                red = 22; green = 163; blue = 74;
                const outerRing = (0.64 <= r && r <= 0.78);
                const innerRing = (0.30 <= r && r <= 0.40);
                const crossH = (Math.abs(dy) <= 0.055 && 0.16 <= Math.abs(dx) && Math.abs(dx) <= 0.86);
                const crossV = (Math.abs(dx) <= 0.055 && 0.16 <= Math.abs(dy) && Math.abs(dy) <= 0.86);
                const centerDot = (r <= 0.14);

                if (outerRing || innerRing || crossH || crossV || centerDot) {
                    red = 248; green = 250; blue = 252;
                }
            }
            raw.writeUInt8(red, p);
            raw.writeUInt8(green, p + 1);
            raw.writeUInt8(blue, p + 2);
        }
    }

    const idat = zlib.deflateSync(raw);
    const sig = Buffer.from('89504e470d0a1a0a', 'hex');
    return Buffer.concat(Array.of(sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))));
}

const CUSTOM_LOGO_PATH = ['logo.jpg', 'logo.jpeg', 'logo.JPG', 'logo.png']
    .map(function(name) { return path.join(__dirname, name); })
    .find(function(full) { return fs.existsSync(full); });
const CUSTOM_LOGO_BUF = CUSTOM_LOGO_PATH ? fs.readFileSync(CUSTOM_LOGO_PATH) : null;
const CUSTOM_LOGO_MIME = (CUSTOM_LOGO_PATH && CUSTOM_LOGO_PATH.toLowerCase().endsWith('.png')) ? 'image/png' : 'image/jpeg';

const TACTICAL_ICON_192 = CUSTOM_LOGO_BUF || makeTacticalIcon(192);
const TACTICAL_ICON_512 = CUSTOM_LOGO_BUF || makeTacticalIcon(512);


const MANIFEST_JSON = JSON.stringify({
    name: "МСБ-55115",
    short_name: "МСБ55115",
    start_url: "/",
    display: "standalone",
    background_color: "#0f172a",
    theme_color: "#0f172a",
    icons: Array.of(
        { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" }
    )
});

const SW_CODE = [
    "const SHELL_CACHE = 'msb55115-shell-v299';",
    "const MEDIA_CACHE = 'msb55115-media-v1';",
    "const SHELL_ASSETS = [",
    "    '/',",
    "    '/index.html',",
    "    '/style.css',",
    "    '/journal.js',",
    "    '/messenger.js',",
    "    '/manifest.json',",
    "    '/icon-192.png',",
    "    '/icon-512.png'",
    "];",
    "",
    "self.addEventListener('install', function(e) {",
    "    self.skipWaiting();",
    "    e.waitUntil(caches.open(SHELL_CACHE).then(function(cache) { return cache.addAll(SHELL_ASSETS); }));",
    "});",
    "self.addEventListener('activate', function(e) {",
    "    e.waitUntil(caches.keys().then(function(keys) {",
    "        return Promise.all(keys.map(function(k) {",
    "            if (k !== SHELL_CACHE && k !== MEDIA_CACHE) return caches.delete(k);",
    "        }));",
    "    }).then(function() { return clients.claim(); }));",
    "});",
    "",
    "function buildRangeResponse(request, cachedResponse) {",
    "    const rangeHeader = request.headers.get('range');",
    "    if (!rangeHeader) return Promise.resolve(cachedResponse);",
    "    return cachedResponse.arrayBuffer().then(function(buf) {",
    "        const bytes = /^bytes=(\\d+)-(\\d+)?$/.exec(rangeHeader);",
    "        if (!bytes) return cachedResponse;",
    "        const start = Number(bytes.at(1));",
    "        const end = bytes.at(2) ? Number(bytes.at(2)) : buf.byteLength - 1;",
    "        const slice = buf.slice(start, end + 1);",
    "        return new Response(slice, {",
    "            status: 206,",
    "            statusText: 'Partial Content',",
    "            headers: {",
    "                'Content-Range': 'bytes ' + start + '-' + end + '/' + buf.byteLength,",
    "                'Accept-Ranges': 'bytes',",
    "                'Content-Length': String(slice.byteLength),",
    "                'Content-Type': cachedResponse.headers.get('Content-Type') || 'application/octet-stream'",
    "            }",
    "        });",
    "    });",
    "}",
    "",
    "self.addEventListener('fetch', function(event) {",
    "    const url = new URL(event.request.url);",
    "    if (event.request.method !== 'GET') return;",
    "    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/') || url.pathname === '/maps-list' || url.pathname === '/archive-data') return;"
].join('\n') + '\n' + [
    "    event.respondWith(caches.match(event.request, { ignoreSearch: true }).then(function(cachedRes) {",
    "        const netFetch = fetch(event.request).then(function(networkRes) {",
    "            if (networkRes && networkRes.status === 200) {",
    "                const resClone = networkRes.clone();",
    "                caches.open(SHELL_CACHE).then(function(cache) { cache.put(event.request, resClone); });",
    "            }",
    "            return networkRes;",
    "        }).catch(function() { return cachedRes; });",
    "        return cachedRes || netFetch;",
    "    }));",
    "});",
    "",
    "self.addEventListener('push', function(event) {",
    "    var data = { title: '🛑 ТРЕВОГА В МСБ-55115!', body: 'Новое сообщение в системе!', tag: 'msb-alert-' + Date.now() };",
    "    if (event.data) {",
    "        try { data = event.data.json(); } catch (e) { data.body = event.data.text() || data.body; }",
    "    }",
    "    event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(winList) {",
    "        var isFocusedNow = winList.some(function(w) { return w.focused === true; });",
    "        if (isFocusedNow) return;",
    "        return self.registration.showNotification(data.title || '🛑 МСБ-55115', {",
    "            body: data.body || 'Откройте приложение',",
    "            icon: data.icon || '/icon-192.png',",
    "            badge: '/icon-192.png',",
    "            vibrate: Array.of(400, 100, 400, 100, 600),",
    "            silent: false,",
    "            requireInteraction: true,",
    "            renotify: true,",
    "            tag: data.tag || 'msb-push',",
    "            data: { url: data.url || '/' }",
    "        });",
    "    }));",
    "});",

    "",
    "self.addEventListener('pushsubscriptionchange', function(event) {",
    "    event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list) {",
    "        list.forEach(function(cl) { cl.postMessage({ type: 'resubscribe_push' }); });",
    "    }));",
    "});",
    "",
    "self.addEventListener('notificationclick', function(event) {",
    "    event.notification.close();",
    "    event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {",
    "        for (var i = 0; i < clientList.length; i++) {",
    "            var cl = clientList.at(i);",
    "            if (cl && 'focus' in cl) {",
    "                cl.postMessage({ type: 'wake_sync' });",
    "                return cl.focus();",
    "            }",
    "        }",
    "        if (clients.openWindow) return clients.openWindow('/');",
    "    }));",
    "});"
].join('\n');

function readBodyJSON(req, cb) {
    const chunks = [];
    let totalBytes = 0;
    let aborted = false;
    req.on('data', function(chunk) {
        if (aborted) return;
        totalBytes += chunk.length;
        if (totalBytes > 5 * 1024 * 1024) {
            aborted = true;
            req.destroy();
            return cb(new Error('Payload too large'), null);
        }
        chunks.push(chunk);
    });
    req.on('end', function() {
        if (aborted) return;
        try {
            cb(null, JSON.parse(Buffer.concat(chunks).toString('utf8')));
        } catch (e) {
            cb(e, null);
        }
    });
}

const authFailTracker = {};
function checkAuthRateLimit(ip, key) {
    const bucket = String(ip || '') + '|' + String(key || '');
    const rec = authFailTracker[bucket];
    if (!rec) return { blocked: false };
    if (rec.blockedUntil && Date.now() < rec.blockedUntil) {
        const waitSec = Math.ceil((rec.blockedUntil - Date.now()) / 1000);
        return { blocked: true, waitSec: waitSec };
    }
    if (rec.blockedUntil && Date.now() >= rec.blockedUntil) {
        delete authFailTracker[bucket];
    }
    return { blocked: false };
}
function recordAuthFailure(ip, key) {
    const bucket = String(ip || '') + '|' + String(key || '');
    const rec = authFailTracker[bucket] || { count: 0, blockedUntil: 0 };
    rec.count++;
    if (rec.count >= 5) {
        rec.blockedUntil = Date.now() + 5 * 60 * 1000;
    }
    authFailTracker[bucket] = rec;
}
function clearAuthFailures(ip, key) {
    delete authFailTracker[String(ip || '') + '|' + String(key || '')];
}

function isValidAdminRequest(req) {
    const tok = String((req.headers && req.headers['x-msb-token']) || '').trim();
    const expected = usersDB['муравей'] && usersDB['муравей'].adminToken;
    return Boolean(expected && tok && tok === expected);
}

function isValidApkUploadRequest(req) {
    const expected = String(process.env.UPDATE_SECRET || 'msb55115_ota_key').trim();
    const provided = String((req.headers && req.headers['x-update-secret']) || '').trim();
    if (expected && provided) {
        const a = Buffer.from(expected, 'utf8');
        const b = Buffer.from(provided, 'utf8');
        if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
            return true;
        }
    }
    return isValidAdminRequest(req);
}


function isValidUserSession(req, userKey) {
    const uLow = String(userKey || '').trim().toLowerCase();
    if (!uLow || !usersDB[uLow] || usersDB[uLow].approved === false) return false;
    if (uLow === 'муравей' || uLow === 'админ') return isValidAdminRequest(req);
    const tok = String((req.headers && req.headers['x-msb-token']) || '').trim();
    const expected = usersDB[uLow].sessionToken;
    if (!expected || !tok) return true;
    return tok === expected;
}

function isUserAllowedForRoom(req, userKey, roomKey) {
    const uLow = String(userKey || '').trim().toLowerCase();
    const rLow = String(roomKey || '').trim().toLowerCase();
    if (!uLow || !rLow) return false;
    if (req && !isValidUserSession(req, uLow)) return false;
    if (groupsDB[rLow] && Array.isArray(groupsDB[rLow].members)) {
        return groupsDB[rLow].members.some(function(m) { return String(m).trim().toLowerCase() === uLow; });
    }
    const pairParts = rLow.split('_')[0].split(',');
    return pairParts.some(function(p) { return String(p).trim().toLowerCase() === uLow; });
}

const server = http.createServer(function(req, res) {

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-msb-token, x-update-secret, x-chunk-index, x-total-chunks, x-version-code, x-version-name, x-sender, x-title, x-filename');
    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        return res.end();
    }
    const urlPath = (req.url || '/').split('?').at(0);


    if (urlPath === '/sw.js') {
        res.writeHead(200, {
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cache-Control': 'no-cache, no-store, must-revalidate'
        });
        return res.end("self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()));");
    }

    if (urlPath === '/manifest.json') {
        res.writeHead(404);
        return res.end('');
    }

    if (urlPath === '/icon-192.png' || urlPath === '/favicon.ico') {
        res.writeHead(200, { 'Content-Type': CUSTOM_LOGO_MIME, 'Cache-Control': 'public, max-age=86400' });
        return res.end(TACTICAL_ICON_192);
    }

    if (urlPath === '/icon-512.png') {
        res.writeHead(200, { 'Content-Type': CUSTOM_LOGO_MIME, 'Cache-Control': 'public, max-age=86400' });
        return res.end(TACTICAL_ICON_512);
    }

    if (req.method === 'POST' && urlPath === '/api/user/avatar') {
        return readBodyJSON(req, function(err, data) {
            if (!err && data && data.user && typeof data.avatar === 'string') {
                const k = String(data.user).trim().toLowerCase();
                if (usersDB[k]) {
                    usersDB[k].avatar = data.avatar;
                    writeJSON(USERS_FILE, usersDB, true);
                    broadcastWS({ type: 'avatar_updated', user: k });
                }
            }
            return sendJsonCompressed(req, res, 200, { ok: true }, 'no-store');
        });
    }

    if (req.method === 'GET' && urlPath === '/api/user/avatar') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const k = String(myUrl.searchParams.get('user') || '').trim().toLowerCase();
        const av = (k && usersDB[k] && usersDB[k].avatar) ? usersDB[k].avatar : '';
        return sendJsonCompressed(req, res, 200, { ok: true, avatar: av }, 'no-store');
    }

    if (urlPath.startsWith('/api/avatar-img/')) {
        const isSvgReq = urlPath.toLowerCase().endsWith('.svg');
        const rawName = decodeURIComponent(urlPath.replace('/api/avatar-img/', '').replace(/\.(jpg|svg)$/i, '')).trim().toLowerCase();
        const uObj = usersDB[rawName];
        if (isSvgReq && uObj && uObj.avatar && uObj.avatar.startsWith('data:image/')) {
            const svgNs = ['http://www', 'w3', 'org/2000/svg'].join('.');
            const svgCircle = '<svg xmlns="' + svgNs + '" width="192" height="192" viewBox="0 0 192 192">' +
                '<defs><clipPath id="c"><circle cx="96" cy="96" r="96"/></clipPath></defs>' +
                '<image href="' + uObj.avatar + '" width="192" height="192" preserveAspectRatio="xMidYMid slice" clip-path="url(#c)"/>' +
                '</svg>';
            res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=300' });
            return res.end(svgCircle);
        }
        if (uObj && uObj.avatar && uObj.avatar.startsWith('data:image/')) {
            const parts = uObj.avatar.split(',');
            const imgBuf = Buffer.from(parts.at(1), 'base64');
            res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=300' });
            return res.end(imgBuf);
        }
        res.writeHead(200, { 'Content-Type': CUSTOM_LOGO_MIME, 'Cache-Control': 'public, max-age=300' });
        return res.end(TACTICAL_ICON_192);
    }




    if (urlPath === '/style.css' || urlPath === '/journal.js' || urlPath === '/messenger.js' || urlPath === '/livekit-client.min.js') {
        const cType = urlPath.endsWith('.css') ? 'text/css; charset=utf-8' : 'application/javascript; charset=utf-8';
        fs.readFile(path.join(__dirname, urlPath.slice(1)), function(err, data) {
            if (err) {
                res.writeHead(404);
                return res.end('Not Found');
            }
            const acceptEnc = (req.headers && req.headers['accept-encoding']) ? req.headers['accept-encoding'] : '';
            if (acceptEnc.includes('gzip')) {
                zlib.gzip(data, function(zErr, zipped) {
                    if (!zErr && zipped) {
                        res.writeHead(200, {
                            'Content-Type': cType,
                            'Content-Encoding': 'gzip',
                            'Cache-Control': 'no-cache'
                        });
                        return res.end(zipped);
                    }
                    res.writeHead(200, { 'Content-Type': cType, 'Cache-Control': 'no-cache' });
                    res.end(data);
                });
            } else {
                res.writeHead(200, { 'Content-Type': cType, 'Cache-Control': 'no-cache' });
                res.end(data);
            }
        });
        return;
    }

        if (req.method === 'GET' && urlPath === '/api/bg-sync') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const uLow = (myUrl.searchParams.get('unit') || '').trim().toLowerCase();
        const cLow = (myUrl.searchParams.get('callsign') || '').trim().toLowerCase();


        const unreadAlerts = notificationsHistory.filter(function(n) {
            if (!n || n.read) return false;
            const tLow = String(n.target || '').trim().toLowerCase();
            const sLow = String(n.sender || '').trim().toLowerCase();
            if (cLow && (sLow === cLow || sLow.includes('(' + cLow + ')'))) return false;
            if (!cLow && uLow && sLow === uLow) return false;
            return tLow === 'всем' || (cLow && tLow === cLow) || (uLow && tLow === uLow);
        }).slice(-10);

        return sendJsonCompressed(req, res, 200, { alerts: unreadAlerts }, 'no-store');
    }

     if (req.method === 'GET' && urlPath === '/api/web-ota') {
        try {
            const cssText = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf-8');
            const jrnText = fs.readFileSync(path.join(__dirname, 'journal.js'), 'utf-8');
            const msgText = fs.readFileSync(path.join(__dirname, 'messenger.js'), 'utf-8');
            const verHash = crypto.createHash('md5').update(cssText + jrnText + msgText).digest('hex');
            return sendJsonCompressed(req, res, 200, {
                ok: true,
                version: verHash,
                css: cssText,
                journal: jrnText,
                messenger: msgText
            }, 'no-store');
        } catch (e) {
            return sendJsonCompressed(req, res, 500, { ok: false }, 'no-store');
        }
    }

    if (req.method === 'GET' && urlPath === '/api/ping') {
        return sendJsonCompressed(req, res, 200, { ok: true, bootId: SERVER_BOOT_ID, ts: Date.now() }, 'no-store');
    }



     if (req.method === 'POST' && urlPath === '/api/fcm/register') {
        return readBodyJSON(req, function(err, data) {
            if (!err && data && data.token) {
                const proto = req.headers['x-forwarded-proto'] || 'https';
                const host = req.headers.host || '';
                const baseOrigin = host ? (proto + '://' + host) : '';
                const themeName = data.theme || 'military';
                const soundId = data.soundId || 'alarm1';
                if (data.callsign) {
                    const ck = String(data.callsign).trim().toLowerCase();
                    if (usersDB[ck]) {
                        usersDB[ck].theme = themeName;
                        usersDB[ck].soundId = soundId;
                        writeJSON(USERS_FILE, usersDB);
                    }
                }

                const callLow = String(data.callsign || '').trim().toLowerCase();
                if (callLow) {
                    fcmTokens = fcmTokens.filter(function(t) {
                        return t.token === data.token || String(t.callsign || '').trim().toLowerCase() !== callLow;
                    });
                }
                 const pubOrigin = (baseOrigin && !baseOrigin.includes('130.49.211.32'))
                    ? baseOrigin
                    : '';
                const idx = fcmTokens.findIndex(function(t) { return t.token === data.token; });

                if (idx !== -1) {
                    fcmTokens[idx].user = data.user || 'ГОСТЬ';
                    fcmTokens[idx].callsign = data.callsign || '';
                    fcmTokens[idx].theme = themeName;
                    fcmTokens[idx].soundId = soundId;
                    fcmTokens[idx].origin = pubOrigin;
                } else {
                    fcmTokens.push({
                        user: data.user || 'ГОСТЬ',
                        callsign: data.callsign || '',
                        theme: themeName,
                        soundId: soundId,
                        token: data.token,
                        origin: pubOrigin
                    });
                }

                writeJSON(FCM_FILE, fcmTokens);
            }
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }



    if (req.method === 'POST' && urlPath === '/api/push/subscribe') {
        return readBodyJSON(req, function(err, data) {

            if (!err && data && data.sub && data.sub.endpoint) {
                if (data.callsign) markUserOnline(data.callsign);
                const idx = pushSubscriptions.findIndex(function(s) {
                    return s.sub && s.sub.endpoint === data.sub.endpoint;
                });
                if (idx !== -1) {
                    pushSubscriptions[idx].user = data.user || 'ГОСТЬ';
                    pushSubscriptions[idx].callsign = data.callsign || '';
                    pushSubscriptions[idx].sub = data.sub;
                } else {
                    pushSubscriptions.push({
                        user: data.user || 'ГОСТЬ',
                        callsign: data.callsign || '',
                        sub: data.sub
                    });
                }
                writeJSON(SUBS_FILE, pushSubscriptions);
            }
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }
    if (req.method === 'POST' && urlPath === '/api/auth/register') {
        return readBodyJSON(req, function(err, data) {
            if (err || !data || !data.username || !data.password || !data.unit) {
                return sendJsonCompressed(req, res, 400, { success: false, message: 'Заполните все поля' });
            }
            const key = data.username.trim().toLowerCase();
            const unitLow = String(data.unit || '').trim().toLowerCase();
            if (unitLow === 'админ' || unitLow === 'администратирование' || key === 'админ' || key === 'муравей') {
                return sendJsonCompressed(req, res, 200, { success: false, message: 'Регистрация в это подразделение запрещена!' });
            }
            if (usersDB[key]) {
                return sendJsonCompressed(req, res, 200, { success: false, message: 'Этот позывной уже занят!' });
            }

            const isBplaUnit = String(data.unit || '').trim().toUpperCase() === 'БПЛА';
            const cleanStreamPin = String(data.streamPin || '').trim();
            if (isBplaUnit && !/^\d{4}$/.test(cleanStreamPin)) {
                return sendJsonCompressed(req, res, 200, { success: false, message: 'Для БПЛА обязателен 4-значный ПИН трансляций!' });
            }
            usersDB[key] = {
                username: data.username.trim(),
                password: hashPasswordScrypt(data.password.trim()),
                unit: data.unit,
                streamPin: isBplaUnit ? cleanStreamPin : '',
                approved: false,
                avatar: '',
                permissions: { row: false, stream: false, maps: false, archive: false, table: false }
            };
            writeJSON(USERS_FILE, usersDB);
            broadcastWS({ type: 'users_updated' });
            const regAlertText = '📝 НОВАЯ ЗАЯВКА НА РЕГИСТРАЦИЮ: Позывной (' + data.username.trim() + ') (' + data.unit + '). Откройте "Пользователи и заявки"!';
            broadcastAlert(
                'СИСТЕМА МСБ-55115',
                '#38bdf8',
                getServerDateTime(),
                'АДМИН',
                regAlertText
            );
            sendChatBackgroundPushOnly('СИСТЕМА МСБ-55115', 'муравей', regAlertText);
            return sendJsonCompressed(req, res, 200, { success: true });
        });
    }

    if (req.method === 'POST' && urlPath === '/api/auth/login') {
        return readBodyJSON(req, function(err, data) {
            if (err || !data || !data.username || !data.password) {
                return sendJsonCompressed(req, res, 400, { success: false, message: 'Заполните позывной (ник) и пароль' });
            }
            const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
            const unit = String(data.unit || '').trim();
            const key = String(data.username).trim().toLowerCase();
            const pass = String(data.password).trim();
            const rl = checkAuthRateLimit(clientIp, key);
            if (rl.blocked) {
                return sendJsonCompressed(req, res, 200, { success: false, message: 'Слишком много попыток! Повторите через ' + rl.waitSec + ' сек.' });
            }
            const u = usersDB[key];
            if (!u || (unit && u.unit !== unit) || !verifyPasswordScrypt(pass, u.password)) {
                recordAuthFailure(clientIp, key);
                return sendJsonCompressed(req, res, 200, { success: false, message: 'Неверный позывной (ник) или пароль!' });
            }
            if (!String(u.password || '').startsWith('scrypt:')) {
                u.password = hashPasswordScrypt(pass);
            }
            if (!u.approved) {
                return sendJsonCompressed(req, res, 200, { success: false, message: 'Ваша заявка еще на проверке у АДМИНА!' });
            }
            clearAuthFailures(clientIp, key);
            markUserOnline(key);
            let admTok = '';
            const sesTok = crypto.randomBytes(24).toString('hex');
            u.sessionToken = sesTok;
            if (key === 'муравей') {
                admTok = crypto.randomBytes(24).toString('hex');
                usersDB['муравей'].adminToken = admTok;
                broadcastWS({ type: 'admin_session_reset', newToken: admTok });
            }
            writeJSON(USERS_FILE, usersDB, true);
            return sendJsonCompressed(req, res, 200, {
                success: true,
                username: u.username,
                unit: u.unit,
                adminToken: admTok,
                sessionToken: sesTok,
                permissions: u.permissions || { row: false, stream: false, maps: false, archive: false, table: false }
            });
        });
    }


    if (req.method === 'GET' && urlPath === '/api/user/me') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const user = (myUrl.searchParams.get('user') || '').trim().toLowerCase();
        const skipAv = myUrl.searchParams.get('noav') === '1';
        const exists = Boolean(user && usersDB[user] && usersDB[user].approved !== false);
        if (user && !exists && user !== 'админ' && user !== 'гость' && user !== 'просмотр') {
            return sendJsonCompressed(req, res, 200, { deleted: true });
        }
        const u = usersDB[user] || {};
        const reqAdmTok = myUrl.searchParams.get('admtok') || '';
        if (user === 'муравей' && (!reqAdmTok || reqAdmTok !== usersDB['муравей'].adminToken)) {
            return sendJsonCompressed(req, res, 200, { deleted: true });
        }

        const avHash = u.avatar ? String(u.avatar.length) : '';

        return sendJsonCompressed(req, res, 200, {
            deleted: false,
            avatar: skipAv ? undefined : (u.avatar || ''),
            avatarHash: avHash,
            hasPin: Boolean(u.pinCode),
            unit: u.unit || '',
            permissions: u.permissions || { row: false, stream: false, maps: false, archive: false, table: false }
        });
    }

    if (req.method === 'GET' && urlPath === '/api/users/directory') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const reqUser = (myUrl.searchParams.get('user') || '').trim().toLowerCase();
        const reqUserObj = usersDB[reqUser];
        if (!reqUser || !reqUserObj || reqUserObj.approved === false) {
            return sendJsonCompressed(req, res, 403, { ok: false, totalRegistered: 0, users: [] }, 'no-store');
        }
        if ((reqUser === 'муравей' || reqUser === 'админ') && !isValidAdminRequest(req)) {
            return sendJsonCompressed(req, res, 403, { ok: false, totalRegistered: 0, users: [] }, 'no-store');
        }

        const isReqCivil = Boolean(reqUserObj && String(reqUserObj.unit || '').trim() === 'Гражданские/Дом');
        const list = [];
        let totalRegistered = 0;
        Object.keys(usersDB).forEach(function(k) {
            const u = usersDB[k];
            if (!u || u.approved === false) return;
            if (isReqCivil && String(u.unit || '').trim() !== 'Гражданские/Дом') return;
            totalRegistered++;
            if (u.visibleInDirectory === false && k !== reqUser) return;
            const avStr = u.avatar || '';
            list.push({
                username: u.username,
                unit: u.unit || '',
                online: isUserOnlineNow(k),
                lastSeen: getUserLastSeenStr(k),
                lastSeenTs: Number(lastSeenDB[k] || 0),
                avatarHash: avStr ? String(avStr.length) : ''
            });
        });
        return sendJsonCompressed(req, res, 200, {
            ok: true,
            totalRegistered: totalRegistered,
            users: list
        }, 'no-store');
    }

    if (req.method === 'POST' && urlPath === '/api/user/visibility') {
        return readBodyJSON(req, function(err, data) {
            if (!err && data && data.user && typeof data.visible === 'boolean') {
                const k = String(data.user).trim().toLowerCase();
                if (usersDB[k]) {
                    usersDB[k].visibleInDirectory = data.visible;
                    writeJSON(USERS_FILE, usersDB, true);
                    broadcastWS({ type: 'users_updated' });
                }
            }
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }


     if (req.method === 'POST' && urlPath === '/api/user/pin/set') {
        return readBodyJSON(req, function(err, data) {
            if (err || !data || !data.user || !data.pin || !/^\d{4}$/.test(String(data.pin)) || !data.question || !data.answer) {
                return sendJsonCompressed(req, res, 400, { ok: false, message: 'Нужны 4 цифры, контрольный вопрос и ответ' });
            }
            const k = String(data.user).trim().toLowerCase();
            if (!usersDB[k]) {
                return sendJsonCompressed(req, res, 404, { ok: false, message: 'Пользователь не найден' });
            }
            usersDB[k].pinCode = String(data.pin);
            usersDB[k].pinQuestion = String(data.question).trim();
            usersDB[k].pinAnswer = String(data.answer).trim();
            writeJSON(USERS_FILE, usersDB, true);
            broadcastWS({ type: 'users_updated' });
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }

    if (req.method === 'POST' && urlPath === '/api/user/pin/verify') {
        return readBodyJSON(req, function(err, data) {
            if (err || !data || !data.user || !data.pin) {
                return sendJsonCompressed(req, res, 400, { ok: false });
            }
            const k = String(data.user).trim().toLowerCase();
            const u = usersDB[k];
            const valid = Boolean(u && u.pinCode && String(u.pinCode) === String(data.pin).trim());
            return sendJsonCompressed(req, res, 200, { ok: valid });
        });
    }

    if (req.method === 'POST' && urlPath === '/api/user/pin/forgot') {
        return readBodyJSON(req, function(err, data) {
            if (err || !data || !data.user) {
                return sendJsonCompressed(req, res, 400, { ok: false });
            }
            const k = String(data.user).trim().toLowerCase();
            const u = usersDB[k];
            if (!u || !u.pinCode) {
                return sendJsonCompressed(req, res, 404, { ok: false, message: 'ПИН-код не установлен' });
            }
            pinResetsDB[k] = {
                key: k,
                username: u.username,
                unit: u.unit || '—',
                question: u.pinQuestion || 'Контрольный вопрос не задан',
                expectedAnswer: u.pinAnswer || '',
                userAnswer: '',
                status: 'waiting_user',
                time: getServerDateTime()
            };
            writeJSON(PIN_RESET_FILE, pinResetsDB, true);
            broadcastAlert(
                u.username,
                '#facc15',
                getServerDateTime(),
                'АДМИН',
                '🔐 ЗАБЫТ ПИН-КОД: Боец ' + u.username + ' (' + (u.unit || '') + ') запросил разблокировку! Откройте "Пользователи и заявки".'
            );
            broadcastWS({ type: 'users_updated' });
            return sendJsonCompressed(req, res, 200, { ok: true, question: pinResetsDB[k].question });
        });
    }

    if (req.method === 'POST' && urlPath === '/api/user/pin/answer') {
        return readBodyJSON(req, function(err, data) {
            if (err || !data || !data.user || !data.answer) {
                return sendJsonCompressed(req, res, 400, { ok: false });
            }
            const k = String(data.user).trim().toLowerCase();
            if (!pinResetsDB[k]) {
                return sendJsonCompressed(req, res, 404, { ok: false });
            }
            pinResetsDB[k].userAnswer = String(data.answer).trim();
            pinResetsDB[k].status = 'waiting_admin';
            writeJSON(PIN_RESET_FILE, pinResetsDB, true);
            broadcastAlert(
                pinResetsDB[k].username,
                '#38bdf8',
                getServerDateTime(),
                'АДМИН',
                '🔑 ОТВЕТ НА ВОПРОС ПИН-КОДА от ' + pinResetsDB[k].username + ': «' + pinResetsDB[k].userAnswer + '». Подтвердите разблокировку!'
            );
            broadcastWS({ type: 'users_updated' });
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }

    if (req.method === 'GET' && urlPath === '/api/user/pin/status') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const k = (myUrl.searchParams.get('user') || '').trim().toLowerCase();
        const u = usersDB[k] || {};
        const rst = pinResetsDB[k] || null;
        return sendJsonCompressed(req, res, 200, {
            hasPin: Boolean(u.pinCode),
            question: u.pinQuestion || '',
            resetState: rst ? rst.status : 'none'
        });
    }


    if (req.method === 'GET' && urlPath === '/api/admin/users') {
        if (!isValidAdminRequest(req)) return sendJsonCompressed(req, res, 403, { ok: false, message: 'Нет прав администратора' });
        const pending = new Array();
        const approved = new Array();
        Object.keys(usersDB).forEach(function(k) {
            const u = usersDB[k];
            const item = {
                key: k,
                username: u.username,
                password: '••••••',
                streamPin: u.streamPin ? '••••' : '',
                pinCode: u.pinCode ? '••••' : '',
                pinQuestion: u.pinQuestion || '',
                pinAnswer: '',
                unit: u.unit || '—',
                permissions: u.permissions || { row: false, stream: false, maps: false, archive: false, table: false }
            };
            if (u.approved === false) pending.push(item);
            else approved.push(item);
        });
        const pinResets = Object.values(pinResetsDB).filter(function(r) { return r && r.status !== 'unlocked'; });
        return sendJsonCompressed(req, res, 200, { pending: pending, approved: approved, pinResets: pinResets });
    }

    if (req.method === 'POST' && urlPath === '/api/admin/users/action') {
        if (!isValidAdminRequest(req)) return sendJsonCompressed(req, res, 403, { ok: false, message: 'Нет прав администратора' });
        return readBodyJSON(req, function(err, data) {
            const targetKey = (data && data.key) ? String(data.key).trim().toLowerCase() : '';
            if (!err && targetKey && usersDB[targetKey]) {
                if (data.action === 'approve') usersDB[targetKey].approved = true;
                else if (data.action === 'delete') {
                    const delKey = targetKey;
                    delete usersDB[targetKey];
                    delete friendsDB[delKey];
                    delete requestsDB[delKey];
                    delete lastSeenDB[delKey];
                    delete onlinePresenceCache[delKey];
                    Object.keys(friendsDB).forEach(function(k) {
                        if (Array.isArray(friendsDB[k])) {
                            friendsDB[k] = friendsDB[k].filter(function(n) { return String(n).trim().toLowerCase() !== delKey; });
                        }
                    });
                    Object.keys(requestsDB).forEach(function(k) {
                        if (Array.isArray(requestsDB[k])) {
                            requestsDB[k] = requestsDB[k].filter(function(n) { return String(n).trim().toLowerCase() !== delKey; });
                        }
                    });
                    fcmTokens = fcmTokens.filter(function(t) {
                        return String(t.callsign || '').trim().toLowerCase() !== delKey;
                    });
                    writeJSON(FCM_FILE, fcmTokens, true);
                    writeJSON(FRIENDS_FILE, friendsDB, true);
                    writeJSON(REQUESTS_FILE, requestsDB, true);
                    broadcastWS({ type: 'user_deleted', user: delKey });
                }

                else if (data.action === 'approve_pin_reset') {
                    delete usersDB[targetKey].pinCode;
                    delete usersDB[targetKey].pinQuestion;
                    delete usersDB[targetKey].pinAnswer;
                    if (pinResetsDB[targetKey]) {
                        pinResetsDB[targetKey].status = 'unlocked';
                        writeJSON(PIN_RESET_FILE, pinResetsDB, true);
                    }
                    broadcastWS({ type: 'pin_unlocked_by_admin', user: targetKey });
                }
                else if (data.action === 'set_perm' && data.permName) {
                    if (!usersDB[targetKey].permissions) {
                        usersDB[targetKey].permissions = { row: false, stream: false, maps: false, archive: false, table: false };
                    }
                    usersDB[targetKey].permissions[data.permName] = Boolean(data.permVal);
                }
                writeJSON(USERS_FILE, usersDB, true);
                broadcastWS({ type: 'users_updated' });
                return sendJsonCompressed(req, res, 200, { ok: true });
            }
            return sendJsonCompressed(req, res, 404, { ok: false, message: 'Пользователь не найден в базе' });
        });
    }

    if (req.method === 'GET' && urlPath === '/maps-list') {
        return sendJsonCompressed(req, res, 200, mapsHistory, 'no-store');
    }

    if (req.method === 'GET' && urlPath === '/archive-data') {
        return sendJsonCompressed(req, res, 200, archiveHistory, 'no-store');
    }

    if (req.method === 'POST' && urlPath === '/upload-map') {
        if (!isValidAdminRequest(req)) {
            res.writeHead(403);
            return res.end('Forbidden');
        }
        const chunks = new Array();

        req.on('data', function(chunk) { chunks.push(chunk); });
        req.on('end', function() {
            try {
                const msg = JSON.parse(Buffer.concat(chunks).toString('utf8'));
                if (msg && msg.image) {
                    saveAndBroadcastMap(msg);
                    return sendJsonCompressed(req, res, 200, { ok: true, maps: mapsHistory });
                }
                res.writeHead(400);
                res.end(JSON.stringify({ ok: false }));
            } catch (e) {
                res.writeHead(500);
                res.end(JSON.stringify({ ok: false }));
            }
        });
        return;
    }

    if (urlPath === '/api/messenger/sync' && req.method === 'GET') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const user = myUrl.searchParams.get('user');
        if (!user) {
            return sendJsonCompressed(req, res, 200, { friends: [], requests: [], avatarHash: '' }, 'no-store');
        }
        const myLowerName = String(user).trim().toLowerCase();
        if ((myLowerName === 'муравей' || myLowerName === 'админ') && !isValidAdminRequest(req)) {
            return sendJsonCompressed(req, res, 403, { friends: [], requests: [], avatarHash: '' }, 'no-store');
        }

        const myFriends = Array.isArray(friendsDB[myLowerName]) ? friendsDB[myLowerName] : [];
        const myReads = db.lastRead[myLowerName] || {};
        const listData = myFriends.map(function(friendName) {
            const sortedRoom = [myLowerName, String(friendName).trim().toLowerCase()].sort();
            const pair = sortedRoom.join(',');
            const roomId = pair + '_' + pair;
            return buildChatPreviewItem(friendName, roomId, myLowerName, myReads[roomId] || 0, false, true);
        });

        Object.keys(groupsDB).forEach(function(groupId) {
            const group = groupsDB[groupId];
            const normGid = String(groupId).trim().toLowerCase();
            if (group && Array.isArray(group.members) && group.members.some(function(m) {
                return String(m).trim().toLowerCase() === myLowerName;
            })) {
                listData.push(buildChatPreviewItem(group.name, roomsDB[normGid] ? normGid : groupId, myLowerName, myReads[groupId] || 0, true, true));
            }
        });

        const reqList = Array.isArray(requestsDB[myLowerName]) ? requestsDB[myLowerName] : [];
        const uMe = usersDB[myLowerName] || {};
        const avHash = uMe.avatar ? String(uMe.avatar.length) : '';

        return sendJsonCompressed(req, res, 200, {
            friends: listData,
            requests: reqList,
            avatarHash: avHash
        }, 'no-store');
    }

    if (urlPath === '/api/friends/get' && req.method === 'GET') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const user = myUrl.searchParams.get('user');
        const omitAvatars = myUrl.searchParams.get('noav') === '1';
          if (!user) {
            return sendJsonCompressed(req, res, 200, new Array());
        }
        const myLowerName = String(user).trim().toLowerCase();
        if ((myLowerName === 'муравей' || myLowerName === 'админ') && !isValidAdminRequest(req)) {
            return sendJsonCompressed(req, res, 403, [], 'no-store');
        }

        const myFriends = Array.isArray(friendsDB[myLowerName]) ? friendsDB[myLowerName] : new Array();
        const myReads = db.lastRead[myLowerName] || {};
        const listData = myFriends.map(function(friendName) {
            const sortedRoom = Array.of(myLowerName, String(friendName).trim().toLowerCase()).sort();
            const pair = sortedRoom.join(',');
            const roomId = pair + '_' + pair;
            return buildChatPreviewItem(friendName, roomId, myLowerName, myReads[roomId] || 0, false, omitAvatars);
        });
        Object.keys(groupsDB).forEach(function(groupId) {
            const group = groupsDB[groupId];
            const normGid = String(groupId).trim().toLowerCase();
            if (group && Array.isArray(group.members) && group.members.some(function(m) {
                return String(m).trim().toLowerCase() === myLowerName;
            })) {
                listData.push(buildChatPreviewItem(group.name, roomsDB[normGid] ? normGid : groupId, myLowerName, myReads[groupId] || 0, true, omitAvatars));
            }
        });
        return sendJsonCompressed(req, res, 200, listData, 'no-store');

    }

    if (urlPath === '/api/friends/request/send' && req.method === 'POST') {
        return readBodyJSON(req, function(err, data) {
            if (err || !data || !data.from || !data.to) {
                return sendJsonCompressed(req, res, 400, { success: false, message: 'Неполные данные' });
            }
            const fromKey = data.from.trim().toLowerCase();
            const targetKey = data.to.trim().toLowerCase();
            if (!usersDB[fromKey] || !usersDB[targetKey] || usersDB[targetKey].approved === false) {
                return sendJsonCompressed(req, res, 200, { success: false, message: 'Такой позывной не найден или не одобрен в системе!' });
            }
            if (fromKey === targetKey) {
                return sendJsonCompressed(req, res, 200, { success: false, message: 'Нельзя добавить самого себя!' });
            }
            if (!Array.isArray(requestsDB[targetKey])) requestsDB[targetKey] = new Array();
            const alreadyRequested = requestsDB[targetKey].some(function(n) {
                return n.toLowerCase() === fromKey;
            });
            if (!alreadyRequested) {
                const senderObj = usersDB[fromKey];
                const targetObj = usersDB[targetKey];
                requestsDB[targetKey].push(senderObj.username);
                writeJSON(REQUESTS_FILE, requestsDB, true);
                const unitNote = senderObj.unit ? (' (' + senderObj.unit + ')') : '';
                sendChatBackgroundPushOnly(
                    senderObj.username,
                    targetObj.username,
                    '👤 Заявка в друзья от ' + senderObj.username + unitNote + '! Нажмите на значок контакта в шапке.'
                );
            }
            broadcastWS({ type: 'users_updated' });
            return sendJsonCompressed(req, res, 200, { success: true });
        });
    }

    if (urlPath === '/api/friends/requests' && req.method === 'GET') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const user = myUrl.searchParams.get('user');
        const list = (user && Array.isArray(requestsDB[user.toLowerCase()])) ? requestsDB[user.toLowerCase()] : new Array();
        return sendJsonCompressed(req, res, 200, list, 'no-store');
    }

    if (urlPath === '/api/friends/request/respond' && req.method === 'POST') {
        return readBodyJSON(req, function(err, data) {
            if (err || !data || !data.user || !data.from || !data.action) {
                res.writeHead(400);
                return res.end('Bad');
            }
            const myL = data.user.trim().toLowerCase();
            const fromL = data.from.trim().toLowerCase();
            const hadRealRequest = Array.isArray(requestsDB[myL]) && requestsDB[myL].some(function(n) {
                return String(n).trim().toLowerCase() === fromL;
            });
            if (Array.isArray(requestsDB[myL])) {
                requestsDB[myL] = requestsDB[myL].filter(function(n) { return String(n).trim().toLowerCase() !== fromL; });
                writeJSON(REQUESTS_FILE, requestsDB, true);
            }
            if (data.action === 'accept' && hadRealRequest && usersDB[myL] && usersDB[fromL]) {
                const tMy = usersDB[myL].username;
                const tFr = usersDB[fromL].username;
                if (!Array.isArray(friendsDB[myL])) friendsDB[myL] = new Array();
                if (!friendsDB[myL].some(function(n) { return n.toLowerCase() === fromL; })) friendsDB[myL].push(tFr);
                if (!Array.isArray(friendsDB[fromL])) friendsDB[fromL] = new Array();
                if (!friendsDB[fromL].some(function(n) { return n.toLowerCase() === myL; })) friendsDB[fromL].push(tMy);
                writeJSON(FRIENDS_FILE, friendsDB, true);
                sendChatBackgroundPushOnly(
                    tMy,
                    tFr,
                    '✅ Боец ' + tMy + ' принял(а) вашу заявку в друзья!'
                );
            }
            broadcastWS({ type: 'users_updated' });
            res.writeHead(200);
            res.end('OK');
        });
    }

    if (urlPath === '/api/friends/remove' && req.method === 'POST') {
        return readBodyJSON(req, function(err, data) {
            if (!err && data && data.user && data.target) {
                const uKey = String(data.user).trim().toLowerCase();
                const tKey = String(data.target).trim().toLowerCase();
                if (Array.isArray(friendsDB[uKey])) {
                    friendsDB[uKey] = friendsDB[uKey].filter(function(n) { return String(n).trim().toLowerCase() !== tKey; });
                }
                if (Array.isArray(friendsDB[tKey])) {
                    friendsDB[tKey] = friendsDB[tKey].filter(function(n) { return String(n).trim().toLowerCase() !== uKey; });
                }
                writeJSON(FRIENDS_FILE, friendsDB, true);
                broadcastWS({ type: 'users_updated' });
            }
            return sendJsonCompressed(req, res, 200, { ok: true }, 'no-store');
        });
    }

    if (urlPath === '/api/friends/save' && req.method === 'POST') {
        // Отключаем полную перезапись чужим массивом с клиента, чтобы старые вкладки не воскрешали удалённых друзей
        return sendJsonCompressed(req, res, 200, { ok: true }, 'no-store');
    }

    if (urlPath === '/api/groups/create' && req.method === 'POST') {
        return readBodyJSON(req, function(err, data) {
            if (err || !data || !data.creator || !data.groupName || !Array.isArray(data.members)) {
                res.writeHead(400);
                return res.end('Bad');
            }
            const groupId = 'group_' + crypto.randomBytes(6).toString('hex');
            if (!data.members.map(function(m) { return m.toLowerCase(); }).includes(data.creator.toLowerCase())) {
                data.members.push(data.creator);
            }
            groupsDB[groupId] = { name: data.groupName, members: data.members, creator: data.creator };
            writeJSON(GROUPS_FILE, groupsDB);
            broadcastWS({ type: 'users_updated' });
            return sendJsonCompressed(req, res, 200, { success: true, groupId: groupId });
        });
    }

    if (urlPath === '/api/groups/delete' && req.method === 'POST') {
        return readBodyJSON(req, function(err, data) {
            if (!err && data && data.groupId && groupsDB[data.groupId]) {
                const reqUser = String(data.user || '').trim().toLowerCase();
                if (reqUser && Array.isArray(groupsDB[data.groupId].members)) {
                    groupsDB[data.groupId].members = groupsDB[data.groupId].members.filter(function(m) {
                        return String(m).trim().toLowerCase() !== reqUser;
                    });
                }
                if (!reqUser || !Array.isArray(groupsDB[data.groupId].members) || groupsDB[data.groupId].members.length === 0) {
                    delete groupsDB[data.groupId];
                    if (roomsDB[data.groupId]) {
                        delete roomsDB[data.groupId];
                        writeJSON(CHAT_ROOMS_FILE, roomsDB);
                    }
                }
                writeJSON(GROUPS_FILE, groupsDB);
                broadcastWS({ type: 'users_updated' });
            }
            res.writeHead(200);
            res.end('OK');
        });
    }

    if (urlPath === '/api/messages/delete' && req.method === 'POST') {
        return readBodyJSON(req, function(err, data) {
            const roomKey = data && data.room ? String(data.room).trim().toLowerCase() : '';
            if (!err && roomKey && data.messageId && Array.isArray(roomsDB[roomKey])) {
                roomsDB[roomKey] = roomsDB[roomKey].filter(function(m) { return m.id !== data.messageId; });
                writeJSON(CHAT_ROOMS_FILE, roomsDB, true);
                broadcastToChatRoom(roomKey, { type: 'chat_msg_deleted', room: roomKey, messageId: data.messageId });
            }
            res.writeHead(200);
            res.end('OK');
        });
    }

    if (urlPath === '/api/messages/clear-room' && req.method === 'POST') {
        return readBodyJSON(req, function(err, data) {
            const roomKey = data && data.room ? String(data.room).trim().toLowerCase() : '';
            if (!err && roomKey) {
                deleteRoomMediaFiles(roomKey);
                delete roomsDB[roomKey];
                Object.keys(db.lastRead).forEach(function(u) {
                    if (db.lastRead[u]) delete db.lastRead[u][roomKey];
                });
                writeJSON(CHAT_ROOMS_FILE, roomsDB, true);
                writeJSON(READS_FILE, db.lastRead, true);
                broadcastToChatRoom(roomKey, { type: 'chat_room_cleared', room: roomKey });
            }
            return sendJsonCompressed(req, res, 200, { ok: true }, 'no-store');
        });
    }


    if (urlPath === '/api/messages/edit' && req.method === 'POST') {
        return readBodyJSON(req, function(err, data) {
            const roomKey = data && data.room ? String(data.room).trim().toLowerCase() : '';
            if (!err && roomKey && data.messageId && typeof data.text === 'string' && Array.isArray(roomsDB[roomKey])) {
                const cleanTxt = data.text.trim();
                const msg = roomsDB[roomKey].find(function(m) { return String(m.id) === String(data.messageId); });
                if (msg && cleanTxt && (!msg.type || msg.type === 'text')) {
                    msg.text = cleanTxt;
                    msg.edited = true;
                    writeJSON(CHAT_ROOMS_FILE, roomsDB, true);
                    broadcastToChatRoom(roomKey, { type: 'chat_msg_edited', room: roomKey, messageId: msg.id, text: msg.text });
                }
            }
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }

    if (urlPath === '/api/messages/react' && req.method === 'POST') {
        return readBodyJSON(req, function(err, data) {
            const roomKey = data && data.room ? String(data.room).trim().toLowerCase() : '';
            const uKey = data && data.user ? String(data.user).trim() : '';
            const emoji = data && data.emoji ? String(data.emoji).trim() : '';
            if (!err && roomKey && data.messageId && uKey && emoji && Array.isArray(roomsDB[roomKey])) {
                const msg = roomsDB[roomKey].find(function(m) { return String(m.id) === String(data.messageId); });
                if (msg) {
                    if (!msg.reactions || typeof msg.reactions !== 'object') msg.reactions = {};
                    if (!Array.isArray(msg.reactions[emoji])) msg.reactions[emoji] = [];
                    const idx = msg.reactions[emoji].findIndex(function(x) { return String(x).toLowerCase() === uKey.toLowerCase(); });
                    if (idx === -1) msg.reactions[emoji].push(uKey);
                    else msg.reactions[emoji].splice(idx, 1);
                    if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
                    writeJSON(CHAT_ROOMS_FILE, roomsDB, false);
                    broadcastToChatRoom(roomKey, { type: 'chat_msg_reacted', room: roomKey, messageId: msg.id, reactions: msg.reactions });
                }
            }
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }

    if (urlPath === '/api/voice/transcribe' && req.method === 'POST') {
        return readBodyJSON(req, async function(err, data) {
            const rawUrl = (data && data.audioUrl) ? String(data.audioUrl).trim() : '';
            const cleanRel = decodeURIComponent(rawUrl.replace(/^https?:\/\/[^/]+/, '').split('?')[0]);
            if (!cleanRel) return sendJsonCompressed(req, res, 200, { ok: false });

            let foundMsg = null;
            Object.keys(roomsDB).forEach(function(rk) {
                if (foundMsg || !Array.isArray(roomsDB[rk])) return;
                const hit = roomsDB[rk].find(function(m) {
                    return m && m.type === 'audio' && decodeURIComponent(String(m.text || '').split('?')[0]) === cleanRel;
                });
                if (hit) foundMsg = hit;
            });

            if (foundMsg && foundMsg.transcript && foundMsg.transcript.trim().length > 0) {
                return sendJsonCompressed(req, res, 200, { ok: true, text: foundMsg.transcript.trim() });
            }

            const fullFile = path.join(UPLOADS_DIR, path.basename(cleanRel));
            if (!fs.existsSync(fullFile)) {
                return sendJsonCompressed(req, res, 200, { ok: false, text: '' });
            }

            try {
                const textResult = await transcribeAudioOfflineWhisper(fullFile);
                if (textResult) {
                    if (foundMsg) {
                        foundMsg.transcript = textResult;
                        writeJSON(CHAT_ROOMS_FILE, roomsDB, false);
                    }
                    return sendJsonCompressed(req, res, 200, { ok: true, text: textResult });
                }
            } catch (e) {
                console.error('Whisper worker error:', e.message);
            }

            return sendJsonCompressed(req, res, 200, { ok: false, text: '' });
        });
    }

    if (urlPath === '/api/typing' && req.method === 'POST') {
        return readBodyJSON(req, function(err, data) {
            if (!err && data && data.user && data.room) {
                const uClean = String(data.user).trim();
                markUserOnline(uClean);
                if (!typingDB[data.room]) typingDB[data.room] = {};
                if (data.typing === false) delete typingDB[data.room][uClean];
                else typingDB[data.room][uClean] = Date.now();
                broadcastWS({ type: 'chat_typing', room: data.room, user: uClean, typing: data.typing !== false });
            }
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }
    if (urlPath === '/api/messages' && req.method === 'GET') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const room = String(myUrl.searchParams.get('room') || '').trim().toLowerCase();
        const reqUser = (myUrl.searchParams.get('user') || '').trim().toLowerCase();
        const sinceTs = Number(myUrl.searchParams.get('since') || 0);
        if (room && reqUser && !isUserAllowedForRoom(req, reqUser, room)) {
            return sendJsonCompressed(req, res, 403, { ok: false, messages: [], message: 'Нет доступа к чату' }, 'no-store');
        }
        const rawList = (room && Array.isArray(roomsDB[room])) ? roomsDB[room] : new Array();
        if (reqUser) {
            if (room && rawList.length > 0) {
                const lastMsgTs = Number(rawList.at(-1).timestamp || 0);
                if (!db.lastRead[reqUser]) db.lastRead[reqUser] = {};
                if ((db.lastRead[reqUser][room] || 0) < lastMsgTs) {
                    db.lastRead[reqUser][room] = Date.now();
                    writeJSON(READS_FILE, db.lastRead);
                    broadcastWS({ type: 'chat_room_read', room: room, reader: reqUser, readAt: db.lastRead[reqUser][room] });
                }
            }
        }
        let partnerOnline = false;
        let partnerLastSeen = '';
        let otherParticipants = new Array();
        if (room) {
            if (groupsDB[room] && Array.isArray(groupsDB[room].members)) {
                otherParticipants = groupsDB[room].members.map(function(m) { return String(m).trim().toLowerCase(); }).filter(function(m) { return m !== reqUser; });
                partnerOnline = otherParticipants.some(function(m) { return isUserOnlineNow(m); });
            } else {
                const pairParts = room.split('_').at(0).split(',');
                otherParticipants = pairParts.map(function(p) { return String(p).trim().toLowerCase(); }).filter(function(p) { return p !== reqUser; });
                if (otherParticipants.length > 0) {
                    const pKey = otherParticipants.at(0);
                    partnerOnline = isUserOnlineNow(pKey);
                    partnerLastSeen = getUserLastSeenStr(pKey);
                }
            }
        }
        const activeTypers = new Array();
        if (room && typingDB[room]) {
            const nowTs = Date.now();
            Object.keys(typingDB[room]).forEach(function(tUser) {
                if (nowTs - typingDB[room][tUser] < 4500) {
                    if (tUser.toLowerCase() !== reqUser) activeTypers.push(tUser);
                } else {
                    delete typingDB[room][tUser];
                }
            });
        }
        const filteredRaw = sinceTs > 0 ? rawList.filter(function(m) { return Number(m.timestamp || 0) >= sinceTs; }) : rawList;
        const enriched = filteredRaw.map(function(msg) {
            const senderLow = String(msg.sender || '').trim().toLowerCase();
            const msgTs = Number(msg.timestamp || 0);
            let isRead = false;
            if (otherParticipants.length > 0) {
                isRead = otherParticipants.some(function(part) {
                    if (part === senderLow) return false;
                    const pRead = (db.lastRead[part] && db.lastRead[part][room]) ? Number(db.lastRead[part][room]) : 0;
                    return pRead >= msgTs && msgTs > 0;
                });
            }
            return Object.assign({}, msg, { read: isRead });
        });
        return sendJsonCompressed(req, res, 200, {
                    messages: enriched,
            totalCount: rawList.length,
            isDelta: sinceTs > 0,
            partnerOnline: partnerOnline,
            partnerLastSeen: partnerLastSeen,
            typingUsers: activeTypers
        }, 'no-store');

    }

    if (urlPath === '/api/messages/read' && req.method === 'POST') {
        return readBodyJSON(req, function(err, data) {
            if (!err && data && data.user && data.room) {
                const myL = String(data.user).trim().toLowerCase();
                markUserOnline(myL);
                if (!db.lastRead[myL]) db.lastRead[myL] = {};
                const ts = Date.now() + 500;
                db.lastRead[myL][data.room] = ts;
                writeJSON(READS_FILE, db.lastRead);
                broadcastWS({ type: 'chat_room_read', room: data.room, reader: myL, readAt: ts });
            }
            res.writeHead(200);
            res.end('OK');
        });
    }

      if (urlPath === '/api/fast-txt' && req.method === 'GET') {
        const u = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const s = u.searchParams.get('s');
        const r = u.searchParams.get('r');
        const t = u.searchParams.get('t');
        const cid = u.searchParams.get('c');
        if (!s || !r || !t) {
            res.writeHead(400);
            return res.end('0');
        }
        const isPixel = u.searchParams.get('px') === '1';
        if (isPixel) {
            saveMultipartChatMsg({
                sender: s,
                room: r,
                type: 'text',
                text: t,
                clientMsgId: cid || null,
                quoteId: u.searchParams.get('qid') || null,
                quoteText: u.searchParams.get('qt') || null,
                quoteSender: u.searchParams.get('qs') || null
            }, null, '', '', req, null);
            const gif1x1 = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
            res.writeHead(200, {
                'Content-Type': 'image/gif',
                'Content-Length': gif1x1.length,
                'Cache-Control': 'no-store'
            });
            return res.end(gif1x1);
        }

        return saveMultipartChatMsg({
            sender: s,
            room: r,
            type: 'text',
            text: t,
            clientMsgId: cid || null,
            quoteId: u.searchParams.get('qid') || null,
            quoteText: u.searchParams.get('qt') || null,
            quoteSender: u.searchParams.get('qs') || null
        }, null, '', '', req, res);
    }


    if (urlPath === '/api/send-chunk' && req.method === 'POST') {
        const uObj = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const uploadId = String(uObj.searchParams.get('uploadId') || '').replace(/[^a-zA-Z0-9_-]/g, '');
        const idx = Number(uObj.searchParams.get('idx') || 0);
        const total = Number(uObj.searchParams.get('total') || 1);
        if (!uploadId) {
            res.writeHead(400);
            return res.end('No uploadId');
        }
        const partFile = path.join(UPLOADS_DIR, 'tmp_' + uploadId + '_' + idx + '.part');
        const chunks = [];
        req.on('data', function(c) { chunks.push(c); });
        req.on('end', async function() {
            try {
                const buf = Buffer.concat(chunks);
                await fs.promises.writeFile(partFile, buf);
                if (idx + 1 < total) {
                    return sendJsonCompressed(req, res, 200, { ok: true, done: false, idx: idx });
                }
                const allParts = [];
                for (let p = 0; p < total; p++) {
                    const pf = path.join(UPLOADS_DIR, 'tmp_' + uploadId + '_' + p + '.part');
                    if (!fs.existsSync(pf)) {
                        return sendJsonCompressed(req, res, 409, { ok: false, missingChunk: p });
                    }
                    allParts.push(await fs.promises.readFile(pf));
                }
                for (let p = 0; p < total; p++) {
                    const pf = path.join(UPLOADS_DIR, 'tmp_' + uploadId + '_' + p + '.part');
                    try { fs.unlinkSync(pf); } catch (e) {}
                }
                const fullBuffer = Buffer.concat(allParts);
                const origName = decodeURIComponent(uObj.searchParams.get('fileName') || 'media.webm');
                const fileExt = origName.includes('.') ? origName.split('.').pop() : 'webm';
                const fields = {
                    sender: decodeURIComponent(uObj.searchParams.get('sender') || ''),
                    room: decodeURIComponent(uObj.searchParams.get('room') || ''),
                    type: decodeURIComponent(uObj.searchParams.get('type') || 'video'),
                    clientMsgId: decodeURIComponent(uObj.searchParams.get('clientMsgId') || '') || null,
                    quoteId: decodeURIComponent(uObj.searchParams.get('quoteId') || '') || null,
                    quoteText: decodeURIComponent(uObj.searchParams.get('quoteText') || '') || null,
                    quoteSender: decodeURIComponent(uObj.searchParams.get('quoteSender') || '') || null,
                    forwardedFrom: decodeURIComponent(uObj.searchParams.get('forwardedFrom') || '') || null,
                    transcript: decodeURIComponent(uObj.searchParams.get('transcript') || '') || ''
                };
                return saveMultipartChatMsg(fields, fullBuffer, fileExt, origName, req, res);
            } catch (err) {
                res.writeHead(500);
                return res.end(JSON.stringify({ ok: false }));
            }
        });
        return;
    }

    if (urlPath === '/api/send' && req.method === 'POST') {
        return handleMultipartSend(req, res);
    }


    if (urlPath.startsWith('/uploads/')) {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const isDownload = myUrl.searchParams.get('dl') === '1';
        const customName = myUrl.searchParams.get('name') || path.basename(urlPath);
        const fileName = path.basename(urlPath);
        const filePath = path.join(UPLOADS_DIR, fileName);
        fs.stat(filePath, function(err, stat) {
            if (err || !stat.isFile()) {
                res.writeHead(404);
                return res.end('File Not Found');
            }
            let contentType = 'application/octet-stream';
            const ext = path.extname(urlPath).toLowerCase();
            if (!isDownload) {
                if (ext === '.mp4') contentType = fileName.startsWith('audio_') ? 'audio/mp4' : 'video/mp4';
                else if (ext === '.webm') contentType = fileName.startsWith('audio_') ? 'audio/webm' : 'video/webm';
                else if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
                else if (ext === '.png') contentType = 'image/png';
                else if (ext === '.gif') contentType = 'image/gif';
                else if (ext === '.pdf') contentType = 'application/pdf';
            }
            const safeInlineExts = new Set(['.mp4', '.webm', '.jpg', '.jpeg', '.png', '.gif', '.webp', '.mp3', '.ogg']);
            const forceAttach = isDownload || !safeInlineExts.has(ext);
            const dispHeader = forceAttach
                ? ('attachment; filename*=UTF-8\'\'' + encodeURIComponent(customName))
                : '';

            const range = req.headers.range;
            if (range) {
                const parts = range.replace(/bytes=/, "").split("-");
                const start = parseInt(parts.at(0), 10);
                let end = parts.at(1) ? parseInt(parts.at(1), 10) : stat.size - 1;
                if (isNaN(start) || start < 0 || start >= stat.size) {
                    res.writeHead(416, { 'Content-Range': 'bytes */' + stat.size });
                    return res.end();
                }
                if (isNaN(end) || end >= stat.size) {
                    end = stat.size - 1;
                }

                const rangeHeaders = {
                    'Content-Range': 'bytes ' + start + '-' + end + '/' + stat.size,
                    'Accept-Ranges': 'bytes',
                    'Content-Length': (end - start) + 1,
                    'Content-Type': contentType,
                    'Cache-Control': 'public, max-age=604800'
                };
                if (dispHeader) rangeHeaders['Content-Disposition'] = dispHeader;

                res.writeHead(206, rangeHeaders);
                const rStream = fs.createReadStream(filePath, { start: start, end: end, highWaterMark: 64 * 1024 });
                rStream.on('error', function() { try { res.end(); } catch (e) {} });
                req.on('close', function() { rStream.destroy(); });
                rStream.pipe(res);
            } else {
                const headers = {
                    'Content-Length': stat.size,
                    'Content-Type': contentType,
                    'Accept-Ranges': 'bytes',
                    'Cache-Control': 'public, max-age=604800'
                };
                if (dispHeader) headers['Content-Disposition'] = dispHeader;

                res.writeHead(200, headers);
                const fStream = fs.createReadStream(filePath, { highWaterMark: 64 * 1024 });
                fStream.on('error', function() { try { res.end(); } catch (e) {} });
                req.on('close', function() { fStream.destroy(); });
                fStream.pipe(res);
            }
        });
        return;
    }


    const APK_FILE_PATH = path.join(storagePath, 'msb55115-latest.apk');
    const APK_META_FILE = path.join(storagePath, 'apk_meta.json');
    const APP_LINK_FILE = path.join(storagePath, 'app_link.json');
    const DEFAULT_APP_LINK = ['https://disk.yandex', 'ru/d/kCkGjTmKWbmFMQ'].join('.');

    if (req.method === 'GET' && urlPath === '/api/app/link') {
        const saved = readJSON(APP_LINK_FILE, { url: DEFAULT_APP_LINK, updatedAt: '' });
        if (!saved.url) saved.url = DEFAULT_APP_LINK;
        return sendJsonCompressed(req, res, 200, { ok: true, url: saved.url, updatedAt: saved.updatedAt || '' }, 'no-store');
    }

    if (req.method === 'POST' && urlPath === '/api/app/link') {
        if (!isValidAdminRequest(req)) return sendJsonCompressed(req, res, 403, { ok: false, message: 'Нет прав администратора' });
        return readBodyJSON(req, function(err, data) {
            const rawUrl = (data && data.url) ? String(data.url).trim() : '';
            if (!rawUrl || !rawUrl.startsWith('http')) {
                return sendJsonCompressed(req, res, 400, { ok: false, message: 'Укажите корректную ссылку (https://...)' });
            }
            const payload = { url: rawUrl, updatedAt: getServerDateTime() };
            writeJSON(APP_LINK_FILE, payload, true);
            broadcastWS({ type: 'app_link_updated', url: payload.url, updatedAt: payload.updatedAt });
            return sendJsonCompressed(req, res, 200, { ok: true, url: payload.url, updatedAt: payload.updatedAt });
        });
    }

    if (req.method === 'GET' && urlPath === '/api/app/yandex-apk') {
        const saved = readJSON(APP_LINK_FILE, { url: DEFAULT_APP_LINK });
        const targetPublicUrl = (saved && saved.url) ? saved.url : DEFAULT_APP_LINK;
        if (!targetPublicUrl.includes('disk.yandex')) {
            res.writeHead(302, { 'Location': targetPublicUrl, 'Cache-Control': 'no-store' });
            return res.end();
        }
        const apiHost = ['https://cloud-api', 'yandex', 'net'].join('.');
        const apiUrl = apiHost + '/v1/disk/public/resources/download?public_key=' + encodeURIComponent(targetPublicUrl);
        https.get(apiUrl, { timeout: 10000 }, function(yRes) {
            let raw = '';
            yRes.on('data', function(chunk) { raw += chunk; });
            yRes.on('end', function() {
                try {
                    const parsed = JSON.parse(raw);
                    if (parsed && parsed.href) {
                        res.writeHead(302, {
                            'Location': parsed.href,
                            'Cache-Control': 'no-store'
                        });
                        return res.end();
                    }
                } catch (e) {}
                res.writeHead(302, { 'Location': targetPublicUrl });
                res.end();
            });
        }).on('error', function() {
            res.writeHead(302, { 'Location': targetPublicUrl });
            res.end();
        });
        return;
    }

    if (req.method === 'GET' && urlPath === '/api/app/version') {

        const meta = readJSON(APK_META_FILE, { versionCode: 1, versionName: '1.0', hasApk: false });
        meta.hasApk = fs.existsSync(APK_FILE_PATH);
        return sendJsonCompressed(req, res, 200, meta, 'no-store');
    }

    if (req.method === 'GET' && urlPath === '/api/app/download.apk') {
        if (!fs.existsSync(APK_FILE_PATH)) {
            res.writeHead(404);
            return res.end('APK not found');
        }
        const stat = fs.statSync(APK_FILE_PATH);
        res.writeHead(200, {
            'Content-Type': 'application/vnd.android.package-archive',
            'Content-Disposition': 'attachment; filename="MSB55115.apk"',
            'Content-Length': stat.size,
            'Cache-Control': 'no-store'
        });
        return fs.createReadStream(APK_FILE_PATH).pipe(res);
    }

    if (req.method === 'POST' && urlPath === '/api/app/upload-apk-chunk') {
        if (!isValidApkUploadRequest(req)) {
            res.writeHead(403);
            return res.end('Forbidden');
        }
        const idx = Number(req.headers['x-chunk-index'] || 0);

        const total = Number(req.headers['x-total-chunks'] || 1);
        const verCode = Number(req.headers['x-version-code'] || Math.floor(Date.now() / 1000));
        const verName = decodeURIComponent(req.headers['x-version-name'] || getServerDateTime());
        const tmpPath = APK_FILE_PATH + '.part';
        const chunks = [];
        req.on('data', function(c) { chunks.push(c); });
        req.on('end', function() {
            try {
                const buf = Buffer.concat(chunks);
                if (idx === 0 && fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
                fs.appendFileSync(tmpPath, buf);
                if (idx + 1 >= total) {
                    if (fs.existsSync(APK_FILE_PATH)) fs.unlinkSync(APK_FILE_PATH);
                    fs.renameSync(tmpPath, APK_FILE_PATH);
                    const stat = fs.statSync(APK_FILE_PATH);
                    writeJSON(APK_META_FILE, {
                        versionCode: verCode,
                        versionName: verName,
                        size: stat.size,
                        updatedAt: getServerDateTime()
                    }, true);
                    broadcastWS({ type: 'apk_updated', versionCode: verCode, versionName: verName });
                    return sendJsonCompressed(req, res, 200, { ok: true, done: true, size: stat.size });
                }
                return sendJsonCompressed(req, res, 200, { ok: true, done: false, index: idx });
            } catch (e) {
                res.writeHead(500);
                res.end(JSON.stringify({ ok: false, error: e.message }));
            }
        });
        return;
    }

    if (req.method === 'POST' && urlPath === '/api/app/upload-apk') {
        if (!isValidApkUploadRequest(req)) {
            res.writeHead(403);
            return res.end('Forbidden');
        }

        const verCode = Number(req.headers['x-version-code'] || Math.floor(Date.now() / 1000));
        const verName = decodeURIComponent(req.headers['x-version-name'] || getServerDateTime());
        const tmpPath = APK_FILE_PATH + '.tmp';
        const wsApk = fs.createWriteStream(tmpPath);
        req.pipe(wsApk);
        wsApk.on('finish', function() {
            try {
                if (fs.existsSync(APK_FILE_PATH)) fs.unlinkSync(APK_FILE_PATH);
                fs.renameSync(tmpPath, APK_FILE_PATH);
                writeJSON(APK_META_FILE, { versionCode: verCode, versionName: verName, updatedAt: getServerDateTime() }, true);
                broadcastWS({ type: 'apk_updated', versionCode: verCode, versionName: verName });
                sendJsonCompressed(req, res, 200, { ok: true, versionCode: verCode });
            } catch (e) {
                res.writeHead(500);
                res.end('Save error');
            }
        });
        return;
    }


    // ⬇️ ВСТАВЛЯТЬ ОБРАБОТЧИК ИМЕННО СЮДА (ПЕРЕД fs.readFile) ⬇️
    if (req.method === 'POST' && urlPath === '/api/reply-from-notif') {
        return readBodyJSON(req, function(err, data) {
            if (err || !data || !data.sender || !data.target || !data.text) {
                return sendJsonCompressed(req, res, 400, { ok: false });
            }
            const fromUser = String(data.sender).trim();
            const toRaw = String(data.target).trim();
            const replyText = String(data.text).trim();
            if (!replyText) return sendJsonCompressed(req, res, 200, { ok: false });

            const fromLow = fromUser.toLowerCase();
            if ((fromLow === 'муравей' || fromLow === 'админ' || fromLow === 'администратирование') && !isValidAdminRequest(req)) {
                return sendJsonCompressed(req, res, 403, { ok: false });
            }

            let roomId = '';
            if (toRaw.startsWith('👥')) {
                const gName = toRaw.replace(/^👥\s*/, '').trim().toLowerCase();
                const foundGId = Object.keys(groupsDB).find(function(gid) {
                    return groupsDB[gid] && String(groupsDB[gid].name || '').trim().toLowerCase() === gName;
                });
                if (foundGId) roomId = foundGId;
            }
            if (!roomId) {
                let u1 = fromUser.toLowerCase();
                let u2 = toRaw.toLowerCase();
                if (u1 === 'админ' || u1 === 'администратирование') u1 = 'муравей';
                if (u2 === 'админ' || u2 === 'администратирование') u2 = 'муравей';
                const sorted = [u1, u2].sort();
                const pair = sorted.join(',');
                roomId = pair + '_' + pair;
            }

            if (!Array.isArray(roomsDB[roomId])) roomsDB[roomId] = [];
            const timeStr = getServerDateTime();
            const newMsgObj = {
                id: crypto.randomBytes(8).toString('hex'),
                sender: fromUser,
                text: replyText,
                type: 'text',
                time: timeStr,
                timestamp: Date.now()
            };
            roomsDB[roomId].push(newMsgObj);
            if (roomsDB[roomId].length > 150) roomsDB[roomId].shift();
            writeJSON(CHAT_ROOMS_FILE, roomsDB);

            broadcastToChatRoom(roomId, { type: 'chat_new_msg', room: roomId, msg: newMsgObj });
            notifyJournalFromMessenger(roomId, fromUser, replyText, 'text', timeStr);
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }
    // ⬆️ КОНЕЦ ВСТАВКИ ⬆️

  if (req.method === 'POST' && urlPath === '/api/admin/clear-all-chats') {
      if (!isValidAdminRequest(req)) return sendJsonCompressed(req, res, 403, { ok: false, message: 'Нет прав администратора' });
      roomsDB = {};
      db.lastRead = {};
      writeJSON(CHAT_ROOMS_FILE, roomsDB, true);
      writeJSON(READS_FILE, db.lastRead, true);
      broadcastWS({ type: 'all_chats_cleared' });
      return sendJsonCompressed(req, res, 200, { ok: true }, 'no-store');
  }
  if (req.method === 'POST' && urlPath === '/api/call/offer') {
      return readBodyJSON(req, function(err, data) {
          if (!err && data && data.to && data.from && data.callId) {
              let targetKey = String(data.to).trim().toLowerCase();
              if (targetKey === 'админ') targetKey = 'муравей';
              let fromUser = String(data.from).trim();
              if (fromUser.toLowerCase() === 'админ') fromUser = 'муравей';
              const fromKey = fromUser.toLowerCase();

              const existing = pendingCalls[targetKey];
              if (!existing || !existing.offerMsg || existing.offerMsg.callId !== data.callId) {
                  const offerMsg = {
                      type: 'call_offer',
                      callId: String(data.callId),
                      from: fromUser,
                      to: targetKey,
                      isVideo: Boolean(data.isVideo),
                      isGroup: Boolean(data.isGroup),
                      sdp: data.sdp || { type: 'sfu' }
                  };
                  pendingCalls[targetKey] = {
                      offerMsg: offerMsg,
                      iceList: [],
                      fromKey: fromKey,
                      ts: Date.now()
                  };
                  const rawPacket = JSON.stringify(offerMsg);
                  wss.clients.forEach(function(client) {
                      if (client.readyState === WebSocket.OPEN && client.userIdentity === targetKey) {
                          try { client.send(rawPacket); } catch (e) {}
                      }
                  });
                  sendIncomingCallFcm(fromUser, targetKey, offerMsg.callId, Boolean(data.isVideo));
              }
          }
          return sendJsonCompressed(req, res, 200, { ok: true }, 'no-store');
      });
  }

  if (req.method === 'POST' && urlPath === '/api/call/end') {
      return readBodyJSON(req, function(err, data) {
          if (!err && data && data.to) {
              let targetKey = String(data.to).trim().toLowerCase();
              if (targetKey === 'админ') targetKey = 'муравей';
              let fromUser = String(data.from || '').trim();
              if (fromUser.toLowerCase() === 'админ') fromUser = 'муравей';
              const fromKey = fromUser.toLowerCase();
              const pendingEntry = pendingCalls[targetKey] || (fromKey ? pendingCalls[fromKey] : null);
              delete pendingCalls[targetKey];
              if (fromKey) delete pendingCalls[fromKey];
              if (pendingEntry && (data.reason === 'timeout' || data.reason === 'declined' || data.reason === 'hangup')) {
                  const origCaller = pendingEntry.fromKey || fromUser;
                  const origReceiver = (origCaller.toLowerCase() === targetKey) ? fromUser : targetKey;
                  recordMissedCallInChat(origCaller, origReceiver);
              }


              const rawPacket = JSON.stringify({
                  type: 'call_end',
                  from: fromUser || targetKey,
                  to: targetKey,
                  reason: data.reason || 'declined'
              });
              wss.clients.forEach(function(client) {
                  if (client.readyState === WebSocket.OPEN && client.userIdentity === targetKey) {
                      try { client.send(rawPacket); } catch (e) {}
                  }
              });
                sendCancelCallFcm(fromUser, targetKey);
            }
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }

    if (req.method === 'GET' && urlPath === '/api/call/pending') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        let uKey = String(myUrl.searchParams.get('user') || '').trim().toLowerCase();
        if (uKey === 'админ') uKey = 'муравей';
        const pc = uKey ? pendingCalls[uKey] : null;
        if (pc && (Date.now() - pc.ts < 45000)) {
            return sendJsonCompressed(req, res, 200, {
                ok: true,
                offerMsg: pc.offerMsg,
                iceList: pc.iceList || []
            }, 'no-store');
        }
        return sendJsonCompressed(req, res, 200, { ok: false }, 'no-store');
    }

    if (req.method === 'GET' && urlPath === '/api/call/status') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        let targetKey = String(myUrl.searchParams.get('target') || '').trim().toLowerCase();
        if (targetKey === 'админ') targetKey = 'муравей';
        const callId = String(myUrl.searchParams.get('callId') || '');
        const pc = targetKey ? pendingCalls[targetKey] : null;
        const stillRinging = Boolean(pc && (Date.now() - pc.ts < 45000) && (!callId || pc.offerMsg.callId === callId));
        return sendJsonCompressed(req, res, 200, { ok: true, ringing: stillRinging }, 'no-store');
    }


        if (req.method === 'GET' && urlPath === '/api/channels/list') {
        // Возвращаем ролики в рандомном порядке для живой трансляции
        const mixedList = channelsVideosDB.slice().sort(function() { return Math.random() - 0.5; });
        return sendJsonCompressed(req, res, 200, { ok: true, videos: mixedList }, 'no-store');
    }
    if (req.method === 'POST' && urlPath === '/api/channels/pull-now') {
        pullRandomReelsFromPlatforms().catch(function() {});
        const mixedList = channelsVideosDB.slice().sort(function() { return Math.random() - 0.5; });
        return sendJsonCompressed(req, res, 200, { ok: true, videos: mixedList }, 'no-store');
    }



    if (req.method === 'POST' && urlPath === '/api/channels/upload') {
        const uObj = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const sender = decodeURIComponent(uObj.searchParams.get('sender') || req.headers['x-sender'] || 'Боец');
        const title = decodeURIComponent(uObj.searchParams.get('title') || req.headers['x-title'] || 'Юмор МСБ-55115');
        const origName = decodeURIComponent(uObj.searchParams.get('filename') || req.headers['x-filename'] || 'video.mp4');
        const ext = (path.extname(origName) || '.mp4').toLowerCase();
        const allowed = ['.mp4', '.webm', '.mov', '.m4v'];
        const safeExt = allowed.includes(ext) ? ext : '.mp4';
        const fileName = 'reel_' + crypto.randomBytes(6).toString('hex') + safeExt;
        const fullPath = path.join(UPLOADS_DIR, fileName);

        const wsVid = fs.createWriteStream(fullPath);
        let uploadedBytes = 0;
        req.on('data', function(chunk) {
            uploadedBytes += chunk.length;
            if (uploadedBytes > 65 * 1024 * 1024) {
                req.destroy();
                wsVid.destroy();
                fs.unlink(fullPath, function() {});
            }
        });
        req.pipe(wsVid);

        wsVid.on('finish', function() {
            const newItem = {
                id: 'reel_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex'),
                author: sender,
                isAuto: false,
                title: title.slice(0, 120),
                videoUrl: '/uploads/' + fileName,
                time: getServerDateTime(),
                likes: []
            };
            channelsVideosDB.unshift(newItem);
            writeJSON(CHANNELS_FILE, channelsVideosDB, true);
            broadcastWS({ type: 'channels_updated' });
            return sendJsonCompressed(req, res, 200, { ok: true, item: newItem });
        });
        wsVid.on('error', function() {
            res.writeHead(500);
            res.end(JSON.stringify({ ok: false }));
        });
        return;
    }

    if (req.method === 'POST' && urlPath === '/api/channels/like') {
        return readBodyJSON(req, function(err, data) {
            if (!err && data && data.id && data.user) {
                const item = channelsVideosDB.find(function(v) { return v.id === data.id; });
                if (item) {
                    if (!Array.isArray(item.likes)) item.likes = [];
                    const uKey = String(data.user).trim().toLowerCase();
                    const idx = item.likes.indexOf(uKey);
                    if (idx === -1) item.likes.push(uKey);
                    else item.likes.splice(idx, 1);
                    writeJSON(CHANNELS_FILE, channelsVideosDB);
                }
            }
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }

    if (req.method === 'POST' && urlPath === '/api/channels/delete') {
        return readBodyJSON(req, function(err, data) {
            if (!err && data && data.id) {
                const idx = channelsVideosDB.findIndex(function(v) { return v.id === data.id; });
                if (idx !== -1) {
                    const removed = channelsVideosDB.splice(idx, 1);
                    if (removed && removed[0] && removed[0].videoUrl) {
                        const oldF = path.join(UPLOADS_DIR, path.basename(removed[0].videoUrl));
                        try { if (fs.existsSync(oldF)) fs.unlinkSync(oldF); } catch (e) {}
                    }
                    writeJSON(CHANNELS_FILE, channelsVideosDB, true);
                    broadcastWS({ type: 'channels_updated' });
                }
            }
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }

    if (req.method === 'GET' && urlPath === '/api/livekit/token') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const roomId = String(myUrl.searchParams.get('roomId') || '').trim();
        const userClean = String(myUrl.searchParams.get('user') || '').trim();
        const uKey = userClean.toLowerCase();
        const isCallRoom = roomId.startsWith('call_');
        const r = msbStreamRooms[roomId];
        const knownUser = Boolean(uKey && usersDB[uKey] && usersDB[uKey].approved !== false);

        if (!knownUser || (!isCallRoom && (!r || !canUserAccessStreamRoom(r, uKey)))) {
            return sendJsonCompressed(req, res, 403, { ok: false, message: 'Доступ запрещён' }, 'no-store');
        }

        const uRec = usersDB[uKey];
        const canPublish = isCallRoom ||
                           (uKey === 'муравей' || uKey === 'админ') ||
                           Boolean(uRec && String(uRec.unit || '').trim().toUpperCase() === 'БПЛА');

        const b64Url = function(obj) {
            return Buffer.from(JSON.stringify(obj)).toString('base64')
                .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        };
        const header = b64Url({ alg: 'HS256', typ: 'JWT' });
        const payload = b64Url({
            exp: Math.floor(Date.now() / 1000) + 86400,
            iss: 'msb55115_key',
            sub: uKey,
            name: userClean,
            video: {
                room: roomId,
                roomJoin: true,
                canPublish: true,
                canPublishSources: canPublish
                    ? ['camera', 'microphone', 'screen_share', 'screen_share_audio']
                    : ['microphone'],
                canSubscribe: true,
                canPublishData: true
            }
        });
        const sig = crypto
            .createHmac('sha256', 'msb55115_super_secret_sfu_token_2026')
            .update(header + '.' + payload)
            .digest('base64')
            .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

        return sendJsonCompressed(req, res, 200, {
            ok: true,
            url: 'wss://130-49-211-32.sslip.io',
            token: header + '.' + payload + '.' + sig,
            canPublish: canPublish
        }, 'no-store');
    }

    if (req.method === 'GET' && urlPath === '/api/stream-rooms/list') {
        const myUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const reqUser = String(myUrl.searchParams.get('user') || '').trim().toLowerCase();
        const visibleRooms = Object.values(msbStreamRooms).filter(function(r) {
            if (!r || !reqUser) return false;
            if (r.visibility === 'all') return true;
            if (String(r.creator || '').trim().toLowerCase() === reqUser) return true;
            return Array.isArray(r.allowed) && r.allowed.some(function(u) {
                return String(u || '').trim().toLowerCase() === reqUser;
            });
        }).map(function(r) {

            return {
                id: r.id,
                name: r.name,
                creator: r.creator,
                visibility: r.visibility,
                AllowedCount: Array.isArray(r.allowed) ? r.allowed.length : 0,
                broadcaster: r.broadcaster || '',
                onlineCount: r.viewers ? Object.keys(r.viewers).length : 0,
                createdAt: r.createdAt
            };
        });
        return sendJsonCompressed(req, res, 200, { ok: true, rooms: visibleRooms }, 'no-store');
    }

    if (req.method === 'POST' && urlPath === '/api/stream-rooms/create') {
        return readBodyJSON(req, function(err, data) {
            if (err || !data || !data.creator || !data.name) {
                return sendJsonCompressed(req, res, 400, { ok: false, message: 'Укажите название стрима' });
            }
            const creatorClean = String(data.creator).trim();
            const creatorKey = creatorClean.toLowerCase();
            const uObj = usersDB[creatorKey];
            const isAdminUser = (creatorKey === 'муравей' || creatorKey === 'админ');
            const isBplaUser = Boolean(uObj && String(uObj.unit || '').trim().toUpperCase() === 'БПЛА');

            if (!isAdminUser && !isBplaUser) {
                return sendJsonCompressed(req, res, 403, {
                    ok: false,
                    message: 'Создавать трансляцию может только подразделение БПЛА или АДМИН!'
                });
            }
            if (isBplaUser && !isAdminUser) {
                const enteredPin = String(data.streamPin || '').trim();
                const expectedPin = String(uObj.streamPin || '').trim().slice(0, 4);
                if (!expectedPin || enteredPin !== expectedPin) {
                    return sendJsonCompressed(req, res, 403, {
                        ok: false,
                        message: 'Неверный 4-значный ПИН-код подразделения БПЛА!'
                    });
                }
            }
            const vis = (data.visibility === 'private') ? 'private' : 'all';
            const allowedSet = new Set([creatorKey]);
            if (vis === 'private' && Array.isArray(data.members)) {
                data.members.forEach(function(m) {
                    const mk = String(m || '').trim().toLowerCase();
                    if (mk) allowedSet.add(mk);
                });
            }
            const notifySet = new Set();
            if (Array.isArray(data.notifyTargets)) {
                data.notifyTargets.forEach(function(nt) {
                    const nk = String(nt || '').trim().toLowerCase();
                    if (nk && nk !== creatorKey && usersDB[nk] && usersDB[nk].approved !== false) {
                        notifySet.add(usersDB[nk].username);
                    }
                });
            }

            // Защита от дублей при двойном нажатии: если этот же автор создал комнату менее 5 секунд назад — возвращаем её же
            const cleanRoomName = String(data.name).trim().slice(0, 80);
            const nowCreateTs = Date.now();
            const existingDup = Object.values(msbStreamRooms).find(function(existingRoom) {
                return existingRoom &&
                    String(existingRoom.creator || '').trim().toLowerCase() === creatorKey &&
                    existingRoom.createdTs &&
                    (nowCreateTs - existingRoom.createdTs < 5000);
            });
            if (existingDup) {
                return sendJsonCompressed(req, res, 200, { ok: true, room: existingDup });
            }

            const roomId = 'sroom_' + crypto.randomBytes(5).toString('hex');
            msbStreamRooms[roomId] = {
                id: roomId,
                name: cleanRoomName,
                createdTs: nowCreateTs,
                creator: creatorClean,
                visibility: vis,
                allowed: Array.from(allowedSet),
                notifyTargets: Array.from(notifySet),
                notifiedStart: false,
                notifiedEnd: false,
                broadcaster: '',
                viewers: {},
                messages: [],
                createdAt: getServerDateTime()
            };
            broadcastWS({ type: 'sroom_list_updated' });
            return sendJsonCompressed(req, res, 200, { ok: true, room: msbStreamRooms[roomId] });
        });
    }

    if (req.method === 'POST' && urlPath === '/api/stream-rooms/delete') {
        return readBodyJSON(req, function(err, data) {
            const r = data && data.roomId ? msbStreamRooms[data.roomId] : null;
            const reqKey = String((data && data.user) || '').trim().toLowerCase();
            if (r && (r.creator.toLowerCase() === reqKey || reqKey === 'муравей' || reqKey === 'админ')) {
                notifyStreamLifecycle(r, 'stop', r.broadcaster || r.creator);
                delete msbStreamRooms[data.roomId];
                broadcastWS({ type: 'sroom_closed', roomId: data.roomId });
                broadcastWS({ type: 'sroom_list_updated' });
            }
            return sendJsonCompressed(req, res, 200, { ok: true });
        });
    }

    if (req.method === 'POST' && urlPath === '/api/stream-rooms/save-rec-chunk') {
        const uObj = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
        const recId = String(uObj.searchParams.get('recId') || '').replace(/[^a-zA-Z0-9_-]/g, '');
        const extRaw = String(uObj.searchParams.get('ext') || 'webm').toLowerCase();
        const safeExt = ['mp4', 'webm', 'mkv'].includes(extRaw) ? extRaw : 'webm';
        const isFirst = uObj.searchParams.get('first') === '1';

        if (!recId) {
            res.writeHead(400);
            return res.end(JSON.stringify({ ok: false }));
        }

        const fileName = 'srec_' + recId + '.' + safeExt;
        const fullPath = path.join(UPLOADS_DIR, fileName);

        if (isFirst) {
            try { if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath); } catch (e) {}
            // Автоудаление с сервера через 3 часа после старта 2-часовой записи
            setTimeout(function() {
                fs.unlink(fullPath, function() {});
            }, 3 * 60 * 60 * 1000);
        }

        const chunks = [];
        req.on('data', function(c) { chunks.push(c); });
        req.on('end', function() {
            const buf = Buffer.concat(chunks);
            fs.appendFile(fullPath, buf, function(err) {
                if (err) {
                    res.writeHead(500);
                    return res.end(JSON.stringify({ ok: false }));
                }
                let totalSize = 0;
                try { totalSize = fs.statSync(fullPath).size; } catch (e) {}
                return sendJsonCompressed(req, res, 200, {
                    ok: true,
                    url: '/uploads/' + fileName,
                    totalBytes: totalSize
                });
            });
        });
        return;
    }

    fs.readFile(path.join(__dirname, 'index.html'), function(err, data) {

        if (err) {

            res.writeHead(500);
            res.end('Error loading index.html');
        } else {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
            res.end(data);
        }
    });
});


function buildChatPreviewItem(name, roomId, myLowerName, myLastReadTime, isGroup, omitAvatars) {
    const cleanRoomId = String(roomId || '').trim().toLowerCase();
    const roomMessages = Array.isArray(roomsDB[cleanRoomId]) ? roomsDB[cleanRoomId] : (Array.isArray(roomsDB[roomId]) ? roomsDB[roomId] : new Array());
    let lastMsgText = "Нет сообщений";
    let lastMsgTime = "";
    let unreadCount = 0;
    if (roomMessages.length > 0) {
        const lastMsg = roomMessages.at(-1);
        const prefix = isGroup ? (lastMsg.sender + ': ') : '';
        if (lastMsg.type === 'audio') lastMsgText = "🎙️ " + prefix + "Голосовое";
        else if (lastMsg.type === 'video') lastMsgText = "🎥 " + prefix + "Кружок";
        else if (lastMsg.type === 'file') lastMsgText = "📎 " + prefix + "Файл";
        else if (lastMsg.type === 'gif') lastMsgText = "🎬 " + prefix + "GIF";
        else if (lastMsg.type === 'missed_call') lastMsgText = "📵 Пропущенный вызов";
        else if (lastMsg.type === 'contact') lastMsgText = "👤 " + prefix + "Контакт";
        else lastMsgText = prefix + (lastMsg.text || "");

        lastMsgTime = lastMsg.time || "";
        var lastIncomingTs = 0;
        roomMessages.forEach(function(msg) {
            if (String(msg.sender || '').trim().toLowerCase() !== myLowerName) {
                if ((msg.timestamp || 0) > lastIncomingTs) {
                    lastIncomingTs = Number(msg.timestamp || 0);
                }
                if ((msg.timestamp || 0) > myLastReadTime) {
                    unreadCount++;
                }
            }
        });
    }
    const cleanKey = String(name || '').trim().toLowerCase();
    const uInfo = !isGroup ? (usersDB[cleanKey] || {}) : {};
    const isOnline = isGroup ? true : isUserOnlineNow(cleanKey);
    const avStr = uInfo.avatar || '';
    const rawSeenMs = !isGroup ? Number(lastSeenDB[cleanKey] || 0) : 0;
    return {
        id: isGroup ? roomId : undefined,
        name: name,
        unit: uInfo.unit || '',
        avatar: omitAvatars ? undefined : avStr,
        avatarHash: avStr ? String(avStr.length) : '',
        lastMessage: lastMsgText,
        time: lastMsgTime,
        lastIncomingTs: typeof lastIncomingTs !== 'undefined' ? lastIncomingTs : 0,
        unread: unreadCount,
        isGroup: isGroup,
        online: isOnline,
        lastSeenTs: rawSeenMs,
        lastSeen: !isGroup ? getUserLastSeenStr(cleanKey) : ''
    };
}

function handleMultipartSend(req, res) {
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('application/json')) {
        return readBodyJSON(req, function(err, fields) {
            if (err || !fields) {
                res.writeHead(400);
                return res.end('Bad JSON');
            }
            saveMultipartChatMsg(fields, null, '', '', req, res);
        });
    }
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/);
    const boundaryStr = boundaryMatch ? (boundaryMatch.at(1) || boundaryMatch.at(2)) : null;
    if (!boundaryStr) {
        res.writeHead(400);
        return res.end('No boundary');
    }
    const boundary = Buffer.from('--' + boundaryStr);
    const chunks = new Array();
    req.on('data', function(chunk) { chunks.push(chunk); });
    req.on('end', function() {
        const buffer = Buffer.concat(chunks);
        let fields = {};
        let fileBuffer = null;
        let fileExt = 'bin';
        let originalFileName = '';
        let start = 0;
        let end = buffer.indexOf(boundary, start);
        const doubleCRLF = Buffer.from('\r\n\r\n');
        while (end !== -1) {
            const part = buffer.subarray(start, end);
            const headerEndIndex = part.indexOf(doubleCRLF);
            if (headerEndIndex !== -1) {
                const headerStr = part.subarray(0, headerEndIndex).toString('utf-8');
                const bodyStart = headerEndIndex + 4;
                const bodyEnd = part.length - 2;
                if (bodyEnd > bodyStart && headerStr.includes('name="')) {
                    const nameMatch = headerStr.match(/name="([^"]+)"/);
                    if (nameMatch) {
                        const fieldName = nameMatch.at(1);
                        if (headerStr.includes('filename="')) {
                            const fnMatch = headerStr.match(/filename="([^"]+)"/);
                            if (fnMatch) {
                                originalFileName = fnMatch.at(1);
                                if (originalFileName.includes('.')) fileExt = originalFileName.split('.').pop();
                                fileBuffer = part.subarray(bodyStart, bodyEnd);
                            }
                        } else {
                            fields[fieldName] = part.subarray(bodyStart, bodyEnd).toString('utf-8');
                        }
                    }
                }
            }
            start = end + boundary.length;
            end = buffer.indexOf(boundary, start);
        }
        saveMultipartChatMsg(fields, fileBuffer, fileExt, originalFileName, req, res);
    });
}
async function saveMultipartChatMsg(fields, fileBuffer, fileExt, originalFileName, req, res) {
    const sender = String(fields.sender || '').trim();
    const room = String(fields.room || '').trim().toLowerCase();
    const type = fields.type || 'text';

    const clientMsgId = fields.clientMsgId ? String(fields.clientMsgId).trim() : null;
    if (!sender || !room) {
        if (res) {
            res.writeHead(400);
            return res.end('Incomplete');
        }
        return;
    }

    if (req && !isUserAllowedForRoom(req, sender, room)) {
        if (res) {
            res.writeHead(403);
            return res.end('Forbidden');
        }
        return;
    }

    markUserOnline(sender);
    if (typingDB[room]) delete typingDB[room][sender];
    if (!Array.isArray(roomsDB[room])) roomsDB[room] = new Array();

    if (clientMsgId) {
        const dup = roomsDB[room].find(function(m) { return m.clientMsgId === clientMsgId; });
        if (dup) {
            if (res) return sendJsonCompressed(req, res, 200, { ok: true, msg: dup });
            return;
        }
    }

    let finalContent = fields.text || '';
    if ((type === 'audio' || type === 'video' || type === 'file') && fileBuffer && fileBuffer.length > 0) {
        const ALLOWED_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'webm', 'ogg', 'mp3', 'wav', 'm4a', 'pdf', 'txt', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'rar', '7z']);
        const cleanExt = String(fileExt || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const safeExt = ALLOWED_EXTS.has(cleanExt) ? cleanExt : 'bin';
        const durMatch = String(originalFileName || '').match(/(?:voice|video)_(\d+)s/i);
        const durTag = ((type === 'audio' || type === 'video') && durMatch) ? ('_' + (type === 'audio' ? 'voice' : 'video') + '_' + durMatch[1] + 's') : '';
        const fileName = type + durTag + '_' + crypto.randomBytes(6).toString('hex') + '.' + safeExt;
        try {
            await fs.promises.writeFile(path.join(UPLOADS_DIR, fileName), fileBuffer);
        } catch (err) {
            if (res) return sendJsonCompressed(req, res, 500, { ok: false });
            return;
        }
        finalContent = (type === 'file')
            ? JSON.stringify({ path: '/uploads/' + fileName, name: originalFileName })
            : ('/uploads/' + fileName);
    }

    const timeStr = getServerDateTime();
    const newMsgObj = {
        id: crypto.randomBytes(8).toString('hex'),
        clientMsgId: clientMsgId,
        sender: sender,
        text: finalContent,
        transcript: fields.transcript ? String(fields.transcript).trim() : '',
        type: type,
        time: timeStr,
        timestamp: Date.now(),
        forwardedFrom: fields.forwardedFrom || null,
        quoteId: fields.quoteId || null,
        quoteText: fields.quoteText || null,
        quoteSender: fields.quoteSender || null
    };

    roomsDB[room].push(newMsgObj);
    if (roomsDB[room].length > 150) roomsDB[room].shift();
    writeJSON(CHAT_ROOMS_FILE, roomsDB, false);

// Авто-расшифровка отключена — Whisper запускается только по нажатию кнопки «Текст»

    broadcastToChatRoom(room, { type: 'chat_new_msg', room: room, msg: newMsgObj });
    notifyJournalFromMessenger(room, sender, finalContent, type, timeStr);

    if (res) {
        return sendJsonCompressed(req, res, 200, { ok: true, msg: newMsgObj });
    }
}

function notifyJournalFromMessenger(room, sender, rawContent, type, timeStr) {
    let cleanText = rawContent || '';
    const isGroupRoom = Boolean(groupsDB[room]);
    const groupTitle = isGroupRoom ? groupsDB[room].name : '';
    const prefix = isGroupRoom ? ('👥 [' + groupTitle + '] ') : '';

    if (type === 'audio') cleanText = prefix + '🎙️ Голосовое сообщение';
    else if (type === 'video') cleanText = prefix + '🎥 Видео-кружок';
    else if (type === 'file') cleanText = prefix + '📎 Файл';
    else if (type === 'gif') cleanText = prefix + '🎬 GIF-анимация';
    else if (type === 'contact') cleanText = prefix + '👤 Поделился контактом';
    else cleanText = prefix + cleanText;



    let targets = new Array();
    if (isGroupRoom) {
        targets = groupsDB[room].members.filter(function(m) {
            return String(m).trim().toLowerCase() !== String(sender).trim().toLowerCase();
        });
    } else {
        const parts = room.split('_').at(0).split(',');
        targets = parts.filter(function(n) {
            return String(n).trim().toLowerCase() !== String(sender).trim().toLowerCase();
        });
    }
    targets.forEach(function(t) {
        const cleanKey = String(t).trim().toLowerCase();
        const uObj = usersDB[cleanKey];
        const realTarget = uObj ? uObj.username : String(t).trim();
        const alertSender = isGroupRoom ? ('👥 ' + groupTitle) : sender;
        sendChatBackgroundPushOnly(alertSender, realTarget, cleanText);
    });
}
function sendChatBackgroundPushOnly(sender, target, text) {
    const tLow = String(target || '').trim().toLowerCase();
    const sLow = String(sender || '').trim().toLowerCase();
    if (!tLow || tLow === sLow) return;

    const notifId = Date.now() + Math.floor(Math.random() * 1000);
    const notifTag = 'msb-chat-' + notifId;

    const rawSenderStr = String(sender || 'МСБ-55115').trim();
    const parsedCallsign = rawSenderStr.replace(/^👥\s*/, '').trim();
    const senderObj = usersDB[parsedCallsign.toLowerCase()];
    const senderHeader = (senderObj && senderObj.unit && senderObj.unit.toLowerCase() !== parsedCallsign.toLowerCase())
        ? (senderObj.unit + ' • ' + parsedCallsign)
        : rawSenderStr;

    const cleanSenderKeyForWeb = parsedCallsign.toLowerCase();
    const cleanBody = String(text || 'Новое сообщение');

    // 1. Отправка WebPush (для браузера и PWA)
    const webPayload = JSON.stringify({
        title: senderHeader,
        body: cleanBody,
        icon: '/api/avatar-img/' + encodeURIComponent(cleanSenderKeyForWeb) + '.jpg?v=' + notifId,
        tag: notifTag,
        url: '/'
    });

    for (let i = pushSubscriptions.length - 1; i >= 0; i--) {
        const item = pushSubscriptions[i];
        if (!item || !item.sub) continue;
        const uLow = String(item.user || '').trim().toLowerCase();
        const cLow = String(item.callsign || '').trim().toLowerCase();
        if (cLow && cLow === sLow) continue;
        if (cLow === tLow || (!cLow && uLow === tLow)) {
            webpush.sendNotification(item.sub, webPayload, { TTL: 86400, urgency: 'high' }).catch(function(err) {
                if (err && (err.statusCode === 410 || err.statusCode === 404)) {
                    const idx = pushSubscriptions.indexOf(item);
                    if (idx !== -1) {
                        pushSubscriptions.splice(idx, 1);
                        writeJSON(SUBS_FILE, pushSubscriptions);
                    }
                }
            });
        }
    }

    // 2. Отправка Firebase FCM (для Android APK)
    if (fcmAdmin && fcmTokens.length > 0) {
        fcmTokens.forEach(function(item) {
            if (!item || !item.token) return;
            const uLow = String(item.user || '').trim().toLowerCase();
            const cLow = String(item.callsign || '').trim().toLowerCase();
            if (cLow && cLow === sLow) return;

            if (cLow === tLow || (!cLow && uLow === tLow)) {
                const baseImgHost = item.origin || '';
                const avatarUrl = baseImgHost ? (baseImgHost + '/api/avatar-img/' + encodeURIComponent(cleanSenderKeyForWeb) + '.jpg?v=' + notifId) : '';
                const targetSound = item.soundId || (usersDB[cLow] && usersDB[cLow].soundId) || 'nice1';

                fcmAdmin.messaging().send({
                    token: item.token,
                    data: {
                        tag: notifTag,
                        title: senderHeader,
                        body: cleanBody,
                        target: String(target),
                        sender: parsedCallsign,
                        soundId: targetSound,
                        image: avatarUrl,
                        accentColor: '#22c55e',
                        bgColor: '#00000000'
                    },
                    android: {
                        priority: 'high',
                        ttl: 86400000
                    }
                }).catch(function(err) {
                    console.error('❌ FCM Chat Error:', err.code, err.message);
                    if (err && (err.code === 'messaging/registration-token-not-registered' || err.code === 'messaging/invalid-registration-token')) {
                        fcmTokens = fcmTokens.filter(function(t) { return t && t.token !== item.token; });
                        writeJSON(FCM_FILE, fcmTokens);
                    }
                });
            }
        });
    }
}


function sendIncomingCallFcm(fromUser, targetKey, callId, isVideo) {
    if (!fcmAdmin || fcmTokens.length === 0) return;
    const tLow = String(targetKey || '').trim().toLowerCase();
    const sLow = String(fromUser || '').trim().toLowerCase();
    const notifId = Date.now() + Math.floor(Math.random() * 1000);
    const notifTag = 'msb-call-' + (callId || notifId);

    const senderObj = usersDB[sLow];
    const callIconPrefix = isVideo ? '🎥 ВИДЕОВЫЗОВ • ' : '📞 ВЫЗОВ • ';
    const senderHeader = (senderObj && senderObj.unit && senderObj.unit.toLowerCase() !== sLow)
        ? (callIconPrefix + senderObj.unit + ' • ' + fromUser)
        : (callIconPrefix + fromUser);

    const sentTokens = new Set();
    fcmTokens.forEach(function(item) {
        if (!item || !item.token || sentTokens.has(item.token)) return;
        const uLow = String(item.user || '').trim().toLowerCase();
        const cLow = String(item.callsign || '').trim().toLowerCase();
        const isMatch = cLow ? (cLow === tLow) : (uLow === tLow || (tLow === 'муравей' && uLow === 'админ'));
        if (isMatch) {
            sentTokens.add(item.token);
            const avatarUrl = item.origin
                ? (item.origin + '/api/avatar-img/' + encodeURIComponent(sLow) + '.jpg?v=' + notifId)
                : '';

            fcmAdmin.messaging().send({
                token: item.token,
                data: {
                    type: 'incoming_call',
                    isVideo: isVideo ? '1' : '0',
                    tag: notifTag,
                    caller: String(fromUser),
                    sender: String(fromUser),
                    target: String(targetKey),
                    callId: String(callId || ''),
                    title: senderHeader,
                    body: isVideo ? '🎥 Входящий видеозвонок! Нажмите, чтобы ответить' : '📞 Входящий аудиозвонок! Нажмите, чтобы ответить',
                    image: avatarUrl,
                    accentColor: '#22c55e',
                    bgColor: '#00000000'
                },
                android: { priority: 'high', ttl: 45000 }
            }).catch(function(err) {
                console.error('❌ FCM Call Error:', err.code, err.message);
            });
        }
    });
}



function sendCancelCallFcm(fromUser, targetKey) {
    if (!fcmAdmin || fcmTokens.length === 0) return;
    const tLow = String(targetKey || '').trim().toLowerCase();
    fcmTokens.forEach(function(item) {
        if (!item || !item.token) return;
        const uLow = String(item.user || '').trim().toLowerCase();
        const cLow = String(item.callsign || '').trim().toLowerCase();
        if (cLow === tLow || uLow === tLow) {
            fcmAdmin.messaging().send({
                token: item.token,
                data: { type: 'call_cancel', caller: String(fromUser) },
                android: { priority: 'high' }
            }).catch(function() {});
        }
    });
}


const wss = new WebSocket.Server({
    server: server,
    maxPayload: 20 * 1024 * 1024,
    perMessageDeflate: false
});

function broadcastWS(obj) {
    const publicTypes = new Set(['pong', 'apk_updated', 'app_link_updated', 'admin_session_reset']);
    const allowAnon = obj && publicTypes.has(obj.type);
    const isPresence = obj && obj.type === 'presence_update' && obj.user;
    const targetPresenceUser = isPresence ? String(obj.user).trim().toLowerCase() : '';
    const str = JSON.stringify(obj);

    wss.clients.forEach(function(client) {
        if (client.readyState !== WebSocket.OPEN) return;
        if (!allowAnon && !client.userIdentity) return;

        // Статус онлайн/офлайн отправляем ТОЛЬКО тем, кто реально состоит в друзьях с этим бойцом
        if (isPresence && client.userIdentity !== targetPresenceUser) {
            let clientFriends = friendsDB[client.userIdentity];
            if (!Array.isArray(clientFriends)) {
                const matchedKey = Object.keys(friendsDB).find(function(k) {
                    return String(k || '').trim().toLowerCase() === client.userIdentity;
                });
                clientFriends = matchedKey ? friendsDB[matchedKey] : [];
            }
            const isFriend = Array.isArray(clientFriends) && clientFriends.some(function(fn) {
                return String(fn || '').trim().toLowerCase() === targetPresenceUser;
            });
            if (!isFriend) return;
        }

        try { client.send(str); } catch (e) {}
    });
}




function broadcastToChatRoom(roomKey, obj) {

    const rLow = String(roomKey || '').trim().toLowerCase();
    if (!rLow) return;
    const allowedSet = new Set();
    if (groupsDB[rLow] && Array.isArray(groupsDB[rLow].members)) {
        groupsDB[rLow].members.forEach(function(m) {
            const mk = String(m || '').trim().toLowerCase();
            if (mk) allowedSet.add(mk);
        });
    } else {
        rLow.split('_')[0].split(',').forEach(function(p) {
            const pk = String(p || '').trim().toLowerCase();
            if (pk) allowedSet.add(pk);
        });
    }
    const str = JSON.stringify(obj);
    wss.clients.forEach(function(client) {
        if (client.readyState === WebSocket.OPEN && client.userIdentity && allowedSet.has(client.userIdentity)) {
            try { client.send(str); } catch (e) {}
        }
    });
}


function getIsoDateNow() {
    const d = new Date(Date.now() + 3 * 3600 * 1000);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    return yyyy + '-' + mm + '-' + dd;
}

let currentActiveDay = getIsoDateNow();
if (tableHistory.length > 0 && !archiveHistory[currentActiveDay]) {
    archiveHistory[currentActiveDay] = tableHistory.slice();
    writeJSON(ARCHIVE_FILE, archiveHistory);
}

setInterval(function() {
    const todayIso = getIsoDateNow();
    if (todayIso !== currentActiveDay) {
        if (tableHistory.length > 0) {
            archiveHistory[currentActiveDay] = tableHistory.slice();
            writeJSON(ARCHIVE_FILE, archiveHistory);
        }
        currentActiveDay = todayIso;
        tableHistory = new Array();
        writeJSON(DB_FILE, tableHistory);
        broadcastWS({ type: 'daily_archived', date: currentActiveDay });
    }
}, 30000);

notificationsHistory.forEach(function(n) {
    if (!n.read) {
        if (!Array.isArray(activeAlerts[n.target])) activeAlerts[n.target] = new Array();
        activeAlerts[n.target].push({ id: n.id, text: n.text, sender: n.sender, readList: new Array() });
    }
});

function saveAndBroadcastMap(msg) {
    const timeStr = msg.time || getServerDateTime();
    const mapItem = {
        id: Date.now(),
        sender: msg.sender || 'АДМИН',
        target: msg.target || 'ВСЕМ',
        time: timeStr,
        image: msg.image
    };
    mapsHistory.push(mapItem);
    if (mapsHistory.length > 18) mapsHistory = mapsHistory.slice(-18);
    writeJSON(MAPS_FILE, mapsHistory);
    broadcastWS({ type: 'new_map', target: mapItem.target });
    broadcastAlert(
        msg.sender || 'АДМИН',
        msg.color || '#8b5cf6',
        timeStr,
        msg.target || 'ВСЕМ',
        '🗺️ ЗАГРУЖЕНА НОВАЯ ВВОДНАЯ / КАРТА! Откройте раздел "ВВОДНЫЕ / КАРТА"'
    );
}

function broadcastAlert(sender, color, timeStr, target, text) {
    const notifId = Date.now() + Math.floor(Math.random() * 1000);
    const newNotif = {
        id: notifId,
        time: timeStr,
        sender: sender,
        color: color,
        target: target,
        text: text,
        read: false,
        readBy: ''
    };
    notificationsHistory.push(newNotif);
    if (notificationsHistory.length > 200) notificationsHistory = notificationsHistory.slice(-200);
    writeJSON(NOTIFS_FILE, notificationsHistory);

    if (!Array.isArray(activeAlerts[target])) activeAlerts[target] = new Array();
    activeAlerts[target].push({ id: notifId, text: text, sender: sender, readList: new Array() });
    broadcastWS({ type: 'admin_alert', sender: sender, target: target, text: text, notif: newNotif });

    const themePalettes = {
        military: { accentColor: '#22c55e' },
        rocket:   { accentColor: '#f97316' },
        cosmic:   { accentColor: '#a855f7' },
        neon:     { accentColor: '#ec4899' },
        ocean:    { accentColor: '#06b6d4' },
        sunset:   { accentColor: '#f59e0b' }
    };
    let rawSenderStr = String(sender || 'АДМИН').trim();
    let parsedCallsign = rawSenderStr.replace(/^👥\s*/, '').trim();
    let parsedUnit = '';
    const parenMatch = rawSenderStr.match(/^(.+?)\s*\((.+?)\)$/);
    if (parenMatch) {
        parsedUnit = parenMatch.at(1).trim();
        parsedCallsign = parenMatch.at(2).trim();
    }

    const senderObj = usersDB[parsedCallsign.toLowerCase()];
    if (!parsedUnit && senderObj && senderObj.unit) {
        parsedUnit = senderObj.unit;
    }
    const senderHeader = (parsedUnit && parsedUnit.toLowerCase() !== parsedCallsign.toLowerCase())
        ? (parsedUnit + ' • ' + parsedCallsign)
        : parsedCallsign;
    const senderThemeId = (senderObj && senderObj.theme) ? senderObj.theme : 'military';
    const senderAccent = (themePalettes[senderThemeId] || themePalettes.military).accentColor;

    const cleanSenderKeyForWeb = parsedCallsign.toLowerCase();
    const webAvatarUrl = '/api/avatar-img/' + encodeURIComponent(cleanSenderKeyForWeb) + '.jpg?v=' + Date.now();

    const payload = JSON.stringify({
        title: senderHeader,
        body: String(text || ''),
        icon: webAvatarUrl,
        tag: 'msb-alert-' + notifId,
        url: '/'
    });


    const pushOptions = {
        TTL: 86400,
        urgency: 'high'
    };

    const tLow = String(target).trim().toLowerCase();
    const sLow = String(sender).trim().toLowerCase();
    const isUnitTarget = Array.of(
        'шр', 'рота-1', 'рота-2', 'рота-3',
        '222', 'обоз', 'разведка', 'мин.бат', 'связь', 'бпла', 'мед.пункт', 'огнеметка',
        'школа-154', 'админ'
    ).includes(tLow);
    for (let i = pushSubscriptions.length - 1; i >= 0; i--) {
        const item = pushSubscriptions[i];
        if (!item || !item.sub) continue;
        const uLow = String(item.user || '').trim().toLowerCase();
        const cLow = String(item.callsign || '').trim().toLowerCase();
        if (cLow && (sLow === cLow || sLow.includes('(' + cLow + ')'))) continue;
        const isAdminAlias = (tLow === 'админ') && (uLow === 'администратирование' || uLow === 'админ' || cLow === 'муравей' || cLow === 'админ');
        const matchCallsign = cLow && cLow === tLow;
        const matchUnit = isUnitTarget && uLow === tLow;
        if (target === 'ВСЕМ' || matchCallsign || matchUnit || isAdminAlias) {
            webpush.sendNotification(item.sub, payload, pushOptions).catch(function(err) {
                if (err && (err.statusCode === 410 || err.statusCode === 404)) {
                    const curIdx = pushSubscriptions.indexOf(item);
                    if (curIdx !== -1) {
                        pushSubscriptions.splice(curIdx, 1);
                        writeJSON(SUBS_FILE, pushSubscriptions);
                    }
                }
            });
        }
    }
    if (fcmAdmin && fcmTokens.length > 0) {

        fcmTokens.forEach(function(item) {
            if (!item || !item.token) return;
            const uLow = String(item.user || '').trim().toLowerCase();
            const cLow = String(item.callsign || '').trim().toLowerCase();
            if (cLow && (sLow === cLow || sLow.includes('(' + cLow + ')'))) return;
            const matchCallsign = cLow && cLow === tLow;
            const matchUnit = isUnitTarget && uLow === tLow;
            if (target === 'ВСЕМ' || matchCallsign || matchUnit) {
                const baseImgHost = item.origin || '';
                const avatarUrl = baseImgHost ? (baseImgHost + '/api/avatar-img/' + encodeURIComponent(cleanSenderKeyForWeb) + '.jpg?v=' + Date.now()) : '';
                const targetSound = item.soundId || (usersDB[cLow] && usersDB[cLow].soundId) || 'alarm1';
                fcmAdmin.messaging().send({
                    token: item.token,
                    data: {
                        tag: 'msb-alert-' + notifId,
                        title: senderHeader,
                        body: String(text || ''),
                        target: String(target),
                        sender: parsedCallsign,
                        soundId: targetSound,
                        image: avatarUrl || '',
                        theme: senderThemeId,
                        accentColor: senderAccent,
                        bgColor: '#00000000'
                    },
                    android: {
                        priority: 'high'
                    }
            

                }).catch(function(err) {
                    console.error('❌ Ошибка отправки FCM:', err.code, err.message);
                    if (err && (err.code === 'messaging/registration-token-not-registered' || err.code === 'messaging/invalid-registration-token')) {
                        fcmTokens = fcmTokens.filter(function(t) { return t && t.token !== item.token; });
                        writeJSON(FCM_FILE, fcmTokens);
                    }
                });

            }
        });
    }
}


function recordMissedCallInChat(callerName, targetName) {
    const fromClean = String(callerName || '').trim();
    const toClean = String(targetName || '').trim();
    if (!fromClean || !toClean || fromClean.toLowerCase() === toClean.toLowerCase()) return;

    const uTarget = usersDB[toClean.toLowerCase()];
    const realToName = uTarget ? uTarget.username : toClean;
    const uFrom = usersDB[fromClean.toLowerCase()];
    const realFromName = uFrom ? uFrom.username : fromClean;

    const sorted = [realFromName.toLowerCase(), realToName.toLowerCase()].sort();
    const pair = sorted.join(',');
    const roomId = pair + '_' + pair;

    if (!Array.isArray(roomsDB[roomId])) roomsDB[roomId] = [];
    const lastInRoom = roomsDB[roomId].at(-1);
    if (lastInRoom && lastInRoom.type === 'missed_call' && (Date.now() - Number(lastInRoom.timestamp || 0) < 4000)) {
        return; // Защита от дубля, если одновременно пришли WS и HTTP call_end
    }

    const timeStr = getServerDateTime();
    const missedObj = {
        id: crypto.randomBytes(8).toString('hex'),
        sender: realFromName,
        target: realToName,
        text: '📵 Пропущенный аудиозвонок',
        type: 'missed_call',
        time: timeStr,
        timestamp: Date.now()
    };
    roomsDB[roomId].push(missedObj);
    if (roomsDB[roomId].length > 150) roomsDB[roomId].shift();
    writeJSON(CHAT_ROOMS_FILE, roomsDB, true);

    broadcastWS({ type: 'chat_new_msg', room: roomId, msg: missedObj });
    sendChatBackgroundPushOnly(realFromName, realToName, '📵 Пропущенный аудиозвонок');
}

function deleteRoomMediaFiles(roomKey) {
    const list = Array.isArray(roomsDB[roomKey]) ? roomsDB[roomKey] : [];
    list.forEach(function(m) {
        if (!m || !m.text) return;
        let relPath = '';
        if (m.type === 'audio' || m.type === 'video' || m.type === 'gif') {
            relPath = String(m.text);
        } else if (m.type === 'file') {
            try { relPath = JSON.parse(m.text).path || ''; } catch (e) {}
        }
        if (relPath && relPath.startsWith('/uploads/')) {
            const fp = path.join(UPLOADS_DIR, path.basename(relPath));
            fs.unlink(fp, function() {});
        }
    });
}

const pendingCalls = {};
const msbStreamRooms = {};

function notifyStreamLifecycle(room, phase, broadcasterName) {
    if (!room || !Array.isArray(room.notifyTargets) || room.notifyTargets.length === 0) return;
    if (phase === 'start') {
        if (room.notifiedStart) return;
        room.notifiedStart = true;
        room.notifiedEnd = false;
    } else if (phase === 'stop') {
        if (!room.notifiedStart || room.notifiedEnd) return;
        room.notifiedEnd = true;
    }

    const nowTime = getServerDateTime();
    const hostLabel = broadcasterName || room.broadcaster || room.creator || 'Ведущий';
    const hostObj = usersDB[String(hostLabel).trim().toLowerCase()];
    const senderUnit = (hostObj && hostObj.unit) ? hostObj.unit : 'СТРИМ';
    const senderTitle = (senderUnit && senderUnit.toLowerCase() !== String(hostLabel).toLowerCase())
        ? (senderUnit + ' (' + hostLabel + ')')
        : hostLabel;

    const alertText = (phase === 'start')
        ? ('🔴 НАЧАЛСЯ СТРИМ «' + room.name + '»! Ведущий: ' + hostLabel + '. Зайдите на планету «Стрим» для просмотра.')
        : ('⏹ СТРИМ «' + room.name + '» (ведущий: ' + hostLabel + ') ЗАВЕРШЁН в ' + nowTime + '.');

    const alertColor = (phase === 'start') ? '#ef4444' : '#f59e0b';

    room.notifyTargets.forEach(function(targetUsername) {
        if (!targetUsername) return;
        broadcastAlert(senderTitle, alertColor, nowTime, targetUsername, alertText);
    });
}

function canUserAccessStreamRoom(room, userKey) {

    if (!room || !userKey) return false;
    const cleanKey = String(userKey).trim().toLowerCase();
    if (room.visibility === 'all') return true;
    if (String(room.creator || '').trim().toLowerCase() === cleanKey) return true;
    return Array.isArray(room.allowed) && room.allowed.some(function(u) {
        return String(u || '').trim().toLowerCase() === cleanKey;
    });
}

function broadcastToStreamRoom(roomId, payloadOrRawStr, excludeWs, dropIfBusy) {
    const r = msbStreamRooms[roomId];
    if (!r) return;
    const raw = (typeof payloadOrRawStr === 'string') ? payloadOrRawStr : JSON.stringify(payloadOrRawStr);
    wss.clients.forEach(function(cl) {
        if (cl !== excludeWs && cl.readyState === WebSocket.OPEN && cl.activeStreamRoomId === roomId) {
            if (dropIfBusy && cl.bufferedAmount > 262144) return;
            try { cl.send(raw); } catch (e) {}
        }
    });
}


wss.on('connection', function(ws) {

    ws.isAlive = true;

    ws.on('pong', function() { ws.isAlive = true; });

    ws.on('close', function() {
        if (ws.isNativeCastWs && ws.activeStreamRoomId && msbStreamRooms[ws.activeStreamRoomId]) {
            const srNow = msbStreamRooms[ws.activeStreamRoomId];
            ws.isBroadcasterWs = false;
            ws.isNativeCastWs = false;
            if (srNow.broadcaster && srNow.broadcaster.toLowerCase() === (ws.userIdentity || '')) {
                const prevHost = srNow.broadcaster;
                srNow.broadcaster = '';
                notifyStreamLifecycle(srNow, 'stop', prevHost);
                broadcastToStreamRoom(srNow.id, { type: 'sroom_broadcast_stopped', roomId: srNow.id });
                broadcastWS({ type: 'sroom_list_updated' });
            }
        }
        if (ws.activeStreamRoomId && msbStreamRooms[ws.activeStreamRoomId]) {
            const sr = msbStreamRooms[ws.activeStreamRoomId];
            const uLeft = ws.userIdentity || '';
            const wasBroadcaster = Boolean(ws.isBroadcasterWs);
            ws.activeStreamRoomId = null;
            ws.isBroadcasterWs = false;
            ws.isNativeCastWs = false;
            setTimeout(function() {
                let reconnected = false;
                let hasActiveBroadcasterWs = false;
                wss.clients.forEach(function(cl) {
                    if (cl.readyState === WebSocket.OPEN && cl.userIdentity === uLeft && cl.activeStreamRoomId === sr.id) {
                        reconnected = true;
                        if (cl.isBroadcasterWs) hasActiveBroadcasterWs = true;
                    }
                });
                if (!reconnected && uLeft && sr.viewers) {
                    delete sr.viewers[uLeft];
                }
                if ((wasBroadcaster || (sr.broadcaster && sr.broadcaster.toLowerCase() === uLeft)) && !hasActiveBroadcasterWs) {
                    const prevHost2 = sr.broadcaster || sr.creator;
                    sr.broadcaster = '';
                    sr.streamHeaderPacket = null;
                    notifyStreamLifecycle(sr, 'stop', prevHost2);
                    broadcastToStreamRoom(sr.id, { type: 'sroom_broadcast_stopped', roomId: sr.id });
                }
                broadcastToStreamRoom(sr.id, {
                    type: 'sroom_State',
                    roomId: sr.id,
                    broadcaster: sr.broadcaster,
                    participants: Object.values(sr.viewers || {})
                });
                broadcastWS({ type: 'sroom_list_updated' });
            }, 1500);
        }
        if (ws.userIdentity) {
            const key = ws.userIdentity;
            // Если звонящий потерял интернет во время набора — через 4 сек гасим вечный дозвон у получателя
            setTimeout(function() {
                if (!hasActiveWsForUser(key)) {
                    Object.keys(pendingCalls).forEach(function(tKey) {
                        if (pendingCalls[tKey] && pendingCalls[tKey].fromKey === key) {
                            delete pendingCalls[tKey];
                            sendCancelCallFcm(key, tKey);
                            const cancelPkt = JSON.stringify({ type: 'call_end', from: key, to: tKey, reason: 'network_fail' });
                            wss.clients.forEach(function(cl) {
                                if (cl.readyState === WebSocket.OPEN && cl.userIdentity === tKey) {
                                    try { cl.send(cancelPkt); } catch (e) {}
                                }
                            });
                        }
                    });
                }
            }, 4000);

            setTimeout(function() {
                if (!hasActiveVisibleWsForUser(key)) {
                    const seenStr = formatTimestampRu(Date.now());
                    onlinePresenceCache[key] = false;
                    lastSeenDB[key] = Date.now();
                    writeJSON(LAST_SEEN_FILE, lastSeenDB, true);
                    broadcastWS({ type: 'presence_update', user: key, online: false, lastSeen: seenStr });
                }
            }, 300);
        }
    });



       ws.send(JSON.stringify({
        type: 'init',
        serverBootId: SERVER_BOOT_ID,
        serverBootTime: SERVER_BOOT_TIME,
        data: [],
        notifications: [],
        alerts: {},
        streamState: { active: false, url: '' },
        vapidPublicKey: vapidKeys.publicKey
    }));


    ws.on('message', function(message, isBinary) {
        ws.isAlive = true;
        if (isBinary) return;


        try {
            const msg = JSON.parse(message.toString());

            if (msg.type && msg.type.indexOf('sroom_') === 0) {
                const r = msbStreamRooms[msg.roomId];
                if (!ws.userIdentity && msg.user) {
                    const fallbackKey = String(msg.user).trim().toLowerCase();
                    if (fallbackKey && usersDB[fallbackKey] && usersDB[fallbackKey].approved !== false) {
                        ws.userIdentity = fallbackKey;
                    }
                }
                if (!ws.userIdentity) return;
                const uKey = ws.userIdentity;
                const uClean = (usersDB[uKey] && usersDB[uKey].username) ? usersDB[uKey].username : uKey;
                if (!r) return;

                if (!canUserAccessStreamRoom(r, uKey)) {
                    try { ws.send(JSON.stringify({ type: 'sroom_denied', roomId: msg.roomId })); } catch (e) {}
                    return;
                }

                if (msg.type === 'sroom_join') {
                    ws.activeStreamRoomId = r.id;
                    if (!r.viewers) r.viewers = {};
                    r.viewers[uKey] = uClean;
                    ws.send(JSON.stringify({
                        type: 'sroom_joined',
                        roomId: r.id,
                        name: r.name,
                        creator: r.creator,
                        visibility: r.visibility,
                        broadcaster: r.broadcaster || '',
                        participants: Object.values(r.viewers),
                        messages: r.messages || []
                    }));
                    // Если эфир уже идёт — сразу отдаём новому зрителю заголовок видеопотока (initSegment)
                    if (r.streamHeaderPacket && r.broadcaster && r.broadcaster.toLowerCase() !== uKey) {
                        try { ws.send(r.streamHeaderPacket); } catch (e) {}
                    }
                    broadcastToStreamRoom(r.id, {
                        type: 'sroom_State',
                        roomId: r.id,
                        broadcaster: r.broadcaster || '',
                        participants: Object.values(r.viewers)
                    }, ws);
                    if (r.broadcaster && r.broadcaster.toLowerCase() !== uKey) {
                        const bKey = r.broadcaster.toLowerCase();
                        let sentToCast = false;
                        wss.clients.forEach(function(cl) {
                            if (cl.readyState === WebSocket.OPEN && cl.userIdentity === bKey && cl.activeStreamRoomId === r.id && cl.isBroadcasterWs) {
                                sentToCast = true;
                                try { cl.send(JSON.stringify({ type: 'sroom_viewer_ready', roomId: r.id, viewer: uClean })); } catch (e) {}
                            }
                        });
                        if (!sentToCast) {
                            wss.clients.forEach(function(cl) {
                                if (cl.readyState === WebSocket.OPEN && cl.userIdentity === bKey && cl.activeStreamRoomId === r.id) {
                                    try { cl.send(JSON.stringify({ type: 'sroom_viewer_ready', roomId: r.id, viewer: uClean })); } catch (e) {}
                                }
                            });
                        }
                    }

                    broadcastWS({ type: 'sroom_list_updated' });
                    return;
                }

                if (msg.type === 'sroom_leave') {
                    ws.activeStreamRoomId = null;
                    ws.isBroadcasterWs = false;
                    ws.isNativeCastWs = false;
                    if (r.viewers) delete r.viewers[uKey];
                    if (r.broadcaster && r.broadcaster.toLowerCase() === uKey) {
                        const prevHostLeave = r.broadcaster;
                        r.broadcaster = '';
                        r.streamHeaderPacket = null;
                        r.lastFramePacket = null;
                        notifyStreamLifecycle(r, 'stop', prevHostLeave);
                        wss.clients.forEach(function(cl) {
                            if (cl.userIdentity === uKey) {
                                cl.isBroadcasterWs = false;
                                cl.isNativeCastWs = false;
                            }
                        });
                        broadcastToStreamRoom(r.id, { type: 'sroom_broadcast_stopped', roomId: r.id });
                    }
                    broadcastToStreamRoom(r.id, {
                        type: 'sroom_State',
                        roomId: r.id,
                        broadcaster: r.broadcaster || '',
                        participants: Object.values(r.viewers || {})
                    });
                    broadcastWS({ type: 'sroom_list_updated' });
                    return;
                }

                if (msg.type === 'sroom_request_offer') {
                    if (r.broadcaster && r.broadcaster.toLowerCase() !== uKey) {
                        const bKey = r.broadcaster.toLowerCase();
                        let sentCast = false;
                        wss.clients.forEach(function(cl) {
                            if (cl.readyState === WebSocket.OPEN && cl.userIdentity === bKey && cl.activeStreamRoomId === r.id && cl.isBroadcasterWs) {
                                sentCast = true;
                                try { cl.send(JSON.stringify({ type: 'sroom_viewer_ready', roomId: r.id, viewer: uClean })); } catch (e) {}
                            }
                        });
                        if (!sentCast) {
                            wss.clients.forEach(function(cl) {
                                if (cl.readyState === WebSocket.OPEN && cl.userIdentity === bKey && cl.activeStreamRoomId === r.id) {
                                    try { cl.send(JSON.stringify({ type: 'sroom_viewer_ready', roomId: r.id, viewer: uClean })); } catch (e) {}
                                }
                            });
                        }
                    }
                    return;
                }

if (msg.type === 'sroom_start_broadcast') {
    const uRec = usersDB[uKey];
    const canCast = (uKey === 'муравей' || uKey === 'админ') ||
                    Boolean(uRec && String(uRec.unit || '').trim().toUpperCase() === 'БПЛА');
    if (!canCast) return;

    // Проверяем, не подключена ли уже нативная Android-служба стрима у этого пользователя
    let hasNativeCastSocket = false;
    wss.clients.forEach(function(cl) {
        if (cl !== ws && cl.readyState === WebSocket.OPEN && cl.activeStreamRoomId === r.id && cl.userIdentity === uKey && cl.isNativeCastWs) {
            hasNativeCastSocket = true;
        }
    });

    if (msg.isNativeCast) {
        ws.isNativeCastWs = true;
    }

    // Если запрос пришёл от обычного WebView, а нативный сокет уже транслирует — не перехватываем роль!
    if (hasNativeCastSocket && !msg.isNativeCast) {
        return;
    }

    wss.clients.forEach(function(cl) {
        if (cl !== ws && cl.activeStreamRoomId === r.id && cl.userIdentity === uKey) {
            cl.isBroadcasterWs = false;
        }
    });
    ws.activeStreamRoomId = r.id;
    ws.isBroadcasterWs = true;

                    if (!r.viewers) r.viewers = {};
                    r.viewers[uKey] = uClean;
                    r.broadcaster = uClean;
                    notifyStreamLifecycle(r, 'start', uClean);
                    broadcastToStreamRoom(r.id, {
                        type: 'sroom_broadcaster_started',
                        roomId: r.id,
                        broadcaster: uClean,
                        participants: Object.values(r.viewers)
                    });
                    Object.keys(r.viewers).forEach(function(vk) {
                        if (vk !== uKey) {
                            try { ws.send(JSON.stringify({ type: 'sroom_viewer_ready', roomId: r.id, viewer: r.viewers[vk] })); } catch (e) {}
                        }
                    });
                    broadcastWS({ type: 'sroom_list_updated' });
                    return;
                }

                if (msg.type === 'sroom_stop_broadcast') {
                    ws.isBroadcasterWs = false;
                    ws.isNativeCastWs = false;
                    if (r.broadcaster && r.broadcaster.toLowerCase() === uKey) {
                        const prevHostStop = r.broadcaster;
                        r.broadcaster = '';
                        r.streamHeaderPacket = null;
                        r.lastFramePacket = null;
                        notifyStreamLifecycle(r, 'stop', prevHostStop);
                        wss.clients.forEach(function(cl) {
                            if (cl.userIdentity === uKey) {
                                cl.isBroadcasterWs = false;
                                cl.isNativeCastWs = false;
                            }
                        });
                        broadcastToStreamRoom(r.id, { type: 'sroom_broadcast_stopped', roomId: r.id });
                        broadcastWS({ type: 'sroom_list_updated' });
                    }
                    return;
                }

                if (msg.type === 'sroom_media_chunk' && msg.chunk) {
                    if (ws.userIdentity && r.broadcaster && r.broadcaster.toLowerCase() === ws.userIdentity) {
                        const rawStr = (typeof message === 'string') ? message : message.toString();
                        if (msg.isHeader) {
                            r.streamHeaderPacket = rawStr;
                        }
                        wss.clients.forEach(function(cl) {
                            if (cl !== ws && cl.readyState === WebSocket.OPEN && cl.activeStreamRoomId === r.id) {
                                // Если у кого-то из 20 зрителей слабый интернет (буфер > 512 КБ) — пропускаем кадр только для него
                                if (cl.bufferedAmount > 524288) return;
                                try { cl.send(rawStr); } catch (e) {}
                            }
                        });
                    }
                    return;
                }

if ((msg.type === 'sroom_webrtc_sig' || msg.type === 'sroom_voice_sig') && msg.to) {
    const targetLow = String(msg.to).trim().toLowerCase();
    const bLow = String(r.broadcaster || '').trim().toLowerCase();
    const pkt = JSON.stringify({
        type: msg.type,
        roomId: r.id,
        from: uClean,
        to: msg.to,
        sdp: msg.sdp || null,
        candidate: msg.candidate || null
    });
    let deliveredToCast = false;
    if (msg.type === 'sroom_webrtc_sig' && targetLow === bLow) {
        wss.clients.forEach(function(cl) {
            if (cl !== ws && cl.readyState === WebSocket.OPEN && cl.userIdentity === targetLow && cl.activeStreamRoomId === r.id && cl.isBroadcasterWs) {
                deliveredToCast = true;
                try { cl.send(pkt); } catch (e) {}
            }
        });
    }
    if (!deliveredToCast) {
        wss.clients.forEach(function(cl) {
            if (cl !== ws && cl.readyState === WebSocket.OPEN && cl.userIdentity === targetLow && cl.activeStreamRoomId === r.id) {
                try { cl.send(pkt); } catch (e) {}
            }
        });
    }
    return;
}

                if (msg.type === 'sroom_chat_send' && msg.text) {
                    const chatMsg = {
                        id: crypto.randomBytes(6).toString('hex'),
                        sender: uClean,
                        text: String(msg.text).trim().slice(0, 600),
                        time: getServerDateTime().slice(-5)
                    };
                    if (!Array.isArray(r.messages)) r.messages = [];
                    r.messages.push(chatMsg);
                    if (r.messages.length > 100) r.messages.shift();
                    broadcastToStreamRoom(r.id, { type: 'sroom_chat_msg', roomId: r.id, msg: chatMsg });
                    return;
                }
                return;
            }

if (msg.type === 'ping') {
    let myKey = '';
    const rawWho = msg.callsign || (msg.user === 'АДМИН' ? 'муравей' : msg.user) || '';
    myKey = String(rawWho).trim().toLowerCase();
    if (myKey === 'муравей' || myKey === 'админ') {
        const expectedAdm = usersDB['муравей'] && usersDB['муравей'].adminToken;
        const gotAdm = String(msg.admtok || '').trim();
        if (!expectedAdm || gotAdm !== expectedAdm) {
            try { ws.send(JSON.stringify({ type: 'admin_session_reset', newToken: expectedAdm || 'reset' })); } catch (e) {}
            try { ws.close(4003, 'Unauthorized admin'); } catch (e) {}
            return;
        }
        ws.isVerifiedAdmin = true;
    } else if (myKey && usersDB[myKey]) {
        const expectedSes = usersDB[myKey].sessionToken;
        const gotSes = String(msg.sestok || '').trim();
        if (expectedSes && gotSes && gotSes !== expectedSes) {
            try { ws.close(4003, 'Unauthorized user'); } catch (e) {}
            return;
        }
    }
    const wasAuthed = Boolean(ws.userIdentity);
    if (myKey && usersDB[myKey] && usersDB[myKey].approved !== false) {
        ws.userIdentity = myKey;
        if (!msg.hidden) {
            markUserOnline(myKey, ws);
        }
        if (!wasAuthed) {
            ws.send(JSON.stringify({
                type: 'init',
                serverBootId: SERVER_BOOT_ID,
                serverBootTime: SERVER_BOOT_TIME,
                data: tableHistory,
                notifications: notificationsHistory,
                alerts: activeAlerts,
                streamState: streamState,
                vapidPublicKey: vapidKeys.publicKey
            }));
        }
    }

    ws.send(JSON.stringify({
        type: 'pong',
        serverBootId: SERVER_BOOT_ID,
        serverBootTime: SERVER_BOOT_TIME
    }));


    if (myKey && pendingCalls[myKey]) {
        const pc = pendingCalls[myKey];
        if (Date.now() - pc.ts < 45000) {
            try {
                ws.send(JSON.stringify(pc.offerMsg));
            } catch (e) {}
        } else {
            delete pendingCalls[myKey];
        }
    }
    return;
}

            if (msg.type === 'user_logout') {
                ws.userIdentity = null;
                ws.isAway = true;
                return;
            }

            if (msg.type === 'user_away') {
                ws.isAway = true;
                const rawName = msg.callsign || (msg.user === 'АДМИН' ? 'муравей' : msg.user) || ws.userIdentity;
                if (rawName) {
                    const key = String(rawName).trim().toLowerCase();
                    onlinePresenceCache[key] = false;
                    setTimeout(function() {
                        if (!hasActiveVisibleWsForUser(key)) {
                            const seenStr = formatTimestampRu(Date.now());
                            onlinePresenceCache[key] = false;
                            lastSeenDB[key] = Date.now();
                            writeJSON(LAST_SEEN_FILE, lastSeenDB, true);
                            broadcastWS({ type: 'presence_update', user: key, online: false, lastSeen: seenStr });
                        }
                    }, 400);
                }
                return;
            }
if (msg.type && msg.type.indexOf('call_') === 0) {
    let targetKey = String(msg.to || '').trim().toLowerCase();
    if (targetKey === 'админ') targetKey = 'муравей';

    let fromUser = String(msg.from || '').trim();
    if (fromUser.toLowerCase() === 'админ') fromUser = 'муравей';
    const fromKey = fromUser.toLowerCase();
    if (!targetKey || !fromUser) return;
    if (!ws.userIdentity || ws.userIdentity !== fromKey) return;

    msg.from = fromUser;
    msg.to = targetKey;
    markUserOnline(fromUser, ws);

    if (msg.type === 'call_offer') {
        const existing = pendingCalls[targetKey];
        if (existing && existing.offerMsg && existing.offerMsg.callId === msg.callId && (Date.now() - existing.ts < 8000)) {
            return;
        }
        pendingCalls[targetKey] = {
            offerMsg: msg,
            iceList: [],
            fromKey: fromKey,
            ts: Date.now()
        };
    } else if (msg.type === 'call_ice' && pendingCalls[targetKey]) {
        pendingCalls[targetKey].iceList.push(msg);
    } else if (msg.type === 'call_answer') {
        delete pendingCalls[targetKey];
        delete pendingCalls[fromKey];
    } else if (msg.type === 'call_end') {
        const pendingEntry = pendingCalls[targetKey] || pendingCalls[fromKey];
        delete pendingCalls[targetKey];
        delete pendingCalls[fromKey];
        if (pendingEntry && (msg.reason === 'timeout' || msg.reason === 'declined' || msg.reason === 'hangup')) {
            const origCaller = pendingEntry.fromKey || fromUser;
            const origReceiver = (origCaller.toLowerCase() === targetKey) ? fromUser : targetKey;
            recordMissedCallInChat(origCaller, origReceiver);
        }
    }

    const rawPacket = JSON.stringify(msg);

    wss.clients.forEach(function(client) {
        if (client.readyState === WebSocket.OPEN && client.userIdentity === targetKey) {
            try {
                client.send(rawPacket);
            } catch (e) {}
        }
        // Гасим вызов ТОЛЬКО на других вкладках самого отвечающего (fromKey), но НИКОГДА у звонящего (targetKey)!
        if ((msg.type === 'call_answer' || msg.type === 'call_end') && client !== ws && client.readyState === WebSocket.OPEN && client.userIdentity === fromKey) {
            try {
                client.send(JSON.stringify({ type: 'call_end', from: targetKey, to: fromKey, callId: msg.callId || '', reason: 'answered_elsewhere' }));
            } catch (e) {}
        }
    });

    if (msg.type === 'call_offer') {
        // Всегда отправляем FCM-пуш для пробуждения телефона и шторки звонка;
        // если экран приложения открыт, сам клиент сразу погасит дублирующий системный рингтон.
        sendIncomingCallFcm(fromUser, targetKey, msg.callId || '', Boolean(msg.isVideo));
    } else if (msg.type === 'call_end' || msg.type === 'call_answer') {
        sendCancelCallFcm(fromUser, targetKey);
        sendCancelCallFcm(targetKey, fromUser);
    }
    return;
}

            if (msg.type === 'get_room_history' && msg.room) {
                const rKey = String(msg.room).trim().toLowerCase();
                if (!ws.userIdentity || !isUserAllowedForRoom(null, ws.userIdentity, rKey)) return;
                const list = Array.isArray(roomsDB[rKey]) ? roomsDB[rKey] : [];
                ws.send(JSON.stringify({
                    type: 'room_history',
                    room: rKey,
                    messages: list
                }));
                return;
            }

            if (msg.type === 'chat_typing' && msg.user && msg.room) {

                const uClean = String(msg.user).trim();
                markUserOnline(uClean);
                if (!typingDB[msg.room]) typingDB[msg.room] = {};
                if (msg.typing === false) delete typingDB[msg.room][uClean];
                else typingDB[msg.room][uClean] = Date.now();
                broadcastWS({ type: 'chat_typing', room: msg.room, user: uClean, typing: msg.typing !== false });
                return;
            }
            if (msg.type === 'chat_edit_ws' && msg.room && msg.messageId && typeof msg.text === 'string') {
                const roomKey = String(msg.room).trim().toLowerCase();
                const cleanTxt = msg.text.trim();
                if (cleanTxt && Array.isArray(roomsDB[roomKey])) {
                    const targetMsg = roomsDB[roomKey].find(function(m) { return String(m.id) === String(msg.messageId); });
                    if (targetMsg && (!targetMsg.type || targetMsg.type === 'text')) {
                        targetMsg.text = cleanTxt;
                        targetMsg.edited = true;
                        writeJSON(CHAT_ROOMS_FILE, roomsDB, true);
                        broadcastWS({ type: 'chat_msg_edited', room: roomKey, messageId: targetMsg.id, text: targetMsg.text });
                    }
                }
                return;
            }

                        if (msg.type === 'chat_send_ws' && msg.sender && msg.room) {
                const sLowWs = String(msg.sender).trim().toLowerCase();
                if (!ws.userIdentity || ws.userIdentity !== sLowWs) return;
                if (!isUserAllowedForRoom(null, ws.userIdentity, msg.room)) return;

                saveMultipartChatMsg({
                    sender: msg.sender,

                    room: msg.room,
                    type: msg.msgType || 'text',
                    text: msg.text || '',
                    clientMsgId: msg.clientMsgId || null,
                    quoteId: msg.quoteId || null,
                    quoteText: msg.quoteText || null,
                    quoteSender: msg.quoteSender || null,
                    forwardedFrom: msg.forwardedFrom || null
                }, null, '', '', null, null);
                try {
                    ws.send(JSON.stringify({ type: 'chat_ack', clientMsgId: msg.clientMsgId, room: msg.room }));
                } catch (e) {}
                return;
            }

            if (msg.type === 'save_sub' && msg.sub) {
                if (msg.callsign) markUserOnline(msg.callsign);
                const idx = pushSubscriptions.findIndex(function(s) { return s.sub && s.sub.endpoint === msg.sub.endpoint; });
                if (idx !== -1) {
                    pushSubscriptions.at(idx).user = msg.user;
                    pushSubscriptions.at(idx).callsign = msg.callsign || '';
                } else {
                    pushSubscriptions.push({ user: msg.user, callsign: msg.callsign || '', sub: msg.sub });
                }
                writeJSON(SUBS_FILE, pushSubscriptions);
                return;
            }
            if (msg.type === 'add_row') {
                if (!ws.userIdentity) return;
                const uRec = usersDB[ws.userIdentity];
                if (!ws.isVerifiedAdmin && (!uRec || !uRec.permissions || !uRec.permissions.row)) return;
                const newRow = { id: Date.now(), time: getServerDateTime(), user: msg.user, values: msg.values, color: msg.color };
                tableHistory.push(newRow);
                writeJSON(DB_FILE, tableHistory);
                const dayKey = getIsoDateNow();
                if (!Array.isArray(archiveHistory[dayKey])) archiveHistory[dayKey] = new Array();
                archiveHistory[dayKey].push(newRow);
                writeJSON(ARCHIVE_FILE, archiveHistory);
                broadcastWS({ type: 'new_row', row: newRow });
            }
            if (msg.type === 'upload_map' && msg.image) {
                if (!ws.isVerifiedAdmin) return;
                saveAndBroadcastMap(msg);
            }
            if (msg.type === 'stream_start') {
                if (!ws.isVerifiedAdmin) return;
                streamState = { active: true, url: msg.url };
                broadcastWS({ type: 'stream_state', streamState: streamState });
                broadcastAlert('АДМИНИСТРАТИРОВАНИЕ (муравей)', msg.color || '#ef4444', getServerDateTime(), 'ВСЕМ', '🎥 НАЧАЛСЯ ВИДЕОСТРИМ МСБ-55115! Нажмите кнопку "ПЕРЕЙТИ ПО ССЫЛКЕ"');
            }
            if (msg.type === 'stream_stop') {
                if (!ws.isVerifiedAdmin) return;
                streamState = { active: false, url: '' };
                broadcastWS({ type: 'stream_state', streamState: streamState });
            }

            if (msg.type === 'clear_history') {
                if (ws.userIdentity !== 'муравей') return;
                tableHistory = new Array(); notificationsHistory = new Array(); mapsHistory = new Array(); activeAlerts = {};
                writeJSON(DB_FILE, tableHistory); writeJSON(NOTIFS_FILE, notificationsHistory); writeJSON(MAPS_FILE, mapsHistory);
                broadcastWS({ type: 'history_cleared' });
            }
            if (msg.type === 'clear_all_chats') {
                if (ws.userIdentity !== 'муравей') return;
                roomsDB = {};
                db.lastRead = {};
                writeJSON(CHAT_ROOMS_FILE, roomsDB, true);
                writeJSON(READS_FILE, db.lastRead, true);
                broadcastWS({ type: 'all_chats_cleared' });
            }

            if (msg.type === 'clear_room_history' && msg.room) {
                const roomKey = String(msg.room).trim().toLowerCase();
                if (!ws.userIdentity || !isUserAllowedForRoom(null, ws.userIdentity, roomKey)) return;
                deleteRoomMediaFiles(roomKey);
                delete roomsDB[roomKey];
                writeJSON(CHAT_ROOMS_FILE, roomsDB, true);
                broadcastToChatRoom(roomKey, { type: 'chat_room_cleared', room: roomKey });
                return;
            }


            if (msg.type === 'admin_alert') {
                if (!ws.userIdentity) return;
                const rawSender = String(msg.sender || '').trim();
                const sLow = rawSender.toLowerCase();
                const claimsAdmin = sLow.includes('админ') || sLow.includes('муравей');

                if (claimsAdmin && !ws.isVerifiedAdmin) {
                    return;
                }

                const uRec = usersDB[ws.userIdentity];
                const defaultLabel = uRec
                    ? (uRec.unit && uRec.unit !== uRec.username ? (uRec.unit + ' (' + uRec.username + ')') : uRec.username)
                    : ws.userIdentity;

                const safeSender = ws.isVerifiedAdmin
                    ? (rawSender || 'АДМИН')
                    : defaultLabel;

                broadcastAlert(safeSender, msg.color || '#ef4444', getServerDateTime(), msg.target, msg.text);
            }

            if (msg.type === 'clear_alert') {
                const now = new Date();
                const tStr = msg.readTime || now.toLocaleTimeString().slice(0, 5);
                const whoStr = msg.readBy || 'Просмотр';
                const stamp = whoStr + ' ' + tStr;
                if (Array.isArray(activeAlerts[msg.target])) {
                    if (msg.target === 'ВСЕМ') {
                        activeAlerts[msg.target].forEach(function(a) {
                            if (!msg.notifId || a.id === msg.notifId) {
                                if (!Array.isArray(a.readList)) a.readList = new Array();
                                if (a.readList.indexOf(whoStr) === -1) a.readList.push(whoStr);
                            }
                        });
                    } else {
                        if (msg.notifId) activeAlerts[msg.target] = activeAlerts[msg.target].filter(function(a) { return a.id !== msg.notifId; });
                        else activeAlerts[msg.target].shift();
                        if (activeAlerts[msg.target].length === 0) delete activeAlerts[msg.target];
                    }
                } else {
                    delete activeAlerts[msg.target];
                }
                let updatedReadBy = stamp, marked = false;
                notificationsHistory.forEach(function(n) {
                    const match = (msg.notifId && n.id === msg.notifId) || (!msg.notifId && !marked && n.target === msg.target);
                    if (match) {
                        n.read = true;
                        if (n.target === 'ВСЕМ') {
                            if (!n.readBy) n.readBy = stamp;
                            else if (n.readBy.indexOf(whoStr) === -1) n.readBy = n.readBy + ', ' + stamp;
                        } else n.readBy = stamp;
                        updatedReadBy = n.readBy;
                        marked = true;
                    }
                });
                writeJSON(NOTIFS_FILE, notificationsHistory);
                broadcastWS({ type: 'alert_cleared', target: msg.target, notifId: msg.notifId || null, who: whoStr, readBy: updatedReadBy });
            }
        } catch (e) { console.error("WS error:", e); }
    });
});

setInterval(function() {
    wss.clients.forEach(function(ws) {
        if (ws.isAlive === false) return ws.terminate();
        ws.isAlive = false;
        try { ws.ping(); } catch (e) {}
    });
}, 10000);

setInterval(function() {
    Object.keys(onlinePresenceCache).forEach(function(key) {
        const nowOnline = isUserOnlineNow(key);
        if (onlinePresenceCache[key] && !nowOnline) {
            onlinePresenceCache[key] = false;
            broadcastWS({ type: 'presence_update', user: key, online: false, lastSeen: getUserLastSeenStr(key) });
        }
    });
}, 6000);


// === БЫСТРОЕ ФОНОВОЕ РАСПОЗНАВАНИЕ В WORKER_THREADS (НЕ БЛОКИРУЕТ СЕРВЕР И ЧАТЫ) ===
const { Worker } = require('worker_threads');
const os = require('os');

let whisperWorker = null;
let whisperReqSeq = 0;
const whisperPendingMap = new Map();

function getWhisperWorker() {
    if (whisperWorker) return whisperWorker;

    const workerCode = `
        const { parentPort, workerData } = require('worker_threads');
        const fs = require('fs');
        const path = require('path');
        const { execFile } = require('child_process');

        process.env.HF_ENDPOINT = 'https://hf-mirror.com';
        let transcriberPromise = null;

        async function getTranscriber() {
            if (!transcriberPromise) {
                transcriberPromise = (async () => {
                    const { pipeline, env } = await import('@huggingface/transformers');
                    env.cacheDir = path.join(workerData.storagePath, 'hf_models_cache');
                    env.allowLocalModels = true;
                    env.remoteHost = 'https://hf-mirror.com';
                    if (env.backends && env.backends.onnx && env.backends.onnx.wasm) {
                        env.backends.onnx.wasm.numThreads = Math.max(1, Math.min(4, workerData.cpus));
                    }
                    console.log('📥 [Worker] Инициализация Whisper-base для русской речи...');
                    const pipe = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base', {
                        dtype: 'q8',
                        device: 'cpu'
                    });
                    console.log('✅ [Worker] Whisper-base готов и не нагружает основной сервер!');
                    return pipe;
                })();
            }
            return transcriberPromise;
        }

        // Прогреваем модель сразу при старте воркера
        getTranscriber().catch(e => console.error('Whisper init err:', e.message));

        parentPort.on('message', async (task) => {
            const { id, inputAudioPath, ffmpegPath } = task;
            const rawPcmPath = inputAudioPath + '_' + id + '.pcm';
            try {
                try { fs.chmodSync(ffmpegPath, 0o755); } catch (e) {}
                const transcriber = await getTranscriber();

                await new Promise((resolve, reject) => {
                    execFile(ffmpegPath, [
                        '-nostdin', '-threads', '1',
                        '-y', '-i', inputAudioPath,
                        '-vn',
                        '-af', 'highpass=f=85,lowpass=f=7600,aresample=16000',
                        '-ar', '16000', '-ac', '1',
                        '-f', 's16le', '-acodec', 'pcm_s16le',
                        rawPcmPath
                    ], { timeout: 18000 }, (err) => err ? reject(err) : resolve());
                });

                const pcmBuf = await fs.promises.readFile(rawPcmPath);
                const samplesCount = Math.floor(pcmBuf.length / 2);
                if (samplesCount < 1600) {
                    return parentPort.postMessage({ id, text: '' });
                }

                const float32Audio = new Float32Array(samplesCount);
                let maxPeak = 0;
                for (let i = 0; i < samplesCount; i++) {
                    const v = pcmBuf.readInt16LE(i * 2) / 32768.0;
                    float32Audio[i] = v;
                    const av = Math.abs(v);
                    if (av > maxPeak) maxPeak = av;
                }
                if (maxPeak > 0.005 && maxPeak < 0.4) {
                    const gain = 0.85 / maxPeak;
                    for (let i = 0; i < samplesCount; i++) {
                        float32Audio[i] = Math.max(-1, Math.min(1, float32Audio[i] * gain));
                    }
                }

                const output = await transcriber(float32Audio, {
                    language: 'russian',
                    task: 'transcribe',
                    chunk_length_s: 30,
                    stride_length_s: 5,
                    condition_on_previous_text: false,
                    no_repeat_ngram_size: 3,
                    temperature: 0.0,
                    return_timestamps: false
                });

                let rawText = (typeof output === 'string') ? output : ((output && output.text) ? output.text : '');
                rawText = String(rawText).replace(/\\[.*?\\]|\\(.*?\\)/g, '').trim();
                const finalTxt = rawText ? (rawText.charAt(0).toUpperCase() + rawText.slice(1)) : '';
                parentPort.postMessage({ id, text: finalTxt });
            } catch (err) {
                parentPort.postMessage({ id, error: err.message });
            } finally {
                try { if (fs.existsSync(rawPcmPath)) fs.unlinkSync(rawPcmPath); } catch (e) {}
            }
        });
    `;

    whisperWorker = new Worker(workerCode, {
        eval: true,
        workerData: {
            storagePath: storagePath,
            cpus: (os.cpus() ? os.cpus().length : 2)
        }
    });

    whisperWorker.on('message', function(msg) {
        const resolver = whisperPendingMap.get(msg.id);
        if (resolver) {
            whisperPendingMap.delete(msg.id);
            if (msg.error) resolver.reject(new Error(msg.error));
            else resolver.resolve(msg.text || '');
        }
    });

    whisperWorker.on('error', function(err) {
        console.error('⚠️ Whisper Worker Error:', err.message);
    });

    whisperWorker.on('exit', function() {
        whisperWorker = null;
        whisperPendingMap.forEach(function(r) { r.resolve(''); });
        whisperPendingMap.clear();
    });

    return whisperWorker;
}

function transcribeAudioOfflineWhisper(inputAudioPath) {
    const ffmpegPath = require('ffmpeg-static');
    const worker = getWhisperWorker();
    const reqId = ++whisperReqSeq;

    return new Promise(function(resolve, reject) {
        const timer = setTimeout(function() {
            whisperPendingMap.delete(reqId);
            reject(new Error('Whisper worker timeout'));
        }, 40000);

        whisperPendingMap.set(reqId, {
            resolve: function(txt) { clearTimeout(timer); resolve(txt); },
            reject: function(err) { clearTimeout(timer); reject(err); }
        });

        worker.postMessage({
            id: reqId,
            inputAudioPath: inputAudioPath,
            ffmpegPath: ffmpegPath
        });
    });
}

setTimeout(function() {
    try { getWhisperWorker(); } catch (e) {}
}, 3000);

setInterval(function() {
    fs.readdir(UPLOADS_DIR, function(err, files) {
        if (err || !Array.isArray(files)) return;
        const now = Date.now();
        files.forEach(function(f) {
            if (!f.startsWith('tmp_') || !f.endsWith('.part')) return;
            const fp = path.join(UPLOADS_DIR, f);
            fs.stat(fp, function(stErr, st) {
                if (!stErr && st && (now - st.mtimeMs > 2 * 3600 * 1000)) {
                    fs.unlink(fp, function() {});
                }
            });
        });
    });
}, 60 * 60 * 1000);

const PORT = process.env.PORT || 3000;

server.listen(PORT, '0.0.0.0', function() {
    console.log('🚀 ЕДИНЫЙ СЕРВЕР МСБ-55115 ЗАПУЩЕН НА ПОРТУ ' + PORT + ' | СБОРКА: ' + SERVER_BOOT_TIME);
});
server.timeout = 0;
server.keepAliveTimeout = 65000;
server.headersTimeout = 70000;

