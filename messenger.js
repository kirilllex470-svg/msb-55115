var chatUser = null;
var currentPartner = null;
var currentRoomId = null;
var isCurrentGroup = false;
var friendsList = new Array();
var friendRequests = new Array();
var updateInterval = null;
var lastMessagesCount = -1;
var renderedMsgIds = new Set();
var audioRecorder = null;
var videoRecorder = null;
var audioChunks = new Array();
var videoChunks = new Array();
var videoStreamRef = null;

var activeMessageId = null;
var activeMessageText = null;
var activeMessageType = null;
var activeMessageOriginalSender = null;

var quotedMessageId = null;
var quotedMessageText = null;
var quotedMessageSender = null;

var msgImageZoom = 1;
var currentGifCategory = 'military';

var msbOutboxQueue = new Array();
var msbIsFlushing = false;
var isFetchingMessages = false;
var isFetchingFriends = false;
var lastFriendsRenderSig = '';
var lastRequestsRenderSig = '';
var avatarLocalMem = {};
var avatarFetchingSet = {};

var MSB_UI_SVGS = {
    phone: '<svg class="msb-svg-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    video: '<svg class="msb-svg-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
    trash: '<svg class="msb-svg-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    mic: '<svg class="msb-svg-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
    send: '<svg class="msb-svg-ico" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
    smile: '<svg class="msb-svg-ico" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>',
    plus: '<svg class="msb-svg-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    close: '<svg class="msb-svg-ico" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    clip: '<svg class="msb-svg-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
    user: '<svg class="msb-svg-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    palette: '<svg class="msb-svg-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
    play: '<svg class="msb-svg-ico" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    pause: '<svg class="msb-svg-ico" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',
    camFlip: '<svg class="msb-svg-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7h-3l-2-2H9L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M15 13a3 3 0 1 1-2.83-2.99"/><polyline points="15 8 15 11 12 11"/></svg>'
};

try {
    var savedAvMap = localStorage.getItem('msb_avatars_map_v1');
    if (savedAvMap) avatarLocalMem = JSON.parse(savedAvMap) || {};
} catch (e) { avatarLocalMem = {}; }

var msbIdleStorageTimers = {};
function scheduleNonBlockingStorageSet(key, valueObj) {
    if (msbIdleStorageTimers[key]) clearTimeout(msbIdleStorageTimers[key]);
    msbIdleStorageTimers[key] = setTimeout(function() {
        delete msbIdleStorageTimers[key];
        var writer = function() {
            try {
                var str = (typeof valueObj === 'string') ? valueObj : JSON.stringify(valueObj);
                localStorage.setItem(key, str);
            } catch (e) {}
        };
        if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(writer, { timeout: 1200 });
        } else {
            setTimeout(writer, 16);
        }
    }, 350);
}

function saveAvatarToLocalMem(userKey, hashStr, dataUrl) {
    if (!userKey || !dataUrl) return;
    var k = String(userKey).trim().toLowerCase();
    avatarLocalMem[k] = { h: hashStr || String(dataUrl.length), d: dataUrl };
    scheduleNonBlockingStorageSet('msb_avatars_map_v1', avatarLocalMem);
}

function getCachedUserAvatar(userKey, expectedHash) {
    if (!userKey) return '';
    var k = String(userKey).trim().toLowerCase();
    var entry = avatarLocalMem[k];
    if (entry && entry.d) {
        if (!expectedHash || entry.h === expectedHash) return entry.d;
    }
    if (expectedHash && !avatarFetchingSet[k]) {
        avatarFetchingSet[k] = true;
        fetch('/api/user/avatar?user=' + encodeURIComponent(k) + '&t=' + Date.now())
            .then(function(r) { return r.json(); })
            .then(function(d) {
                delete avatarFetchingSet[k];
                if (d && d.avatar) {
                    saveAvatarToLocalMem(k, String(d.avatar.length), d.avatar);
                    lastFriendsRenderSig = '';
                    renderFriends();
                    if (currentPartner && currentPartner.toLowerCase() === k) {
                        renderAvatarElement(document.getElementById('partner-avatar'), currentPartner, d.avatar);
                    }
                    if (Array.isArray(window._msbLastSystemUsers)) {
                        filterSystemDirectoryList();
                    }
                }
            })
            .catch(function() { delete avatarFetchingSet[k]; });
    }
    return entry ? entry.d : '';
}

try {
    var savedTextQ = localStorage.getItem('msb_edge_q');
    if (savedTextQ) {
        var parsedQ = JSON.parse(savedTextQ);
        if (Array.isArray(parsedQ)) msbOutboxQueue = parsedQ;
    }
} catch (e) {
    msbOutboxQueue = new Array();
}
function getMessagesDiv() {
    return document.getElementById('messages');
}

function getActiveChatIdentity() {
    var cs = (typeof currentCallsign !== 'undefined' && currentCallsign)
        ? currentCallsign
        : (localStorage.getItem('journal_callsign') || localStorage.getItem('chat_username') || '');
    cs = String(cs || '').trim();
    var units = [
        'шр', 'рота-1', 'рота-2', 'рота-3',
        '222', 'обоз', 'разведка', 'мин.бат', 'связь', 'бпла', 'мед.пункт', 'огнеметка',
        'школа-154', 'гость', 'просмотр'
    ];
    if (units.includes(cs.toLowerCase())) return null;
    if (cs.toLowerCase() === 'админ') return 'муравей';
    return cs || null;
}

function makeDirectRoomId(u1, u2) {
    var n1 = String(u1 || '').trim().toLowerCase();
    var n2 = String(u2 || '').trim().toLowerCase();
    if (n1 === 'админ' || n1 === 'администратирование') n1 = 'муравей';
    if (n2 === 'админ' || n2 === 'администратирование') n2 = 'муравей';
    var sorted = Array.of(n1, n2).sort();
    var pair = sorted.join(',');
    return pair + '_' + pair;
}


function escapeEdgeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

var MSB_OUTBOX_IDB_NAME = 'msb55115_outbox_db';
var MSB_OUTBOX_STORE = 'pending_msgs';
var msbOutboxIdbLoaded = false;

function openMsbOutboxIDB() {
    return new Promise(function(resolve) {
        if (!window.indexedDB) return resolve(null);
        try {
            var req = indexedDB.open(MSB_OUTBOX_IDB_NAME, 1);
            req.onupgradeneeded = function(e) {
                var db = e.target.result;
                if (!db.objectStoreNames.contains(MSB_OUTBOX_STORE)) {
                    db.createObjectStore(MSB_OUTBOX_STORE, { keyPath: 'lid' });
                }
            };
            req.onsuccess = function(e) { resolve(e.target.result); };
            req.onerror = function() { resolve(null); };
        } catch (e) { resolve(null); }
    });
}

function saveOutboxItemToIDB(item) {
    if (!item || !item.lid) return Promise.resolve();
    var storeItem = function(bufferData, mimeStr) {
        return openMsbOutboxIDB().then(function(db) {
            if (!db) return;
            try {
                var clean = Object.assign({}, item);
                delete clean._inFlight;
                delete clean._wsFallbackTimer;
                if (bufferData) {
                    clean.blobBuffer = bufferData;
                    clean.blobMime = mimeStr || 'audio/webm';
                    delete clean.blob;
                }
                var tx = db.transaction(MSB_OUTBOX_STORE, 'readwrite');
                tx.objectStore(MSB_OUTBOX_STORE).put(clean);
            } catch (e) {}
        });
    };

    if (item.blob && item.blob.size > 0) {
        var mime = (item.blob.type || 'audio/webm').split(';')[0];
        return new Promise(function(resolve) {
            try {
                var fr = new FileReader();
                fr.onload = function() {
                    storeItem(fr.result, mime).then(resolve);
                };
                fr.onerror = function() {
                    storeItem(null, mime).then(resolve);
                };
                fr.readAsArrayBuffer(item.blob);
            } catch (e) {
                storeItem(null, mime).then(resolve);
            }
        });
    }
    return storeItem(null, '');
}


function removeOutboxItemFromIDB(lid) {
    if (!lid) return;
    openMsbOutboxIDB().then(function(db) {
        if (!db) return;
        try {
            var tx = db.transaction(MSB_OUTBOX_STORE, 'readwrite');
            tx.objectStore(MSB_OUTBOX_STORE).delete(lid);
        } catch (e) {}
    });
}

function restoreFullOutboxFromIDB(onDone) {
    openMsbOutboxIDB().then(function(db) {
        if (!db) {
            msbOutboxIdbLoaded = true;
            if (typeof onDone === 'function') onDone();
            return;
        }
        try {
            var tx = db.transaction(MSB_OUTBOX_STORE, 'readonly');
            var req = tx.objectStore(MSB_OUTBOX_STORE).getAll();
            req.onsuccess = function() {
                msbOutboxIdbLoaded = true;
                var rows = Array.isArray(req.result) ? req.result : [];
                var idbLids = new Set();
                var added = false;

                rows.forEach(function(r) {
                    if (!r || !r.lid) return;
                    idbLids.add(r.lid);
                    if (r.blobBuffer && !r.blob) {
                        try {
                            r.blob = new Blob([r.blobBuffer], { type: r.blobMime || 'application/octet-stream' });
                            delete r.blobBuffer;
                        } catch (e) {}
                    }
                    var existing = msbOutboxQueue.find(function(x) { return x && x.lid === r.lid; });
                    if (!existing) {
                        r._inFlight = 0;
                        msbOutboxQueue.push(r);
                        added = true;
                    } else if (!existing.blob && r.blob) {
                        existing.blob = r.blob;
                        added = true;
                    }
                });

                // Удаляем осиротевшие медиа ТОЛЬКО если им больше 30 секунд (чтобы не стереть свежезаписанное голосовое во время записи в IDB)
                var nowMs = Date.now();
                msbOutboxQueue = msbOutboxQueue.filter(function(q) {
                    if (!q || !q.lid) return false;
                    var isMediaType = (q.type === 'audio' || q.type === 'video' || q.type === 'file');
                    var ageMs = nowMs - Number(q.ts || nowMs);
                    if (isMediaType && (!q.blob || !q.blob.size) && !idbLids.has(q.lid) && ageMs > 30000) {
                        removePendingBackupRecord(q.lid);
                        return false;
                    }
                    return true;
                });

                saveTextOutboxToStorage();
                renderPendingBubbles();
                if (currentRoomId) {
                    var mDivNow = getMessagesDiv();
                    if (mDivNow && mDivNow.querySelectorAll('.message-row').length === 0) {
                        renderPendingBubbles();
                    }
                }
                if (added || msbOutboxQueue.length > 0) flushOutboxQueue();
                if (typeof onDone === 'function') onDone();
            };
            req.onerror = function() {
                msbOutboxIdbLoaded = true;
                if (typeof onDone === 'function') onDone();
            };
        } catch (e) {
            msbOutboxIdbLoaded = true;
            if (typeof onDone === 'function') onDone();
        }
    });
}

setTimeout(restoreFullOutboxFromIDB, 150);

function saveTextOutboxToStorage() {

    try {
        var withoutBlobs = msbOutboxQueue.filter(function(item) {
            return item && !item.blob;
        }).map(function(it) {
            var copy = Object.assign({}, it);
            delete copy._inFlight;
            return copy;
        });
        localStorage.setItem('msb_edge_q', JSON.stringify(withoutBlobs));
    } catch (e) {}
}
var partnerLastSeenCache = '';
var activeRoomTypers = {};
var myLastTypingSentAt = 0;
var stopTypingDebounce = null;

function ensureMessengerWeakBannerEl() {
    var chatArea = document.querySelector('#messenger-modal .chat-area');
    if (!chatArea) return null;
    var banner = document.getElementById('msb-chat-weak-banner');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'msb-chat-weak-banner';
        banner.innerHTML = (typeof window.getMsbWeakPhraseHTML === 'function')
            ? window.getMsbWeakPhraseHTML()
            : '📡 (ищем сеть, закрытый протокол <span class="msb-jumping-word">МСБ55115</span>, обновляемся... ждите)';
        var mDiv = getMessagesDiv();
        if (mDiv) {
            chatArea.insertBefore(banner, mDiv);
        } else {
            chatArea.appendChild(banner);
        }
    }
    return banner;
}

var msbWeakBannerTimer = null;

function syncMessengerWeakBanner(isWeak) {
    var banner = ensureMessengerWeakBannerEl();
    if (!banner) return;

    if (!isWeak) {
        if (msbWeakBannerTimer) {
            clearTimeout(msbWeakBannerTimer);
            msbWeakBannerTimer = null;
        }
        if (banner.style.display === 'flex') {
            banner.classList.add('is-reconnected');
            banner.innerHTML = '✅ Связь восстановлена';
            setTimeout(function() {
                banner.style.display = 'none';
                banner.classList.remove('is-reconnected');
            }, 1500);
        }
        return;
    }

    if (banner.style.display === 'flex' || msbWeakBannerTimer) return;

    msbWeakBannerTimer = setTimeout(function() {
        msbWeakBannerTimer = null;
        if (window.msbIsWeakNetwork || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
            var b = ensureMessengerWeakBannerEl();
            if (b) {
                b.classList.remove('is-reconnected');
                b.innerHTML = (typeof window.getMsbWeakPhraseHTML === 'function')
                    ? window.getMsbWeakPhraseHTML()
                    : '⏳ Ожидание сети...';
                b.style.display = 'flex';
            }
        }
    }, 3500);
}

window.syncMessengerWeakBanner = syncMessengerWeakBanner;

function showNetworkErrorBanner() {
    syncMessengerWeakBanner(true);
}

function clearNetworkErrorBanner() {
    window.msbIsWeakNetwork = false;
    syncMessengerWeakBanner(false);
}
var activeUserTypers = {};

function normalizeRoomKey(r) {
    return String(r || '').trim().toLowerCase();
}

function isSameDirectOrRoom(roomA, roomB) {
    var a = normalizeRoomKey(roomA);
    var b = normalizeRoomKey(roomB);
    if (!a || !b) return false;
    if (a === b) return true;
    var baseA = a.split('_')[0];
    var baseB = b.split('_')[0];
    return Boolean(baseA && baseB && baseA === baseB);
}

var typingCleanupTimers = {};


function getActiveTypersForRoom(roomId, partnerName) {
    var result = new Array();
    var now = Date.now();
    var me = String(getActiveChatIdentity() || '').trim().toLowerCase();

    if (roomId && activeRoomTypers[roomId]) {
        Object.keys(activeRoomTypers[roomId]).forEach(function(u) {
            if (now - activeRoomTypers[roomId][u] < 5000) {
                if (u.toLowerCase() !== me && !result.includes(u)) result.push(u);
            } else {
                delete activeRoomTypers[roomId][u];
            }
        });
    }

    Object.keys(activeRoomTypers).forEach(function(rKey) {
        if (isSameDirectOrRoom(rKey, roomId)) {
            Object.keys(activeRoomTypers[rKey]).forEach(function(u) {
                if (now - activeRoomTypers[rKey][u] < 5000) {
                    if (u.toLowerCase() !== me && !result.includes(u)) result.push(u);
                } else {
                    delete activeRoomTypers[rKey][u];
                }
            });
        }
    });

    if (partnerName) {
        var pLow = String(partnerName).trim().toLowerCase();
        Object.keys(activeUserTypers).forEach(function(u) {
            var info = activeUserTypers[u];
            if (info && (now - info.ts < 5000)) {
                if (u.toLowerCase() === pLow) {
                    if (!result.includes(u)) result.push(u);
                }
            } else {
                delete activeUserTypers[u];
            }
        });
    }

    return result;
}

var RU_SHORT_MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'нояб', 'дек'];

function parseMsbRuDateTime(str) {
    var m = String(str || '').trim().match(/^(\d{2})\.(\d{2})\.(\d{4})(?:\s+(\d{2}):(\d{2}))?/);
    if (!m) return null;
    var day = parseInt(m[1], 10);
    var month = parseInt(m[2], 10) - 1;
    var year = parseInt(m[3], 10);
    var hour = m[4] ? parseInt(m[4], 10) : 0;
    var minute = m[5] ? parseInt(m[5], 10) : 0;
    var dt = new Date(year, month, day, hour, minute, 0);
    return isNaN(dt.getTime()) ? null : dt;
}


// Формат времени для списка друзей как в MAX: сегодня -> "14:25", вчера -> "вчера", позавчера/раньше -> "28 нояб"
function formatFriendListTimeMax(rawStr) {
    var s = String(rawStr || '').trim();
    if (!s) return '';
    var dt = parseMsbRuDateTime(s);
    if (!dt || isNaN(dt.getTime())) {
        var onlyTime = s.match(/(\d{2}:\d{2})/);
        return onlyTime ? onlyTime[1] : s;
    }
    var now = new Date();
    var todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var msgDayStart = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
    var diffDays = Math.round((todayStart - msgDayStart) / 86400000);

    var hh = String(dt.getHours()).padStart(2, '0');
    var mm = String(dt.getMinutes()).padStart(2, '0');
    if (diffDays <= 0) return hh + ':' + mm;
    if (diffDays === 1) return 'вчера';
    return dt.getDate() + ' ' + RU_SHORT_MONTHS[dt.getMonth()];
}

// Формат статуса "был(а)" в шапке чата как в MAX: минуты, сегодня в HH:MM, вчера, недавно (1-6 дней), давно (7+ дней)
function formatPartnerLastSeenMax(rawStr) {
    var s = String(rawStr || '').trim();
    if (!s) return 'был(а) недавно';
    var dt = parseMsbRuDateTime(s);
    if (!dt || isNaN(dt.getTime())) return 'был(а) ' + s;

    var now = new Date();
    var diffMs = now.getTime() - dt.getTime();
    var diffMin = Math.floor(diffMs / 60000);

    if (diffMin < 1) return 'был(а) только что';
    if (diffMin < 60) return 'был(а) ' + diffMin + ' мин. назад';

    var todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var seenDayStart = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
    var diffDays = Math.round((todayStart - seenDayStart) / 86400000);

    var hh = String(dt.getHours()).padStart(2, '0');
    var mm = String(dt.getMinutes()).padStart(2, '0');

    if (diffDays <= 0) return 'был(а) сегодня в ' + hh + ':' + mm;
    if (diffDays === 1) return 'был(а) недавно';
    if (diffDays < 7) return 'был(а) недавно';
    return 'был(а) давно';
}

function renderPartnerPresenceHeader(partnerOnline, partnerLastSeen, typingUsersList) {
    var stEl = document.getElementById('chat-status');
    if (!stEl || !currentRoomId) return;
    stEl.style.display = 'block';

    var typers = Array.isArray(typingUsersList) ? typingUsersList.slice() : new Array();
    getActiveTypersForRoom(currentRoomId, isCurrentGroup ? '' : currentPartner).forEach(function(u) {
        if (!typers.includes(u)) typers.push(u);
    });

    var nextText = '';
    var nextColor = '#94a3b8';
    var isTypingNow = typers.length > 0;

    if (isTypingNow) {
        nextColor = '#4ade80';
        nextText = isCurrentGroup
            ? ('✍️ ' + typers.join(', ') + ' набирает сообщение...')
            : '✍️ набирает сообщение...';
    } else if (isCurrentGroup) {
        nextText = '👥 конференция';
        nextColor = '#38bdf8';
    } else if (partnerOnline) {
        nextText = '🟢 в сети';
        nextColor = '#4ade80';
    } else {
        var seenText = partnerLastSeen || partnerLastSeenCache || '';
        nextText = formatPartnerLastSeenMax(seenText);
        nextColor = '#94a3b8';
    }

    if (stEl.textContent !== nextText) stEl.textContent = nextText;
    stEl.style.color = nextColor;
    stEl.style.fontWeight = isTypingNow ? 'bold' : 'normal';
    stEl.classList.toggle('msb-typing-active', isTypingNow);
}


window.handlePresenceUpdateWS = function(msg) {
    if (!msg || !msg.user) return;
    var uLow = String(msg.user).trim().toLowerCase();
    var isOnline = Boolean(msg.online);
    var seenStr = msg.lastSeen || '';
    var updated = false;

    friendsList.forEach(function(f) {
        if (!f.isGroup && String(f.name || '').trim().toLowerCase() === uLow) {
            f.online = isOnline;
            if (seenStr) f.lastSeen = seenStr;
            updated = true;
        }
    });

    if (typeof myMessengerFriends !== 'undefined' && Array.isArray(myMessengerFriends)) {
        myMessengerFriends.forEach(function(f) {
            if (!f.isGroup && String(f.name || '').trim().toLowerCase() === uLow) {
                f.online = isOnline;
                if (seenStr) f.lastSeen = seenStr;
            }
        });
    }

    lastFriendsRenderSig = '';
    if (updated) {
        renderFriends();
        if (typeof populateTargetSelect === 'function') populateTargetSelect();
    }

    if (currentRoomId && !isCurrentGroup && currentPartner && currentPartner.trim().toLowerCase() === uLow) {
        if (seenStr) partnerLastSeenCache = seenStr;
        renderPartnerPresenceHeader(isOnline, partnerLastSeenCache, null);
    }
};

window.handleIncomingTypingWS = function(msg) {
    if (!msg || !msg.user) return;
    var me = String(getActiveChatIdentity() || '').trim().toLowerCase();
    var senderLow = String(msg.user).trim().toLowerCase();
    if (!senderLow || senderLow === me) return;

    friendsList.forEach(function(f) {
        if (!f.isGroup && String(f.name || '').trim().toLowerCase() === senderLow) {
            f.online = true;
        }
    });

    var roomKey = msg.room || makeDirectRoomId(me, msg.user);

    if (!activeRoomTypers[roomKey]) activeRoomTypers[roomKey] = {};

    if (typingCleanupTimers[senderLow]) {
        clearTimeout(typingCleanupTimers[senderLow]);
        delete typingCleanupTimers[senderLow];
    }

    if (msg.typing) {
        activeRoomTypers[roomKey][msg.user] = Date.now();
        activeUserTypers[msg.user] = { room: roomKey, ts: Date.now() };
    } else {
        delete activeRoomTypers[roomKey][msg.user];
        delete activeUserTypers[msg.user];
        Object.keys(activeRoomTypers).forEach(function(rk) {
            if (activeRoomTypers[rk][msg.user]) delete activeRoomTypers[rk][msg.user];
        });
    }

    lastFriendsRenderSig = '';
    renderFriends();

    if (currentRoomId && (isSameDirectOrRoom(currentRoomId, roomKey) || (!isCurrentGroup && currentPartner && currentPartner.toLowerCase() === senderLow))) {
        var fObj = friendsList.find(function(f) {
            return !f.isGroup && currentPartner && f.name.toLowerCase() === currentPartner.toLowerCase();
        });
        renderPartnerPresenceHeader(fObj ? fObj.online : true, partnerLastSeenCache, null);
    }

    if (msg.typing) {
        typingCleanupTimers[senderLow] = setTimeout(function() {
            delete activeUserTypers[msg.user];
            Object.keys(activeRoomTypers).forEach(function(rk) {
                if (activeRoomTypers[rk][msg.user]) delete activeRoomTypers[rk][msg.user];
            });
            lastFriendsRenderSig = '';
            renderFriends();
            if (currentRoomId && (isSameDirectOrRoom(currentRoomId, roomKey) || (!isCurrentGroup && currentPartner && currentPartner.toLowerCase() === senderLow))) {
                var fObj2 = friendsList.find(function(f) {
                    return !f.isGroup && currentPartner && f.name.toLowerCase() === currentPartner.toLowerCase();
                });
                renderPartnerPresenceHeader(fObj2 ? fObj2.online : false, partnerLastSeenCache, null);
            }
        }, 5100);
    }
};


function notifyServerTyping(isTyping) {
    var me = getActiveChatIdentity();
    if (!me || !currentRoomId) return;
    var now = Date.now();
    if (isTyping && myLastTypingSentAt > 0 && (now - myLastTypingSentAt < 1200)) return;
    myLastTypingSentAt = isTyping ? now : 0;


    var payload = {
        type: 'chat_typing',
        user: me,
        to: !isCurrentGroup ? currentPartner : '',
        room: currentRoomId,
        typing: Boolean(isTyping)
    };

    if (typeof ws !== 'undefined' && ws && ws.readyState === WebSocket.OPEN) {
        try {
            ws.send(JSON.stringify(payload));
        } catch (e) {}
        return;
    }

    fetch('/api/typing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    }).catch(function() {});
}


window.handleIncomingChatWS = function(packet) {
    if (!packet) return;
    chatUser = getActiveChatIdentity();
    if (!chatUser) return;

    if (packet.type === 'room_history' && packet.room && Array.isArray(packet.messages)) {
        var rLow = String(packet.room).trim().toLowerCase();
        if (currentRoomId && String(currentRoomId).trim().toLowerCase() === rLow) {
            var mDivH = getMessagesDiv();
            var modalH = document.getElementById('messenger-modal');
            var isOpenH = modalH && modalH.style.display === 'flex';
            if (mDivH) applyMessagesToDOM(mDivH, packet.messages, isOpenH);
        }
        return;
    }


    if (packet.type === 'avatar_updated' && packet.user) {
        delete avatarLocalMem[String(packet.user).toLowerCase()];
        getCachedUserAvatar(packet.user, 'force_' + Date.now());
        return;
    }

    if (packet.type === 'chat_msg_deleted' && packet.room && packet.messageId) {
        try {
            var rawC = localStorage.getItem('msb_cache_room_' + packet.room);
            if (rawC) {
                var arrC = JSON.parse(rawC).filter(function(m) {
                    return m.id !== packet.messageId;
                });
                localStorage.setItem(
                    'msb_cache_room_' + packet.room,
                    JSON.stringify(arrC)
                );
            }
        } catch (e) {}
        if (currentRoomId === packet.room) {
            var selDel = '.message-row[data-msg-id="' + packet.messageId + '"]';
            var rowDel = document.querySelector(selDel);
            if (rowDel) rowDel.remove();
            renderedMsgIds.delete(packet.messageId);
        }
        loadFriendsAndRequests(true);
        return;
    }

    if (packet.type === 'chat_msg_edited' && packet.room && packet.messageId) {
        try {
            var rawE = localStorage.getItem('msb_cache_room_' + packet.room);
            if (rawE) {
                var arrE = JSON.parse(rawE);
                arrE.forEach(function(m) {
                    if (m.id === packet.messageId) {
                        m.text = packet.text;
                        m.edited = true;
                    }
                });
                localStorage.setItem(
                    'msb_cache_room_' + packet.room,
                    JSON.stringify(arrE)
                );
            }
        } catch (e) {}
        if (currentRoomId === packet.room) {
            var selEd = '.message-row[data-msg-id="' + packet.messageId + '"]';
            var rowEd = document.querySelector(selEd);
            if (rowEd) {
                rowEd.setAttribute('data-raw-text', String(packet.text || ''));
                var txtEl = rowEd.querySelector('.msg-text');
                if (txtEl) txtEl.innerHTML = renderMessageTextWithLiveEmojis(packet.text);

                var timeEl = rowEd.querySelector('.msg-time');

                if (timeEl && timeEl.textContent.indexOf('изм.') === -1) {
                    var badge = '<span class="msg-edited-tag">(изм.)</span>';
                    timeEl.insertAdjacentHTML('afterbegin', badge);
                }
            }
        }
        return;
    }


    if (packet.type === 'chat_room_read' && packet.room) {
        var rReadKey = String(packet.room).trim().toLowerCase();
        if (String(packet.reader || '').toLowerCase() !== chatUser.toLowerCase()) {
            loadRoomMessagesFromPhone(rReadKey).then(function(arr) {
                var changed = false;
                arr.forEach(function(m) {
                    if (m && String(m.sender || '').toLowerCase() === chatUser.toLowerCase() && !m.read) {
                        m.read = true;
                        changed = true;
                    }
                });
                if (changed) saveRoomMessagesToPhone(rReadKey, arr);
            });
            if (currentRoomId && String(currentRoomId).trim().toLowerCase() === rReadKey) {
                var mDivR = getMessagesDiv();
                if (mDivR) {
                    mDivR.querySelectorAll('.message-row.my-msg .msg-check').forEach(function(chk) {
                        chk.textContent = '✓✓';
                        chk.style.color = '#38bdf8';
                        chk.style.fontWeight = '900';
                        chk.title = 'Прочитано';
                    });
                }
            }
        }
        return;
    }

     if (packet.type === 'chat_new_msg' && packet.room && packet.msg) {
        var msg = packet.msg;
        if (msg.sender) {
            var senderClean = String(msg.sender).trim().toLowerCase();
            var isMsgFromMe = senderClean === chatUser.toLowerCase();
            friendsList.forEach(function(f) {
                if (!f.isGroup && String(f.name || '').trim().toLowerCase() === senderClean) {
                    f.online = true;
                }
            });
            delete activeUserTypers[msg.sender];

            Object.keys(activeRoomTypers).forEach(function(rk) {
                if (activeRoomTypers[rk][msg.sender]) delete activeRoomTypers[rk][msg.sender];
            });
            lastFriendsRenderSig = '';
            renderFriends();
            if (!isMsgFromMe && currentRoomId && isSameDirectOrRoom(currentRoomId, packet.room)) {
                renderPartnerPresenceHeader(true, partnerLastSeenCache, null);
            }
        }

        try {

            var rawRoom = localStorage.getItem('msb_cache_room_' + packet.room);
            var listRoom = rawRoom ? JSON.parse(rawRoom) : [];
            if (!listRoom.some(function(x) { return x.id === msg.id; })) {
                listRoom.push(msg);
                if (listRoom.length > 150) listRoom.shift();
                scheduleNonBlockingStorageSet('msb_cache_room_' + packet.room, listRoom);
            }
        } catch (e) {}

        var modal = document.getElementById('messenger-modal');
        var isModalOpen = modal && modal.style.display === 'flex';

        if (currentRoomId === packet.room) {
            var mDiv = getMessagesDiv();
            if (mDiv && !renderedMsgIds.has(msg.id)) {
                var ph = mDiv.querySelector('.chat-placeholder');
                if (ph) ph.remove();
                var isMy = String(msg.sender || '').trim().toLowerCase() === chatUser.toLowerCase();
                var checkIcon = isMy
                    ? ' <span class="msg-check" style="color:rgba(255,255,255,0.6);font-weight:bold;margin-left:5px;font-size:13px;" title="Доставлено">✓</span>'
                    : '';
                renderedMsgIds.add(msg.id);
                renderSingleRow(mDiv, msg, isMy, checkIcon);
                renderPendingBubbles();
                mDiv.scrollTop = mDiv.scrollHeight;
                if (!isMy && isModalOpen && document.visibilityState === 'visible') {
                    markChatAsRead(currentRoomId);
                }
            }
        }

        var isFromOther = String(msg.sender || '').trim().toLowerCase() !== chatUser.toLowerCase();
        var isWinFocused = (document.visibilityState === 'visible') && (typeof document.hasFocus !== 'function' || document.hasFocus());
        var isWatchingThisChat = isModalOpen && (currentRoomId === packet.room) && isWinFocused;

        if (isFromOther && !isWatchingThisChat) {
            if (typeof playSoundById === 'function' && !window.MsbNative) {
                playSoundById('nice1', true);
            }
            if (window.MsbDesktop && typeof window.MsbDesktop.notify === 'function') {
                var previewTxt = msg.type === 'audio' ? '🎙️ Голосовое сообщение' :
                                 msg.type === 'video' ? '🎥 Видео-кружок' :
                                 msg.type === 'file'  ? '📎 Файл' :
                                 msg.type === 'gif'   ? '🎬 GIF' :
                                 msg.type === 'contact' ? '👤 Контакт' : (msg.text || 'Новое сообщение');
                window.MsbDesktop.notify('💬 ' + (msg.sender || 'МСБ-55115'), previewTxt, 'chat-' + msg.id);
            }
        }



        loadFriendsAndRequests(true);
    }
};

function ensureCleanMessengerTopbar() {
    var modal = document.getElementById('messenger-modal');
    if (!modal) return;

    Array.from(modal.children).forEach(function(child) {
        if (child.classList.contains('msg-ticker-wrap')) {
            child.style.display = 'none';
            return;
        }
        if (child.id === 'app-screen' || child.classList.contains('msb-clean-topbar')) {
            return;
        }
        var txt = child.textContent || '';
        if (txt.indexOf('В ЖУРНАЛ') !== -1 || txt.indexOf('МЕССЕНДЖЕР') !== -1) {
            child.style.display = 'none';
        }
    });


    if (document.getElementById('msb-unified-topbar')) return;

    var oldAv = document.getElementById('my-avatar');
    if (oldAv) oldAv.id = 'my-avatar-legacy';
    var oldName = document.getElementById('msg-my-name');
    if (oldName) oldName.id = 'msg-my-name-legacy';

    var topbar = document.createElement('div');
    topbar.id = 'msb-unified-topbar';
    topbar.className = 'msb-clean-topbar';
    topbar.innerHTML = [
        '<button type="button" id="msb-top-back-btn" class="msb-unified-back-btn" onclick="handleUnifiedMessengerBack()">',
        '<span class="back-arrow-icon">‹</span><span>‹</span>',
        '</button>',
        '<button type="button" id="msb-top-freq-btn" class="msb-top-freq-btn" style="display:none;" onclick="openFriendRequestsConfirmModal()" title="Входящая заявка в друзья">',
        '<span class="msb-freq-ico"><svg width="20" height="20" viewBox="0 0 32 32" fill="none"><circle cx="13" cy="10" r="4.5" stroke="#4ade80" stroke-width="2.4"/><path d="M5 25 C5 20 8.5 17.5 13 17.5 C17.5 17.5 21 20 21 25" stroke="#4ade80" stroke-width="2.4" stroke-linecap="round"/><line x1="25" y1="11" x2="25" y2="19" stroke="#86efac" stroke-width="2.6" stroke-linecap="round"/><line x1="21" y1="15" x2="29" y2="15" stroke="#86efac" stroke-width="2.6" stroke-linecap="round"/></svg></span>',
        '<span id="msb-top-freq-count" class="msb-freq-badge">1</span>',
        '</button>',
        '<button type="button" id="msb-top-update-btn" class="msb-top-update-btn" style="display:none;" onclick="applyPendingInterfaceUpdate()" title="Обновите интерфейс МСБ-55115">',
        '<span class="msb-upd-triangle"><svg width="21" height="21" viewBox="0 0 32 32" fill="none"><path d="M16 4 L27 23 H9" stroke="#facc15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 26 H5 L13.5 11" stroke="#fde047" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="12,3.5 16.5,4 15,8.5" stroke="#facc15" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><polyline points="20,23 23.5,26 20,29" stroke="#fde047" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>',
        '<span id="msb-top-update-count" class="msb-upd-badge">1</span>',
        '</button>',
        '<div id="msb-top-partner-bar" class="msb-top-partner-bar" style="display:none;"></div>',
        '<div id="msb-my-profile-pill" class="msb-owner-cutout-wrap" onclick="openAvatarInViewer(document.getElementById(\'my-avatar\'), chatUser)" title="Нажмите для увеличения фото">',
        '<div id="my-avatar" class="avatar msb-owner-big-avatar">МС</div>',
        '</div>'
    ].join('');


    modal.insertBefore(topbar, modal.firstChild);
    mountChatHeaderIntoTopbar();
    if (typeof window.syncTopUpdateBadgeUI === 'function') window.syncTopUpdateBadgeUI();
    syncTopFriendRequestsBadge();
    updateTopBackButtonVisibility();



}



function openUserProfileModal() {
    chatUser = getActiveChatIdentity();
    if (!chatUser) return;
    var modal = document.getElementById('msb-user-profile-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'msb-user-profile-modal';
        modal.className = 'custom-modal-overlay';
        modal.style.zIndex = '220000';
        modal.style.alignItems = 'flex-start';
        modal.style.overflowY = 'auto';
        modal.style.padding = '16px 12px 36px';
        modal.innerHTML = [
            '<div class="login-box msb-themed-card" style="max-width:350px; max-height:88vh; overflow-y:auto; margin:auto; -webkit-overflow-scrolling:touch;">',
            '<h3 class="msb-themed-title">👤 Профиль бойца</h3>',
            '<div id="profile-modal-avatar" class="avatar msb-themed-avatar" ',
            'style="width:76px;height:76px;border-radius:50%;margin:0 auto 10px;font-size:22px;" ',
            'onclick="openAvatarInViewer(this, chatUser)"></div>',
            '<div id="profile-modal-name" class="msb-themed-subname"></div>',
            '<input type="file" id="my-avatar-input" accept="image/*" style="display:none;" onchange="uploadMyAvatar(this)">',
            '<button type="button" class="msb-themed-btn" style="margin-bottom:10px;" ',
            'onclick="var inp=document.getElementById(\'my-avatar-input\'); if(inp){ inp.value=\'\'; inp.click(); }">',
            '📷 Поменять аватарку/фото',
            '</button>',
            '<button type="button" class="msb-themed-btn" style="margin-bottom:10px;" ',
            'onclick="closeUserProfileModal(); openPinSetupModal();">',
            '🔐 Установить 4-значный ПИН-код',
            '</button>',
            '<div id="msb-biometric-switch-row" class="msb-vis-switch-row" style="margin-top:0; margin-bottom:10px;">',
            '<div class="msb-vis-switch-info">',
            '<span class="msb-vis-title">👆 Вход по отпечатку пальца</span>',
            '<span id="msb-biometric-sub" class="msb-vis-sub">Быстрая разблокировка</span>',
            '</div>',
            '<label class="msb-toggle-switch">',
            '<input type="checkbox" id="msb-profile-bio-chk" onchange="toggleMyBiometricLogin(this.checked)">',
            '<span class="msb-toggle-slider"></span>',
            '</label>',
            '</div>',
            '<div id="msb-admin-applink-box" style="display:none; width:100%; margin-bottom:12px; padding:10px; border-radius:12px; background:rgba(0,0,0,0.28); border:1px dashed var(--accent, #22c55e); box-sizing:border-box;">',
            '<div style="font-size:12px; font-weight:800; color:#facc15; margin-bottom:6px; text-align:left;">🔗 Актуальная ссылка на приложение (для всех):</div>',
            '<input type="url" id="msb-admin-applink-input" placeholder="https://yandex.ru..." style="width:100%; margin-bottom:8px; box-sizing:border-box;">',
            '<button type="button" class="msb-share-app-themed-btn" style="margin:0; padding:10px;" onclick="saveMsbAdminAppLink()">📡 Сохранить как новую версию и передать всем</button>',
            '<div style="font-size:11px; color:#94a3b8; margin-top:6px; text-align:left;">После скачивания у бойцов будет писаться «Актуальная версия», пока вы не сохраните новую ссылку.</div>',
            '</div>',
            '<button type="button" id="msb-profile-update-app-btn" class="msb-share-app-themed-btn" style="margin-bottom:10px;" ',
            'onclick="openMsbAppUpdateLink()">',
            '🔄 Обновить приложение',
            '</button>',
            '<button type="button" id="msb-admin-clear-chats-btn" class="msb-themed-btn" ',
            'style="display:none; margin-bottom:10px; background:linear-gradient(135deg,#991b1b,#450a0a)!important; border-color:#ef4444!important;" ',
            'onclick="adminClearAllChatsEverywhere()">',
            '🗑️ Очистить ВСЕ чаты у всех',
            '</button>',
            '<input type="file" id="msb-admin-apk-input" accept=".apk,application/vnd.android.package-archive" ',
            'style="display:none;" onchange="adminUploadApkForAll(this)">',
            '<div id="msb-admin-apk-status" style="display:none; font-size:12px; color:#facc15; font-weight:bold; margin-bottom:8px;"></div>',
            '<div class="msb-vis-switch-row" style="margin-top:4px; margin-bottom:10px;">',
            '<div class="msb-vis-switch-info">',
            '<span class="msb-vis-title">👁️ Виден в «Кто в системе»</span>',
            '<span id="msb-vis-sub" class="msb-vis-sub">Видно всем бойцам</span>',
            '</div>',
            '<label class="msb-toggle-switch">',
            '<input type="checkbox" id="msb-profile-vis-chk" checked onchange="toggleMyDirectoryVisibility(this.checked)">',
            '<span class="msb-toggle-slider"></span>',
            '</label>',
            '</div>',
            '<button type="button" class="viewer-btn" style="margin-bottom:10px;" onclick="closeUserProfileModal()">',
            'Закрыть',
            '</button>',
            '<button type="button" class="msb-themed-btn" ',
            'style="background:linear-gradient(135deg,#dc2626,#7f1d1d)!important; border-color:#f87171!important;" ',
            'onclick="closeUserProfileModal(); if(typeof logoutUser===\'function\') logoutUser();">',
            '🚪 ВЫЙТИ ИЗ АККАУНТА',
            '</button>',
            '</div>'
        ].join('');



        modal.onclick = function(e) {
            if (e.target === modal) closeUserProfileModal();
        };
        document.body.appendChild(modal);
    }

    var isAdm = (typeof currentUser !== 'undefined' && typeof ADMIN_NAME !== 'undefined' && currentUser === ADMIN_NAME) ||
                (String(chatUser).toLowerCase() === 'муравей');
    var admBtn = document.getElementById('msb-admin-upload-apk-btn');
    if (admBtn) admBtn.style.display = isAdm ? 'block' : 'none';
    var clrBtn = document.getElementById('msb-admin-clear-chats-btn');
    if (clrBtn) clrBtn.style.display = isAdm ? 'block' : 'none';


    var visKey = 'msb_dir_visible_' + chatUser.toLowerCase();
    var isVisLocal = localStorage.getItem(visKey) !== '0';
    var visChk = document.getElementById('msb-profile-vis-chk');
    var visSub = document.getElementById('msb-vis-sub');
    if (visChk) visChk.checked = isVisLocal;
    if (visSub) visSub.textContent = isVisLocal ? 'Видно всем бойцам' : 'Скрыто из общего списка';

    document.getElementById('profile-modal-name').textContent = chatUser;
    var avBox = document.getElementById('profile-modal-avatar');
    renderAvatarElement(avBox, chatUser, getCachedUserAvatar(chatUser, ''));

    var isAdminProfile = (String(chatUser || '').trim().toLowerCase() === 'муравей') ||
        (typeof currentUser !== 'undefined' && currentUser === 'АДМИНИСТРАТИРОВАНИЕ');
    var adminLinkBox = document.getElementById('msb-admin-applink-box');
    if (adminLinkBox) {
        adminLinkBox.style.display = isAdminProfile ? 'block' : 'none';
    }
    if (typeof syncProfileAppUpdateBtnUI === 'function') {
        syncProfileAppUpdateBtnUI();
    }
    if (typeof syncProfileBiometricUI === 'function') {
        syncProfileBiometricUI();
    }
    if (typeof syncMsbActualAppLink === 'function') {
        syncMsbActualAppLink().then(function(actualUrl) {
            var inp = document.getElementById('msb-admin-applink-input');
            if (inp) inp.value = actualUrl || '';
        });
    }

    modal.style.display = 'flex';
}

function toggleMyDirectoryVisibility(isVisible) {
    chatUser = getActiveChatIdentity();
    if (!chatUser) return;
    localStorage.setItem('msb_dir_visible_' + chatUser.toLowerCase(), isVisible ? '1' : '0');
    var visSub = document.getElementById('msb-vis-sub');
    if (visSub) visSub.textContent = isVisible ? 'Видно всем бойцам' : 'Скрыто из общего списка';
    fetch('/api/user/visibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: chatUser, visible: Boolean(isVisible) })
    }).catch(function() {});
}
window.toggleMyDirectoryVisibility = toggleMyDirectoryVisibility;



function openWorkNewWindow() {
    closeUserProfileModal();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {

        document.activeElement.blur();
    }
    toggleTgEmojiDrawer(false);
    toggleMsbRadialToolbar(false);
    var workModal = document.getElementById('msb-work-window-modal');

    if (!workModal) {
        workModal = document.createElement('div');
        workModal.id = 'msb-work-window-modal';
        workModal.className = 'msb-work-fullscreen-modal';
        workModal.innerHTML = [
            '<div class="msb-work-window-header">',
            '<span style="font-weight:900; font-size:16px; color:#f8fafc;">📊 РАБОТА — МСБ-55115</span>',
            '<button type="button" class="msb-work-close-btn" onclick="closeWorkNewWindow()">✖ Закрыть</button>',
            '</div>',
            '<div id="msb-work-window-body" class="msb-work-window-body"></div>'
        ].join('');
        document.body.appendChild(workModal);
    }

    var bodySlot = document.getElementById('msb-work-window-body');
    var blocks = [
        document.getElementById('input-panel'),
        document.querySelector('.notifications-window'),
        document.getElementById('journal-table-section'),
        document.querySelector('.history-container')
    ];

    blocks.forEach(function(el) {
        if (el) {
            el.style.pointerEvents = 'auto';
        }
    });


    blocks.forEach(function(el) {
        if (el && el.parentElement !== bodySlot) {
            el.style.maxWidth = '1400px';
            el.style.margin = '0 auto 16px auto';
            bodySlot.appendChild(el);
        }
    });

    workModal.querySelectorAll('button').forEach(function(btn) {
        var oc = btn.getAttribute('onclick') || '';
        var tx = (btn.textContent || '').toUpperCase();
        if (oc.indexOf('logoutUser') !== -1 || btn.classList.contains('logout-btn') || tx.indexOf('ВЫЙТИ') !== -1) {
            btn.style.display = 'none';
        }
    });

    workModal.style.display = 'flex';
}

var msbOpenedWorkFromSpace = false;

function closeWorkNewWindow() {
    var workModal = document.getElementById('msb-work-window-modal');
    if (workModal) workModal.style.display = 'none';
    if (msbOpenedWorkFromSpace) {
        msbOpenedWorkFromSpace = false;
        openSystemDirectoryModal();
    }
}


window.openWorkNewWindow = openWorkNewWindow;
window.closeWorkNewWindow = closeWorkNewWindow;



var msbOpenedProfileFromSpace = false;

function closeUserProfileModal() {
    var m = document.getElementById('msb-user-profile-modal');
    if (m) m.style.display = 'none';
    if (msbOpenedProfileFromSpace) {
        msbOpenedProfileFromSpace = false;
        openSystemDirectoryModal();
    }
}

function landOnProfilePlanet() {
    msbOpenedProfileFromSpace = true;
    stopMatrixSymbolsRain();
    var m = document.getElementById('msb-system-directory-modal');
    if (m) m.style.display = 'none';
    openUserProfileModal();
}
window.landOnProfilePlanet = landOnProfilePlanet;
window.openUserProfileModal = openUserProfileModal;
window.closeUserProfileModal = closeUserProfileModal;

function adminClearAllChatsEverywhere() {
    if (!confirm('⚠️ ВНИМАНИЕ! Удалить ВСЕ сообщения во всех личных чатах и комнатах у ВСЕХ пользователей безвозвратно?')) return;
    if (typeof ws !== 'undefined' && ws && ws.readyState === WebSocket.OPEN) {
        try { ws.send(JSON.stringify({ type: 'clear_all_chats' })); } catch (e) {}
    }
    fetch('/api/admin/clear-all-chats', { method: 'POST' })
        .then(function() {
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
            closeUserProfileModal();
            alert('✅ Все сообщения и кэши чатов полностью очищены у всех пользователей!');
        })
        .catch(function() { alert('❌ Ошибка связи с сервером'); });
}
window.adminClearAllChatsEverywhere = adminClearAllChatsEverywhere;

async function adminUploadApkForAll(inputEl) {
    if (!inputEl || !inputEl.files || inputEl.files.length === 0) return;
    var file = inputEl.files[0];
    var statusEl = document.getElementById('msb-admin-apk-status');
    var btnEl = document.getElementById('msb-admin-upload-apk-btn');

    if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.style.color = '#facc15';
        statusEl.textContent = '⏳ Подготовка файла: ' + file.name + '...';
    }
    if (btnEl) btnEl.disabled = true;

    try {
        var chunkSize = 1024 * 1024;
        var totalChunks = Math.max(1, Math.ceil(file.size / chunkSize));
        var verCode = Math.floor(Date.now() / 1000);
        var verName = '1.0.' + new Date().toLocaleDateString('ru-RU');

        for (var idx = 0; idx < totalChunks; idx++) {
            var start = idx * chunkSize;
            var end = Math.min(file.size, start + chunkSize);
            var chunkBlob = file.slice(start, end);

            var pct = Math.round(((idx + 1) / totalChunks) * 100);
            if (statusEl) {
                statusEl.textContent = '📤 Загрузка APK на сервер: ' + pct + '% (' + (idx + 1) + '/' + totalChunks + ')';
            }

            var admToken = localStorage.getItem('msb_admin_token') || '';
            var res = await fetch('/api/app/upload-apk-chunk', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/octet-stream',
                    'x-msb-token': admToken,
                    'x-chunk-index': String(idx),
                    'x-total-chunks': String(totalChunks),
                    'x-version-code': String(verCode),
                    'x-version-name': encodeURIComponent(verName)
                },
                body: chunkBlob
            });

            if (!res.ok) {

                throw new Error('Ошибка сервера: HTTP ' + res.status);
            }
        }

        if (statusEl) {
            statusEl.style.color = '#4ade80';
            statusEl.textContent = '✅ APK успешно загружен для всех!';
        }
        alert('✅ Новый APK-файл успешно загружен на сервер и доступен для скачивания всем пользователям!');
    } catch (err) {
        if (statusEl) {
            statusEl.style.color = '#ef4444';
            statusEl.textContent = '❌ Ошибка: ' + (err && err.message ? err.message : 'сбой сети');
        }
        alert('❌ Не удалось загрузить APK: ' + (err && err.message ? err.message : 'ошибка связи'));
    } finally {
        inputEl.value = '';
        if (btnEl) btnEl.disabled = false;
    }
}
window.adminUploadApkForAll = adminUploadApkForAll;


function mountChatHeaderIntoTopbar() {
    var partnerBar = document.getElementById('msb-top-partner-bar');
    var origHeader = document.querySelector('#messenger-modal .chat-header');
    if (!partnerBar || !origHeader) return;

    var pAv = document.getElementById('partner-avatar');
    var uInfo = origHeader.querySelector('.user-info');
    if (pAv && pAv.parentElement !== partnerBar) {
        partnerBar.appendChild(pAv);
    }
    if (uInfo && uInfo.parentElement !== partnerBar) {
        partnerBar.appendChild(uInfo);
    }
    origHeader.style.display = 'none';
}

function updateTopBackButtonVisibility() {
    var topbar = document.getElementById('msb-unified-topbar');
    var backBtn = document.getElementById('msb-top-back-btn');
    var myProfilePill = document.getElementById('msb-my-profile-pill');
    var partnerBar = document.getElementById('msb-top-partner-bar');
    var sb = document.getElementById('app-sidebar');
    if (!topbar) return;

    mountChatHeaderIntoTopbar();

    var isMobile = window.innerWidth <= 768;
    var isChatActive = Boolean(currentRoomId) && (!isMobile || (sb && sb.classList.contains('hidden')));

    // Стрелка возврата показывается наверху слева, когда открыт чат
    if (backBtn) {
        backBtn.style.display = isChatActive ? 'inline-flex' : 'none';
    }
    // В чате скрываем профиль бойца и показываем собеседника + аудио/видео/очистку.
    // В списке друзей (где добавление в друзья) оставляем только профиль бойца!
    if (myProfilePill) {
        myProfilePill.style.display = isChatActive ? 'none' : 'flex';
    }
    if (partnerBar) {
        partnerBar.style.display = isChatActive ? 'flex' : 'none';
    }
    if (sb) {
        sb.classList.toggle('owner-av-hidden', isChatActive);
    }

    topbar.classList.toggle('has-back-btn', isChatActive);
    topbar.classList.toggle('in-active-chat', isChatActive);
}



function handleUnifiedMessengerBack() {
    if (typeof resetChatArea === 'function') {
        resetChatArea();
    }
    var sidebar = document.getElementById('app-sidebar');
    if (sidebar) {
        sidebar.classList.remove('hidden');
    }

    updateTopBackButtonVisibility();
    lastFriendsRenderSig = '';
    loadFriendsAndRequests(true);
}


window.updateTopBackButtonVisibility = updateTopBackButtonVisibility;
window.handleUnifiedMessengerBack = handleUnifiedMessengerBack;


function savePendingBackupRecord(item) {
    if (!item || !item.lid || !item.room) return;
    try {
        var raw = localStorage.getItem('msb_pending_forever_v1');
        var map = raw ? JSON.parse(raw) : {};
        map[item.lid] = {
            lid: item.lid,
            sender: item.sender,
            room: String(item.room).trim().toLowerCase(),
            type: item.type || 'text',
            text: item.text || '',
            fileName: item.fileName || '',
            quoteId: item.quoteId || null,
            quoteText: item.quoteText || null,
            quoteSender: item.quoteSender || null,
            forwardedFrom: item.forwardedFrom || null,
            ts: item.ts || Date.now()
        };
        localStorage.setItem('msb_pending_forever_v1', JSON.stringify(map));
    } catch (e) {}
}

function removePendingBackupRecord(lid) {
    if (!lid) return;
    try {
        var raw = localStorage.getItem('msb_pending_forever_v1');
        if (!raw) return;
        var map = JSON.parse(raw);
        if (map && map[lid]) {
            delete map[lid];
            localStorage.setItem('msb_pending_forever_v1', JSON.stringify(map));
        }
    } catch (e) {}
}

function enqueueChatPayload(payload) {
    if (!payload) return;
    if (payload.room) {
        payload.room = String(payload.room).trim().toLowerCase();
    }
    if (!payload.lid) {
        payload.lid = 'c_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
    }
    payload.ts = Date.now();
    if (!msbOutboxQueue.some(function(x) { return x && x.lid === payload.lid; })) {
        msbOutboxQueue.push(payload);
    }
    savePendingBackupRecord(payload);
    saveTextOutboxToStorage();
    saveOutboxItemToIDB(payload);
    renderPendingBubbles();
    lastFriendsRenderSig = '';
    renderFriends();
    flushOutboxQueue();
}

function updatePendingBubbleProgress(lid, pct) {
    var safePct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    var item = msbOutboxQueue.find(function(x) { return x && x.lid === lid; });
    if (item) item._progress = safePct;

    var row = document.querySelector('.msb-pending-row[data-lid="' + lid + '"]');
    if (!row) return;

    var timeEl = row.querySelector('.msb-pending-status');
    var barFill = row.querySelector('.msb-upload-prog-fill');
    if (timeEl) timeEl.textContent = '⏳ Отправка... ' + safePct + '%';
    if (barFill) barFill.style.width = safePct + '%';
}

function getMergedPendingForRoom(roomLow) {
    var targetRoom = String(roomLow || '').trim().toLowerCase();
    if (!targetRoom) return [];

  
    // 1. Читаем из неубиваемого словаря msb_pending_forever_v1 (для медиа подтягиваем сам файл из IDB!)
    var needIdbReload = false;
    try {
        var rawForever = localStorage.getItem('msb_pending_forever_v1');
        var mapForever = rawForever ? JSON.parse(rawForever) : {};
        Object.keys(mapForever).forEach(function(k) {
            var it = mapForever[k];
            if (it && it.lid) {
                it.room = String(it.room || '').trim().toLowerCase();
                var isMedia = (it.type === 'audio' || it.type === 'video' || it.type === 'file');
                if (!msbOutboxQueue.some(function(q) { return q && q.lid === it.lid; })) {
                    it._inFlight = 0;
                    msbOutboxQueue.push(it);
                    if (isMedia) needIdbReload = true;
                }
            }
        });
    } catch (e) {}
    if (needIdbReload && typeof restoreFullOutboxFromIDB === 'function') {
        restoreFullOutboxFromIDB();
    }


    // 2. Читаем из msb_edge_q
    try {
        var rawEdge = localStorage.getItem('msb_edge_q');
        var parsedEdge = rawEdge ? JSON.parse(rawEdge) : [];
        if (Array.isArray(parsedEdge)) {
            parsedEdge.forEach(function(savedItem) {
                if (savedItem && savedItem.lid) {
                    savedItem.room = String(savedItem.room || '').trim().toLowerCase();
                    if (!msbOutboxQueue.some(function(q) { return q && q.lid === savedItem.lid; })) {
                        savedItem._inFlight = 0;
                        msbOutboxQueue.push(savedItem);
                    }
                }
            });
        }
    } catch (e) {}

    if (!msbOutboxIdbLoaded && typeof restoreFullOutboxFromIDB === 'function') {
        restoreFullOutboxFromIDB();
    }

    return msbOutboxQueue.filter(function(item) {
        return item && String(item.room || '').trim().toLowerCase() === targetRoom;
    });
}


function renderPendingBubbles() {
    var mDiv = getMessagesDiv();
    if (!mDiv || !currentRoomId) return;
    var curRoomLow = String(currentRoomId).trim().toLowerCase();

    var myPending = getMergedPendingForRoom(curRoomLow);
    mDiv.querySelectorAll('.msb-pending-row').forEach(function(el) {
        var lid = el.getAttribute('data-lid');
        var stillInQueue = myPending.some(function(p) { return p.lid === lid; });
        if (!stillInQueue) el.remove();
    });

    if (myPending.length === 0) return;

    var placeholder = mDiv.querySelector('.chat-placeholder');
    if (placeholder) placeholder.remove();

    var added = false;
    myPending.forEach(function(p) {
        var alreadyDelivered = mDiv.querySelector('.message-row:not(.msb-pending-row)[data-client-id="' + p.lid + '"]');
        if (alreadyDelivered) return;
        var pct = typeof p._progress === 'number' ? p._progress : 0;
        var existing = mDiv.querySelector('.msb-pending-row[data-lid="' + p.lid + '"]');
        if (existing) {
            updatePendingBubbleProgress(p.lid, pct);
            return;
        }

        var contentDesc = '';
        if (p.type === 'audio') {
            contentDesc = '🎙️ <b>Голосовое сообщение</b> (передача...)';
        } else if (p.type === 'video') {
            contentDesc = '🎥 <b>Видео-кружок</b> (передача...)';
        } else if (p.type === 'file') {
            contentDesc = '📎 <b>Файл:</b> ' + escapeEdgeHtml(p.fileName || 'вложение');
        } else {
            contentDesc = escapeEdgeHtml(p.text || '');
        }

        var row = document.createElement('div');
        row.className = 'message-row my-msg msb-pending-row';
        row.setAttribute('data-lid', p.lid);
        var quoteHTML = (p.quoteId && p.quoteText)
            ? ('<div class="msg-quote-block"><div class="msg-quote-author">' + escapeEdgeHtml(p.quoteSender || 'Система') + '</div>' + escapeEdgeHtml(p.quoteText) + '</div>')
            : '';

        row.innerHTML =
            '<div class="swipe-container">' +
                '<div class="bubble" style="opacity:0.95; border:1px dashed #facc15 !important;">' +
                    quoteHTML +
                    '<div class="msg-text">' + contentDesc + '</div>' +
                    '<div class="msb-upload-prog-track">' +
                        '<div class="msb-upload-prog-fill" style="width:' + pct + '%;"></div>' +
                    '</div>' +
                    '<div class="msg-time msb-pending-status" style="color:#facc15; font-weight:bold;">⏳ Отправка... ' + pct + '%</div>' +
                '</div>' +
            '</div>';
        mDiv.appendChild(row);
        added = true;
    });

    if (added) {
        mDiv.scrollTop = mDiv.scrollHeight;
    }
}
function isSlowEdgeConnection() {
    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!conn) return Boolean(window.msbIsWeakNetwork);
    var eff = String(conn.effectiveType || '').toLowerCase();
    var dl = Number(conn.downlink || 10);
    return eff === 'slow-2g' || eff === '2g' || (dl > 0 && dl <= 0.25) || Boolean(window.msbIsWeakNetwork);
}
var msbMediaFlushStartedAt = 0;
var msbActiveUploadIdMap = {};

function flushOutboxQueue(forceResetLock) {
    renderPendingBubbles();
    if (!msbOutboxIdbLoaded) {
        restoreFullOutboxFromIDB();
    }
    if (msbOutboxQueue.length === 0) {
        msbIsFlushing = false;
        return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return;
    }

    if (msbIsFlushing && (forceResetLock || (msbMediaFlushStartedAt > 0 && (Date.now() - msbMediaFlushStartedAt > 45000)))) {
        msbIsFlushing = false;
    }

    var textTimeoutMs = 15000;

    var textItems = msbOutboxQueue.filter(function(it) {
        var isMedia = (it && (it.type === 'audio' || it.type === 'video' || it.type === 'file'));
        return it && !it.blob && !isMedia && (!it.type || it.type === 'text' || it.type === 'gif' || it.type === 'contact');
    });

    textItems.forEach(function(item) {
        if (!forceResetLock && item._inFlight && (Date.now() - item._inFlight < textTimeoutMs)) return;
        item._inFlight = Date.now();
        updatePendingBubbleProgress(item.lid, 35);

        if (typeof ws !== 'undefined' && ws && ws.readyState === WebSocket.OPEN) {
            try {
                ws.send(JSON.stringify({
                    type: 'chat_send_ws',
                    clientMsgId: item.lid,
                    sender: item.sender,
                    room: item.room,
                    msgType: item.type || 'text',
                    text: item.text || '',
                    quoteId: item.quoteId || null,
                    quoteText: item.quoteText || null,
                    quoteSender: item.quoteSender || null,
                    forwardedFrom: item.forwardedFrom || null
                }));
                if (item._wsFallbackTimer) clearTimeout(item._wsFallbackTimer);
                item._wsFallbackTimer = setTimeout(function() {
                    if (msbOutboxQueue.some(function(x) { return x && x.lid === item.lid; })) {
                        sendTextHttpOnly(item, textTimeoutMs);
                    }
                }, 2200);
                return;
            } catch (e) {}
        } else if (typeof connectWS === 'function') {
            connectWS(false);
        }
        sendTextHttpOnly(item, textTimeoutMs);
    });

    if (msbIsFlushing) return;

    var mediaItem = msbOutboxQueue.find(function(it) {
        return it && it.blob && typeof it.blob.slice === 'function' && it.blob.size > 0;
    });
    if (!mediaItem) {
        var brokenMedia = msbOutboxQueue.find(function(it) {
            return it && !it.blob && (it.type === 'audio' || it.type === 'video' || it.type === 'file');
        });
        if (brokenMedia && msbOutboxIdbLoaded) {
            if (Date.now() - Number(brokenMedia.ts || 0) > 15000) {
                completeOutboxDelivery(brokenMedia.lid, brokenMedia.room, null, true);
            } else {
                msbOutboxIdbLoaded = false;
                restoreFullOutboxFromIDB();
            }
        }
        return;
    }

    msbIsFlushing = true;
    msbMediaFlushStartedAt = Date.now();
    if (typeof mediaItem._progress !== 'number' || mediaItem._progress < 1) {
        updatePendingBubbleProgress(mediaItem.lid, 1);
    }

    (async function sendMediaInChunks(item) {
        var baseOrig = window.API_ORIGIN || location.origin;
        var blob = item.blob;
        var slowNow = isSlowEdgeConnection();
        var chunkSize = slowNow ? (24 * 1024) : (256 * 1024);
        var chunkTimeout = slowNow ? 35000 : 20000;
        var totalChunks = Math.max(1, Math.ceil(blob.size / chunkSize));

        if (!msbActiveUploadIdMap[item.lid] || msbActiveUploadIdMap[item.lid].chunkSize !== chunkSize) {
            msbActiveUploadIdMap[item.lid] = {
                uploadId: item.lid + '_' + Date.now(),
                nextIdx: 0,
                chunkSize: chunkSize
            };
        }
        var resumeState = msbActiveUploadIdMap[item.lid];
        var uploadId = resumeState.uploadId;
        var startIdx = resumeState.nextIdx || 0;
        var lastResp = { ok: true };

        try {
            for (var idx = startIdx; idx < totalChunks; idx++) {
                msbMediaFlushStartedAt = Date.now();
                var start = idx * chunkSize;
                var end = Math.min(blob.size, start + chunkSize);
                var slice = blob.slice(start, end);

                var qs = baseOrig + '/api/send-chunk' +
                    '?uploadId=' + encodeURIComponent(uploadId) +
                    '&idx=' + idx +
                    '&total=' + totalChunks +
                    '&clientMsgId=' + encodeURIComponent(item.lid) +
                    '&sender=' + encodeURIComponent(item.sender) +
                    '&room=' + encodeURIComponent(item.room) +
                    '&type=' + encodeURIComponent(item.type || 'file') +
                    '&fileName=' + encodeURIComponent(item.fileName || ('media_' + Date.now()));

                if (idx + 1 === totalChunks) {
                    if (item.quoteId) {
                        qs += '&quoteId=' + encodeURIComponent(item.quoteId) +
                              '&quoteText=' + encodeURIComponent(item.quoteText || '') +
                              '&quoteSender=' + encodeURIComponent(item.quoteSender || '');
                    }
                    if (item.forwardedFrom) {
                        qs += '&forwardedFrom=' + encodeURIComponent(item.forwardedFrom);
                    }
                    if (item.transcript) {
                        qs += '&transcript=' + encodeURIComponent(item.transcript);
                    }
                }

                var sentOk = false;
                for (var attempt = 1; attempt <= 3; attempt++) {
                    msbMediaFlushStartedAt = Date.now();
                    var ctrl = new AbortController();
                    var tmr = setTimeout(function() { ctrl.abort(); }, chunkTimeout);
                    try {
                        var res = await fetch(qs, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/octet-stream' },
                            body: slice,
                            signal: ctrl.signal
                        });
                        if (res.ok) {
                            var parsedChunkJson = await res.json().catch(function() { return null; });
                            clearTimeout(tmr);
                            if (parsedChunkJson && parsedChunkJson.ok === true) {
                                // На последнем чанке сервер обязан вернуть сохранённый объект msg
                                if ((idx + 1 === totalChunks) && (!parsedChunkJson.msg || !parsedChunkJson.msg.id)) {
                                    throw new Error('NO_FINAL_MSG');
                                }
                                lastResp = parsedChunkJson;
                                sentOk = true;
                                break;
                            }
                        }
                        clearTimeout(tmr);
                        if (res.status >= 400 && res.status < 500) {
                            delete msbActiveUploadIdMap[item.lid];
                            completeOutboxDelivery(item.lid, item.room, null, true);
                            msbIsFlushing = false;
                            msbMediaFlushStartedAt = 0;
                            if (msbOutboxQueue.length > 0) setTimeout(function() { flushOutboxQueue(false); }, 150);
                            return;
                        }
                    } catch (e) {
                        clearTimeout(tmr);
                    }
                    await new Promise(function(r) { setTimeout(r, 900 * attempt); });
                }

                if (!sentOk) throw new Error('Chunk failed');
                resumeState.nextIdx = idx + 1;
                var pct = Math.min(99, Math.max(2, Math.round(((idx + 1) / totalChunks) * 99)));
                updatePendingBubbleProgress(item.lid, pct);
            }

            if (!lastResp || lastResp.ok !== true || !lastResp.msg || !lastResp.msg.id) {
                throw new Error('FINAL_ACK_MISSING');
            }
            delete msbActiveUploadIdMap[item.lid];
            updatePendingBubbleProgress(item.lid, 100);
            completeOutboxDelivery(item.lid, item.room, lastResp.msg);
            clearNetworkErrorBanner();
            msbIsFlushing = false;
            msbMediaFlushStartedAt = 0;

            if (msbOutboxQueue.length > 0) {
                setTimeout(function() { flushOutboxQueue(false); }, 120);
            }
        } catch (err) {
            msbIsFlushing = false;
            msbMediaFlushStartedAt = 0;
            setTimeout(function() {
                if (msbOutboxQueue.length > 0 && navigator.onLine !== false) {
                    flushOutboxQueue(false);
                }
            }, 2500);
        }
    })(mediaItem);
}

function completeOutboxDelivery(lid, room, serverMsg, forceDrop) {
    var existing = msbOutboxQueue.find(function(x) { return x && x.lid === lid; });
    if (existing && existing._wsFallbackTimer) {
        clearTimeout(existing._wsFallbackTimer);
    }

    // Если пришёл только пустой chat_ack без самого объекта сообщения в DOM — ждём реальный объект сообщения!
    if (!serverMsg && !forceDrop) {
        var alreadyInDom = document.querySelector('.message-row:not(.msb-pending-row)[data-client-id="' + lid + '"]');
        if (!alreadyInDom) {
            return;
        }
    }

    msbOutboxQueue = msbOutboxQueue.filter(function(x) { return x && x.lid !== lid; });
    removePendingBackupRecord(lid);
    saveTextOutboxToStorage();
    removeOutboxItemFromIDB(lid);
    var tempEl = document.querySelector('.msb-pending-row[data-lid="' + lid + '"]');
    if (tempEl) tempEl.remove();
    renderedMsgIds.delete(lid);
    if (serverMsg && typeof window.handleIncomingChatWS === 'function') {
        window.handleIncomingChatWS({ type: 'chat_new_msg', room: room, msg: serverMsg });
    }
}

function sendTextHttpOnly(item, textTimeoutMs) {
    var payloadObj = {
        clientMsgId: item.lid,
        sender: item.sender,
        room: item.room,
        type: item.type || 'text',
        text: item.text || '',
        quoteId: item.quoteId || null,
        quoteText: item.quoteText || null,
        quoteSender: item.quoteSender || null,
        forwardedFrom: item.forwardedFrom || null
    };
    var isShortText = (payloadObj.type === 'text') && !payloadObj.forwardedFrom &&
        (payloadObj.text.length > 0 && payloadObj.text.length <= 500);
    var controller = new AbortController();
    var timer = setTimeout(function() { controller.abort(); }, textTimeoutMs);
    var reqPromise = isShortText
        ? fetch('/api/fast-txt?c=' + encodeURIComponent(item.lid) +
            '&s=' + encodeURIComponent(item.sender) +
            '&r=' + encodeURIComponent(item.room) +
            '&t=' + encodeURIComponent(item.text) +
            (item.quoteId ? ('&qid=' + encodeURIComponent(item.quoteId) +
                             '&qt=' + encodeURIComponent(item.quoteText || '') +
                             '&qs=' + encodeURIComponent(item.quoteSender || '')) : ''),
            { method: 'GET', cache: 'no-store', signal: controller.signal })
        : fetch('/api/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payloadObj),
            signal: controller.signal
        });

    reqPromise
        .then(function(res) {
            clearTimeout(timer);
            if (!res.ok) throw new Error('HTTP_' + res.status);
            return res.json();
        })
        .then(function(respData) {
            // Удаляем из очереди ТОЛЬКО если наш сервер реально подтвердил сохранение (ok: true и есть объект msg)!
            if (!respData || respData.ok !== true || !respData.msg || !respData.msg.id) {
                throw new Error('INVALID_SERVER_ACK');
            }
            completeOutboxDelivery(item.lid, item.room, respData.msg);
            clearNetworkErrorBanner();
        })
        .catch(function() {
            clearTimeout(timer);
            item._inFlight = 0;
            renderPendingBubbles();
            setTimeout(function() { flushOutboxQueue(false); }, 3000);
        });
}

function flushRetryQueue() {
    flushOutboxQueue();
}

function syncMessengerAuth() {
    ensureCleanMessengerTopbar();
    chatUser = getActiveChatIdentity();
    if (!chatUser) return;
    if (window.MsbDesktop && typeof window.MsbDesktop.setUser === 'function') {
        window.MsbDesktop.setUser(chatUser);
    }

    var nameEl = document.getElementById('msg-my-name');
    var avEl = document.getElementById('my-avatar');
    var hdrEl = document.getElementById('msg-header-identity');
    var uName = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : '';

    if (nameEl) {
        nameEl.textContent = chatUser + (uName && uName !== chatUser ? ' (' + uName + ')' : '');
    }
    var myCachedAv = getCachedUserAvatar(chatUser, '');
    if (avEl) {
        renderAvatarElement(avEl, chatUser, myCachedAv);
    }
    if (hdrEl) {
        hdrEl.textContent = '👤 ' + chatUser;
    }

    if (!updateInterval) {
        updateInterval = setInterval(function() {
            if (document.visibilityState === 'hidden') return;
            var wsHealthy = (typeof ws !== 'undefined' && ws && ws.readyState === WebSocket.OPEN);
            var modal = document.getElementById('messenger-modal');
            if (modal && modal.style.display === 'flex' && !wsHealthy) {
                fetchMessages();
            }
            if (!wsHealthy) {
                loadFriendsAndRequests(true);
            }
        }, 7000);
    }
    loadFriendsAndRequests(false);
}

function openMessengerWindow(targetPartnerName) {
    ensureCleanMessengerTopbar();
    chatUser = getActiveChatIdentity();
    if (!chatUser) {
        alert('Сначала войдите в систему под своим подразделением и позывным!');
        return;
    }
    var modal = document.getElementById('messenger-modal');
    var wasAlreadyOpen = (modal && modal.style.display === 'flex');
    if (modal) modal.style.display = 'flex';
    syncMessengerAuth();
    if (typeof updateBroadcastTicker === 'function') {
        try { updateBroadcastTicker(); } catch (e) {}
    }
    if (wasAlreadyOpen && currentRoomId && !targetPartnerName) {
        renderPendingBubbles();
        fetchMessages();
        loadFriendsAndRequests(true);
        return;
    }
    if (targetPartnerName && typeof targetPartnerName === 'string') {
        try {
            var cleanName = targetPartnerName.trim();
            if (cleanName.indexOf('👥 ') === 0) {
                var gTitle = cleanName.replace('👥 ', '').trim().toLowerCase();
                var foundGroup = friendsList.find(function(f) {
                    return f && f.isGroup && String(f.name || '').trim().toLowerCase() === gTitle;
                });
                if (foundGroup) {
                    selectChat(foundGroup);
                    return;
                }
            }
            var openIdx = cleanName.indexOf('(');
            var closeIdx = cleanName.indexOf(')');
            if (openIdx !== -1 && closeIdx > openIdx) {
                cleanName = cleanName.substring(openIdx + 1, closeIdx).trim();
            }
            var foundFriend = friendsList.find(function(f) {
                return f && !f.isGroup && String(f.name || '').trim().toLowerCase() === cleanName.toLowerCase();
            });
            if (foundFriend) {
                selectChat(foundFriend);
                return;
            } else if (cleanName && cleanName.toLowerCase() !== chatUser.toLowerCase() && cleanName !== 'АДМИН') {
                selectChat({ name: cleanName, isGroup: false, avatar: '', online: true });
                return;
            }
        } catch (err) {}
    }
    if (currentRoomId) {
        renderPendingBubbles();
        fetchMessages();
    }
    loadFriendsAndRequests(true);
}
window.openMessengerWindow = openMessengerWindow;

function closeMessengerWindow() {
    var modal = document.getElementById('messenger-modal');
    if (modal) modal.style.display = 'none';
    document.querySelectorAll('#messages video, #messages audio').forEach(function(media) {
        try { media.pause(); } catch (e) {}
    });
}


window.closeMessengerWindow = closeMessengerWindow;
function renderAvatarElement(el, name, avatarDataUrl) {
    if (!el) return;
    if (avatarDataUrl) {
        var curImg = el.querySelector('img');
        if (curImg && curImg.getAttribute('src') === avatarDataUrl) return;
        el.innerHTML = '<img src="' + avatarDataUrl + '" alt="av">';
    } else {
        var fallbackTxt = (!name || name === '?') ? 'МСБ-55115' : String(name).substring(0, 2).toUpperCase();
        if (!el.querySelector('img') && el.textContent === fallbackTxt) return;
        el.innerHTML = '';
        if (!name || name === '?') {
            el.style.fontSize = '8px';
            el.style.lineHeight = '1.1';
            el.style.textAlign = 'center';
            el.textContent = 'МСБ-55115';
        } else {
            el.style.fontSize = '';
            el.textContent = fallbackTxt;
        }
    }
}

function uploadMyAvatar(inputEl) {
    chatUser = getActiveChatIdentity();
    if (!inputEl.files || inputEl.files.length === 0 || !chatUser) return;
    var file = inputEl.files.item(0);
    var reader = new FileReader();
    reader.onload = function(e) {
        var img = new Image();
        img.onload = function() {
            var canvas = document.createElement('canvas');
            canvas.width = 140;
            canvas.height = 140;
            var ctx = canvas.getContext('2d');
            var minSide = Math.min(img.width, img.height);
            var sx = (img.width - minSide) / 2;
            var sy = (img.height - minSide) / 2;
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 140, 140);
            var dataUrl = canvas.toDataURL('image/jpeg', 0.7);
            saveAvatarToLocalMem(chatUser, String(dataUrl.length), dataUrl);
            renderAvatarElement(document.getElementById('my-avatar'), chatUser, dataUrl);
            var profAv = document.getElementById('profile-modal-avatar');
            if (profAv) renderAvatarElement(profAv, chatUser, dataUrl);
            var legAv = document.getElementById('my-avatar-legacy');
            if (legAv) renderAvatarElement(legAv, chatUser, dataUrl);

            fetch('/api/user/avatar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user: chatUser, avatar: dataUrl })
            }).then(function() {
                loadFriendsAndRequests(true);
            }).catch(function() {});
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
    inputEl.value = '';
}

document.addEventListener('DOMContentLoaded', function() {
    ensureCleanMessengerTopbar();
    var tInput = document.getElementById('text-input');
    var fInput = document.getElementById('new-friend-name');
    [fInput, document.getElementById('login-callsign'), document.getElementById('reg-callsign'), document.getElementById('mini-notif-input')].forEach(function(inp) {
        if (!inp) return;
        inp.setAttribute('lang', 'ru');
        inp.setAttribute('autocapitalize', 'sentences');
        inp.setAttribute('autocorrect', 'on');
        inp.setAttribute('spellcheck', 'true');
        inp.removeAttribute('autocomplete');
        inp.removeAttribute('inputmode');
    });

    function bindVisualViewportForAndroidKeyboard() {
        if (!window.visualViewport) return;
        var vpRaf = null;
        var lastVpH = window.visualViewport.height;

        var updateVp = function() {
            if (vpRaf) cancelAnimationFrame(vpRaf);
            vpRaf = requestAnimationFrame(function() {
                var modal = document.getElementById('messenger-modal');
                if (!modal || modal.style.display !== 'flex') return;

                // В APK сдвиг делает сам Android через WindowInsets, а в браузере — visualViewport
                var isNativeApk = Boolean(window.MsbNative || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()));
                if (!isNativeApk) {
                    var vh = window.visualViewport.height;
                    modal.style.height = vh + 'px';
                    modal.style.maxHeight = vh + 'px';
                    modal.style.top = Math.max(0, window.visualViewport.offsetTop || 0) + 'px';
                }

                if (window.visualViewport.height < lastVpH - 80) {
                    var mBox = getMessagesDiv();
                    if (mBox) mBox.scrollTop = mBox.scrollHeight;
                }
                lastVpH = window.visualViewport.height;
            });
        };
        window.visualViewport.addEventListener('resize', updateVp);
        window.visualViewport.addEventListener('scroll', updateVp);
    }

    bindVisualViewportForAndroidKeyboard();

    if (tInput && tInput.tagName === 'INPUT') {
        var ta = document.createElement('textarea');
        ta.id = tInput.id;
        ta.placeholder = tInput.placeholder || 'Написать сообщение...';
        ta.disabled = tInput.disabled;
        ta.rows = 1;
        tInput.parentNode.replaceChild(ta, tInput);
        tInput = ta;
    }

    if (tInput) {
        // Чистые атрибуты обычного текстового поля, чтобы над буквами ВСЕГДА была панель:
        // буфер обмена, смайлики, микрофон и шестерёнка настроек
        tInput.setAttribute('rows', '1');
        tInput.setAttribute('lang', 'ru');
        tInput.setAttribute('autocapitalize', 'sentences');
        tInput.setAttribute('autocorrect', 'on');
        tInput.setAttribute('spellcheck', 'true');
        tInput.removeAttribute('autocomplete');
        tInput.removeAttribute('inputmode');
        tInput.removeAttribute('data-gramm');

        var isImeComposing = false;
        tInput.addEventListener('compositionstart', function() { isImeComposing = true; });
        tInput.addEventListener('compositionend', function() {
            isImeComposing = false;
            syncTextareaHeight();
        });

        var taResizeRaf = null;
        function syncTextareaHeight() {
            if (tInput.value.length === 0) {
                if (tInput.style.height !== '36px') tInput.style.height = '36px';
                return;
            }
            if (taResizeRaf) return;
            taResizeRaf = requestAnimationFrame(function() {
                taResizeRaf = null;
                var sh = tInput.scrollHeight;
                var targetPx = Math.min(110, Math.max(36, sh));
                if (Math.abs(tInput.clientHeight - targetPx) > 4) {
                    tInput.style.height = targetPx + 'px';
                }
            });
        }


        tInput.addEventListener('keydown', function(e) {
            var isMobileScreen = window.innerWidth <= 768 || ('ontouchstart' in window);
            if (e.key === 'Enter' && !e.shiftKey && !isMobileScreen && !isImeComposing) {
                e.preventDefault();
                sendMessage();
            }
        });

        tInput.addEventListener('input', function() {
            if (!isImeComposing) syncTextareaHeight();
            syncSendOrMicButton();
            if (!currentRoomId) return;

            var hasVal = tInput.value.trim().length > 0;
            if (hasVal) {
                notifyServerTyping(true);
                if (stopTypingDebounce) clearTimeout(stopTypingDebounce);
                stopTypingDebounce = setTimeout(function() {
                    notifyServerTyping(false);
                }, 3000);
            } else {
                if (stopTypingDebounce) clearTimeout(stopTypingDebounce);
                notifyServerTyping(false);
            }
        });
    }



    if (fInput) {
        fInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') sendFriendRequest();
        });
    }
    var savedTheme = localStorage.getItem('msb_app_theme') || 'military';
    if (typeof setAppTheme === 'function') setAppTheme(savedTheme, true);
    syncMessengerAuth();
    var pAv = document.getElementById('partner-avatar');
    if (pAv && !currentPartner) renderAvatarElement(pAv, '', '');
});
function loadFriendsAndRequests(lightweight) {
    if (lightweight && msbOutboxQueue.length > 0 && typeof isSlowEdgeConnection === 'function' && isSlowEdgeConnection()) return;
    var reqUser = getActiveChatIdentity();
    if (!reqUser || isFetchingFriends) return;
    chatUser = reqUser;
    var reqKey = reqUser.toLowerCase();

    if (friendsList.length === 0) {
        try {
            var rawCachedFriends = localStorage.getItem('msb_cache_friends_' + reqKey);
            var cachedFriends = rawCachedFriends ? JSON.parse(rawCachedFriends) : new Array();
            if (Array.isArray(cachedFriends) && cachedFriends.length > 0) {
                friendsList = cachedFriends;
                if (typeof myMessengerFriends !== 'undefined') myMessengerFriends = cachedFriends;
                if (typeof populateTargetSelect === 'function') populateTargetSelect();
                renderFriends();
                updateTotalUnreadBadge();
            }
        } catch (e) {}
    }

    isFetchingFriends = true;
    fetch('/api/messenger/sync?user=' + encodeURIComponent(reqUser) + '&t=' + Date.now(), { cache: 'no-store' })
        .then(function(res) { return res.json(); })
        .then(function(payload) {
            isFetchingFriends = false;
            var currentNow = getActiveChatIdentity();
            if (!currentNow || currentNow.toLowerCase() !== reqKey) return;
            if (!payload || !Array.isArray(payload.friends)) return;

            payload.friends.forEach(function(item) {
                if (!item.isGroup) {
                    item.avatar = getCachedUserAvatar(item.name, item.avatarHash || '');
                }
            });
            friendsList = payload.friends;
            try {
                var slim = payload.friends.map(function(x) { return Object.assign({}, x, { avatar: '' }); });
                localStorage.setItem('msb_cache_friends_' + reqKey, JSON.stringify(slim));
            } catch (e) {}

            if (typeof myMessengerFriends !== 'undefined') myMessengerFriends = payload.friends;
            if (typeof populateTargetSelect === 'function') populateTargetSelect();
            renderFriends();

            if (Array.isArray(payload.requests)) {
                friendRequests = payload.requests;
                renderRequests();
            }
            if (!lightweight && payload.avatarHash) {
                var avData = getCachedUserAvatar(reqUser, payload.avatarHash);
                if (avData) renderAvatarElement(document.getElementById('my-avatar'), reqUser, avData);
            }
            if (document.getElementById('msb-system-directory-modal')) {
                refreshMsbPopulationCounter();
            }
            updateTotalUnreadBadge();
        }).catch(function() { isFetchingFriends = false; });
}

function syncTopFriendRequestsBadge() {
    var btn = document.getElementById('msb-top-freq-btn');
    var cntEl = document.getElementById('msb-top-freq-count');
    var count = Array.isArray(friendRequests) ? friendRequests.length : 0;
    if (!btn) return;
    if (count > 0) {
        btn.style.display = 'inline-flex';
        if (cntEl) cntEl.textContent = String(count);
        btn.title = 'Заявка в друзья от: ' + friendRequests.join(', ');
    } else {
        btn.style.display = 'none';
    }
}
window.syncTopFriendRequestsBadge = syncTopFriendRequestsBadge;

function openFriendRequestsConfirmModal() {
    var list = Array.isArray(friendRequests) ? friendRequests.slice() : [];
    if (list.length === 0) {
        syncTopFriendRequestsBadge();
        return;
    }

    var modal = document.getElementById('msb-freq-confirm-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'msb-freq-confirm-modal';
        modal.className = 'custom-modal-overlay';
        modal.style.zIndex = '242000';
        modal.onclick = function(e) {
            if (e.target === modal) modal.style.display = 'none';
        };
        document.body.appendChild(modal);
    }

    var itemsHtml = list.map(function(reqName) {
        var safeJs = String(reqName || '').replace(/'/g, "\\'");
        var avData = (typeof getCachedUserAvatar === 'function') ? getCachedUserAvatar(reqName, '') : '';
        var avInner = avData
            ? '<img src="' + avData + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">'
            : escapeEdgeHtml(String(reqName || '?').substring(0, 2).toUpperCase());

        return [
            '<div style="display:flex; flex-direction:column; gap:10px; padding:12px; border-radius:14px; background:rgba(15,23,42,0.82); border:1.5px solid rgba(74,222,128,0.45); margin-bottom:10px;">',
            '  <div style="display:flex; align-items:center; gap:12px;">',
            '    <div class="avatar" style="width:46px; height:46px; border-radius:50%; font-size:15px;">' + avInner + '</div>',
            '    <div style="text-align:left; min-width:0; flex:1;">',
            '      <div style="font-size:16px; font-weight:900; color:#f8fafc;">' + escapeEdgeHtml(reqName) + '</div>',
            '      <div style="font-size:12.5px; color:#86efac;">Хочет добавить вас в друзья</div>',
            '    </div>',
            '  </div>',
            '  <div style="display:flex; gap:8px;">',
            '    <button type="button" class="msb-themed-btn" style="flex:1; padding:10px;" onclick="confirmFriendReqFromModal(\'' + safeJs + '\', \'accept\')">✅ Принять</button>',
            '    <button type="button" class="msb-work-close-btn" style="flex:1; padding:10px;" onclick="confirmFriendReqFromModal(\'' + safeJs + '\', \'decline\')">❌ Отклонить</button>',
            '  </div>',
            '</div>'
        ].join('');
    }).join('');

    modal.innerHTML = [
        '<div class="login-box msb-themed-card" style="max-width:360px;">',
        '  <h3 class="msb-themed-title">👤 Заявка в друзья</h3>',
        '  <div style="max-height:55vh; overflow-y:auto;">' + itemsHtml + '</div>',
        '  <button type="button" class="viewer-btn" onclick="document.getElementById(\'msb-freq-confirm-modal\').style.display=\'none\'">Закрыть</button>',
        '</div>'
    ].join('');

    modal.style.display = 'flex';
}
window.openFriendRequestsConfirmModal = openFriendRequestsConfirmModal;

function confirmFriendReqFromModal(fromUser, action) {
    friendRequests = friendRequests.filter(function(r) {
        return String(r || '').trim().toLowerCase() !== String(fromUser || '').trim().toLowerCase();
    });
    syncTopFriendRequestsBadge();
    handleRequest(fromUser, action);
    if (friendRequests.length > 0) {
        openFriendRequestsConfirmModal();
    } else {
        var modal = document.getElementById('msb-freq-confirm-modal');
        if (modal) modal.style.display = 'none';
    }
}
window.confirmFriendReqFromModal = confirmFriendReqFromModal;

function renderRequests() {
    syncTopFriendRequestsBadge();
    var box = document.getElementById('requests-box');
    if (box) {
        box.innerHTML = '';
        box.style.display = 'none';
    }
}

function getFriendActivityScore(f) {
    if (!f) return 0;
    var rId = f.isGroup ? f.id : makeDirectRoomId(chatUser, f.name);
    var isTyping = getActiveTypersForRoom(rId, f.isGroup ? '' : f.name).length > 0;
    var isOnline = !f.isGroup && (Boolean(f.online) || isTyping);

    var dtSeen = f.lastSeen ? parseMsbRuDateTime(f.lastSeen) : null;
    var seenTs = (dtSeen && !isNaN(dtSeen.getTime())) ? dtSeen.getTime() : 0;

    // Сортируем строго по тому, когда человек реально был в сети (lastSeen), а не по старым сообщениям
    if (isOnline) return 30000000000000 + Date.now();
    if (f.isGroup) return 20000000000000 + Number(f.lastIncomingTs || 0);
    return seenTs;
}

function applyMsbMessengerDesignMode(mode, skipSave) {
    var isBpla = (mode === 'bpla');
    document.body.classList.toggle('design-bpla', isBpla);
    if (!skipSave) {
        try { localStorage.setItem('msb_messenger_design_mode', isBpla ? 'bpla' : 'default'); } catch (e) {}
    }
    var pill = document.getElementById('msb-bpla-toggle-pill');
    var lbl = document.getElementById('msb-bpla-pill-label');
    var optBpla = document.getElementById('msb-bpla-opt-bpla');
    var optDef = document.getElementById('msb-bpla-opt-default');
    if (pill) pill.classList.toggle('is-bpla-active', isBpla);
    if (lbl) lbl.textContent = isBpla ? 'БПЛА' : '';
    if (optBpla) optBpla.classList.toggle('active', isBpla);
    if (optDef) optDef.classList.toggle('active', !isBpla);
}
window.applyMsbMessengerDesignMode = applyMsbMessengerDesignMode;

function setupSidebarSearchAndDotsMenu() {
    var sContainer = document.querySelector('#app-sidebar .search-container');
    if (!sContainer || sContainer.getAttribute('data-dots-upgraded') === '1') return;

    var fInput = document.getElementById('new-friend-name');
    if (!fInput) return;

    sContainer.setAttribute('data-dots-upgraded', '1');
    sContainer.classList.add('has-bpla-switcher');
    sContainer.style.position = 'relative';

    sContainer.querySelectorAll('.create-group-btn').forEach(function(b) {
        b.style.display = 'none';
    });

    var sRow = fInput.closest('.search-row') || sContainer;
    sRow.innerHTML = '';
    sRow.className = 'search-row msb-friend-add-bar';

    var bplaAnchor = document.createElement('div');
    bplaAnchor.className = 'msb-bpla-mode-anchor';
    bplaAnchor.innerHTML = [
        '<button type="button" id="msb-bpla-toggle-pill" class="msb-bpla-toggle-pill" title="Выбор стиля интерфейса">',
        '  <svg class="msb-rifle-svg" viewBox="0 0 36 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">',
        '    <path d="M2 12 L7 10 L11 10 L11 13 L6 14 L2 15 Z" fill="currentColor" />',
        '    <rect x="11" y="9" width="12" height="3.2" rx="0.8" fill="currentColor" />',
        '    <line x1="23" y1="10" x2="34" y2="10" stroke-width="2" />',
        '    <line x1="25" y1="8.2" x2="31" y2="8.2" stroke-width="1.3" />',
        '    <line x1="32.5" y1="7.5" x2="32.5" y2="10" stroke-width="1.5" />',
        '    <path d="M17.5 12.2 L19.2 17.5 L16.8 18 L15.2 12.2 Z" fill="currentColor" />',
        '    <path d="M12.2 12.2 L11.5 16 L13.3 16 L13.8 12.2 Z" fill="currentColor" />',
        '  </svg>',
        '  <span id="msb-bpla-pill-label"></span>',
        '  <span class="msb-bpla-arrow">▾</span>',
        '</button>',
        '<div id="msb-bpla-dropdown" class="msb-bpla-dropdown">',
        '  <div id="msb-bpla-opt-bpla" class="msb-bpla-opt" onclick="applyMsbMessengerDesignMode(\'bpla\'); document.getElementById(\'msb-bpla-dropdown\').classList.remove(\'open\'); document.getElementById(\'msb-bpla-toggle-pill\').classList.remove(\'open\');">',
        '    <svg class="msb-drone-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">',
        '      <line x1="6" y1="6" x2="18" y2="18" />',
        '      <line x1="18" y1="6" x2="6" y2="18" />',
        '      <rect x="9.5" y="9.5" width="5" height="5" rx="1.2" fill="currentColor" />',
        '      <circle class="drone-rotor" cx="5.5" cy="5.5" r="3.2" stroke-dasharray="3 2" />',
        '      <circle class="drone-rotor" cx="18.5" cy="5.5" r="3.2" stroke-dasharray="3 2" />',
        '      <circle class="drone-rotor" cx="5.5" cy="18.5" r="3.2" stroke-dasharray="3 2" />',
        '      <circle class="drone-rotor" cx="18.5" cy="18.5" r="3.2" stroke-dasharray="3 2" />',
        '    </svg>',
        '    <span>БПЛА</span>',
        '  </div>',
        '  <div id="msb-bpla-opt-default" class="msb-bpla-opt" onclick="applyMsbMessengerDesignMode(\'default\'); document.getElementById(\'msb-bpla-dropdown\').classList.remove(\'open\'); document.getElementById(\'msb-bpla-toggle-pill\').classList.remove(\'open\');">',
        '    <span>🛡️</span><span>МСБ-55115</span>',
        '  </div>',
        '</div>'
    ].join('');

    sContainer.insertBefore(bplaAnchor, sRow);
    var bplaBtn = document.getElementById('msb-bpla-toggle-pill');
    var bplaDrop = document.getElementById('msb-bpla-dropdown');
    if (bplaBtn && bplaDrop) {
        bplaBtn.onclick = function(e) {
            e.stopPropagation();
            var isOpen = bplaDrop.classList.contains('open');
            bplaDrop.classList.toggle('open', !isOpen);
            bplaBtn.classList.toggle('open', !isOpen);
        };
        document.addEventListener('click', function(ev) {
            if (bplaDrop.classList.contains('open') && !bplaAnchor.contains(ev.target)) {
                bplaDrop.classList.remove('open');
                bplaBtn.classList.remove('open');
            }
        });
    }

    var savedDesign = 'default';
    try { savedDesign = localStorage.getItem('msb_messenger_design_mode') || 'default'; } catch (e) {}
    applyMsbMessengerDesignMode(savedDesign, true);

    var capsule = document.createElement('div');
    capsule.className = 'msb-friend-input-capsule';

    fInput.placeholder = 'Добавить позывной для дружбы...';
    fInput.className = 'msb-friend-capsule-input';

    var insidePlusBtn = document.createElement('button');
    insidePlusBtn.type = 'button';
    insidePlusBtn.className = 'msb-friend-inside-plus';
    insidePlusBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 32 32" fill="none"><circle cx="13" cy="10" r="4.5" stroke="currentColor" stroke-width="2.4"/><path d="M5 25 C5 20 8.5 17.5 13 17.5 C17.5 17.5 21 20 21 25" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><line x1="25" y1="11" x2="25" y2="19" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><line x1="21" y1="15" x2="29" y2="15" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
    insidePlusBtn.title = 'Отправить заявку в друзья';
    insidePlusBtn.onclick = function(e) {
        e.stopPropagation();
        sendFriendRequest();
    };

    capsule.appendChild(fInput);
    capsule.appendChild(insidePlusBtn);

    var dotsBtn = document.createElement('button');
    dotsBtn.type = 'button';
    dotsBtn.id = 'msb-sidebar-dots-btn';
    dotsBtn.className = 'msb-sidebar-dots-btn';
    dotsBtn.innerHTML = '⋮';
    dotsBtn.title = 'Меню: Конференция, Группа, Кто в системе';
    dotsBtn.onclick = function(e) {
        e.stopPropagation();
        var menu = document.getElementById('msb-sidebar-dots-menu');
        if (menu) menu.classList.toggle('open');
    };

    sRow.appendChild(capsule);
    sRow.appendChild(dotsBtn);

    var menu = document.createElement('div');
    menu.id = 'msb-sidebar-dots-menu';
    menu.className = 'msb-sidebar-dots-menu';
    menu.innerHTML = [
        '<div class="msb-dots-item" onclick="closeSidebarDotsMenu(); openCreateGroupModal()">',
        '  <span>👥</span><span>Создать конференцию</span>',
        '</div>',
        '<div class="msb-dots-item" onclick="closeSidebarDotsMenu(); openSystemDirectoryModal()">',
        '  <span>🪐</span><span>Система МСБ-55115</span>',
        '</div>'
    ].join('');
    sContainer.appendChild(menu);

    document.addEventListener('click', function(ev) {
        if (menu.classList.contains('open') && !menu.contains(ev.target) && ev.target !== dotsBtn) {
            menu.classList.remove('open');
        }
    });
}

function closeSidebarDotsMenu() {
    var menu = document.getElementById('msb-sidebar-dots-menu');
    if (menu) menu.classList.remove('open');
}

var msbShipFlightTimer = null;
var msbShipIsFlying = false;
var msbMatrixCanvasRaf = null;
var msbMatrixPaused = false;

var msbShipPatrolRaf = null;
var msbShipCurX = 175;
var msbShipCurY = 365;
var msbShipOrbitAngle = Math.PI * 0.5;

function stopShipClockwisePatrol() {
    if (msbShipPatrolRaf) {
        cancelAnimationFrame(msbShipPatrolRaf);
        msbShipPatrolRaf = null;
    }
}

function startShipClockwisePatrol() {
    stopShipClockwisePatrol();
    var stage = document.getElementById('msb-planets-cosmos-box');
    var ship = document.getElementById('msb-cosmos-spaceship');
    if (!stage || !ship || msbShipIsFlying) return;

    ship.style.transition = 'none';
    ship.style.opacity = '1';
    ship.classList.add('is-flying');

    var lastTs = performance.now();

    function patrolStep(nowTs) {
        if (msbShipIsFlying) {
            msbShipPatrolRaf = null;
            return;
        }
        var modal = document.getElementById('msb-system-directory-modal');
        var spaceView = document.getElementById('msb-space-stage-view');
        if (!modal || modal.style.display === 'none' || !spaceView || spaceView.style.display === 'none') {
            msbShipPatrolRaf = null;
            return;
        }

        var dt = Math.min(0.05, (nowTs - lastTs) / 1000);
        lastTs = nowTs;

        // Скорость облёта по часовой стрелке (~13.5 сек на полный круг вокруг всех планет)
        msbShipOrbitAngle += dt * 0.46;

        var w = stage.clientWidth || 350;
        var h = stage.clientHeight || 400;
        var cx = w * 0.5;
        var cy = h * 0.5;
        var rx = Math.max(120, w * 0.46);
        var ry = Math.max(145, h * 0.46);

        var nextX = cx + Math.cos(msbShipOrbitAngle) * rx;
        var nextY = cy + Math.sin(msbShipOrbitAngle) * ry;

        // Касательный вектор по часовой стрелке для поворота носа корабля строго по курсу
        var vx = -Math.sin(msbShipOrbitAngle) * rx;
        var vy = Math.cos(msbShipOrbitAngle) * ry;
        var headingDeg = Math.atan2(vy, vx) * (180 / Math.PI) + 90;

        msbShipCurX = nextX;
        msbShipCurY = nextY;

        ship.style.left = nextX.toFixed(1) + 'px';
        ship.style.top = nextY.toFixed(1) + 'px';
        ship.style.transform = 'translate(-50%, -50%) rotate(' + headingDeg.toFixed(1) + 'deg) scale(0.95)';
        ship.style.opacity = '1';

        msbShipPatrolRaf = requestAnimationFrame(patrolStep);
    }

    msbShipPatrolRaf = requestAnimationFrame(patrolStep);
}

function closeSystemDirectoryModal() {
    stopMatrixSymbolsRain();
    stopShipClockwisePatrol();
    msbShipIsFlying = false;
    if (msbShipFlightTimer) {
        clearTimeout(msbShipFlightTimer);
        msbShipFlightTimer = null;
    }
    var m = document.getElementById('msb-system-directory-modal');
    if (m) m.style.display = 'none';
}

var msbShipTrackRaf = null;

function flyShipToPlanetAndOpen(planetWrapEl, onLandedCallback) {
    if (msbShipIsFlying) return;
    var stage = document.getElementById('msb-planets-cosmos-box');
    var ship = document.getElementById('msb-cosmos-spaceship');
    var statusBanner = document.getElementById('msb-ship-flight-banner');

    if (!stage || !ship || !planetWrapEl) {
        if (typeof onLandedCallback === 'function') onLandedCallback();
        return;
    }

    stopShipClockwisePatrol();
    msbShipIsFlying = true;
    if (msbShipTrackRaf) {
        cancelAnimationFrame(msbShipTrackRaf);
        msbShipTrackRaf = null;
    }

    // Стартуем прямо с той точки орбиты, где корабль находился в момент нажатия!
    var targetSphere = planetWrapEl.querySelector('.msb-real-planet') || planetWrapEl;
    var startX = msbShipCurX;
    var startY = msbShipCurY;
    var flightStartTs = performance.now();
    var totalDurationMs = 5000;
    var approachMs = 3500;


    if (statusBanner) {
        statusBanner.textContent = '🚀 Курс задан! Подлёт к планете...';
        statusBanner.classList.add('show');
    }

    ship.style.transition = 'none';
    ship.style.opacity = '1';
    ship.classList.add('is-flying');

    function trackPlanetFrame(nowTs) {
        if (!msbShipIsFlying) return;
        var elapsed = nowTs - flightStartTs;
        var sRect = stage.getBoundingClientRect();
        var pRect = targetSphere.getBoundingClientRect();

        // Актуальный центр планеты в текущий кадр (с учётом её движения по кругу!)
        var curTargetX = (pRect.left - sRect.left) + pRect.width / 2;
        var curTargetY = (pRect.top - sRect.top) + pRect.height / 2;

        if (elapsed <= approachMs) {
            // Плавное сближение по дуге к верхней точке посадки над центром планеты
            var t = Math.min(1, elapsed / approachMs);
            var ease = 1 - Math.pow(1 - t, 2.4);
            var hoverY = curTargetY - 14;
            var curX = startX + (curTargetX - startX) * ease;
            var curY = startY + (hoverY - startY) * ease;

            var dx = curTargetX - curX;
            var dy = hoverY - curY;
            var rawAngle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
            var angleDeg = rawAngle * (1 - ease * 0.85);
            var scaleVal = 1.15 - 0.32 * ease;

            ship.style.left = curX + 'px';
            ship.style.top = curY + 'px';
            ship.style.transform = 'translate(-50%, -50%) rotate(' + angleDeg.toFixed(1) + 'deg) scale(' + scaleVal.toFixed(2) + ')';
            ship.style.opacity = '1';
        } else {
            // Снижение и мягкая посадка прямо в центр движущейся сферы
            if (statusBanner && statusBanner.textContent.indexOf('Посадка') === -1) {
                statusBanner.textContent = '🛬 Снижение и посадка на поверхность...';
            }
            var landT = Math.min(1, (elapsed - approachMs) / (totalDurationMs - approachMs));
            var landEase = 1 - Math.pow(1 - landT, 2);
            var curY2 = (curTargetY - 14) + 14 * landEase;
            var scaleVal2 = 0.83 - 0.58 * landEase;
            var opVal = landT > 0.78 ? Math.max(0, 1 - (landT - 0.78) / 0.22) : 1;

            ship.style.left = curTargetX + 'px';
            ship.style.top = curY2 + 'px';
            ship.style.transform = 'translate(-50%, -50%) rotate(0deg) scale(' + scaleVal2.toFixed(2) + ')';
            ship.style.opacity = String(opVal.toFixed(2));
        }

        if (elapsed < totalDurationMs) {
            msbShipTrackRaf = requestAnimationFrame(trackPlanetFrame);
        }
    }

    msbShipTrackRaf = requestAnimationFrame(trackPlanetFrame);

    if (msbShipFlightTimer) clearTimeout(msbShipFlightTimer);
    msbShipFlightTimer = setTimeout(function() {
        msbShipIsFlying = false;
        if (msbShipTrackRaf) {
            cancelAnimationFrame(msbShipTrackRaf);
            msbShipTrackRaf = null;
        }
        ship.style.opacity = '0';
        ship.classList.remove('is-flying');
        if (statusBanner) statusBanner.classList.remove('show');
        if (typeof onLandedCallback === 'function') onLandedCallback();
    }, totalDurationMs);
}


function startMatrixSymbolsRain() {
    stopMatrixSymbolsRain();
    var canvas = document.getElementById('msb-matrix-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var parent = canvas.parentElement;
    canvas.width = (parent && parent.clientWidth) ? parent.clientWidth : 420;
    canvas.height = (parent && parent.clientHeight) ? parent.clientHeight : 360;

    var chars = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ0123456789МСБ55115XYZ@#$%&*+=-<>ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿ';
    var fontSize = 18;
    var columns = Math.max(10, Math.floor(canvas.width / fontSize));
    var drops = [];
    for (var i = 0; i < columns; i++) {
        drops[i] = Math.floor(Math.random() * -30);
    }

    var lastFrame = 0;
    function drawMatrix(ts) {
        msbMatrixCanvasRaf = requestAnimationFrame(drawMatrix);
        if (msbMatrixPaused || document.hidden) return;
        if (ts - lastFrame < 75) return;
        lastFrame = ts;
        ctx.fillStyle = 'rgba(1, 8, 4, 0.14)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.font = 'bold ' + fontSize + 'px monospace';
        for (var c = 0; c < drops.length; c++) {
            var ch = chars.charAt(Math.floor(Math.random() * chars.length));
            var x = c * fontSize;
            var y = drops[c] * fontSize;
            ctx.fillStyle = (Math.random() > 0.85) ? '#dcfce7' : '#22c55e';
            ctx.fillText(ch, x, y);
            if (y > canvas.height && Math.random() > 0.972) {
                drops[c] = 0;
            }
            drops[c]++;
        }
    }
    msbMatrixCanvasRaf = requestAnimationFrame(drawMatrix);
}

function stopMatrixSymbolsRain() {
    if (msbMatrixCanvasRaf) {
        cancelAnimationFrame(msbMatrixCanvasRaf);
        msbMatrixCanvasRaf = null;
    }
}

function toggleMatrixCreditsPause() {
    var roll = document.getElementById('msb-matrix-credits-roll');
    var badge = document.getElementById('msb-matrix-pause-badge');
    var isCurrentlyPaused = roll && roll.style.animationPlayState === 'paused';
    var nextPaused = !isCurrentlyPaused;
    if (roll) roll.style.animationPlayState = nextPaused ? 'paused' : 'running';
    if (badge) {
        badge.textContent = nextPaused ? '⏸ ПАУЗА (нажмите, чтобы продолжить)' : '▶️ ИДЁТ ЭФИР (нажмите для паузы)';
        badge.classList.toggle('is-paused', nextPaused);
    }
}

window.toggleMatrixCreditsPause = toggleMatrixCreditsPause;
function revealSystemDirectoryList() {
    var spaceView = document.getElementById('msb-space-stage-view');
    var infoView = document.getElementById('msb-space-info-view');
    var listView = document.getElementById('msb-space-list-view');
    if (spaceView) spaceView.style.display = 'none';
    if (infoView) infoView.style.display = 'none';
    if (listView) listView.style.display = 'flex';
    if (!msbMatrixCanvasRaf) {
        startMatrixSymbolsRain();
    }
}

function revealSpaceInfoPlanetView() {
    var spaceView = document.getElementById('msb-space-stage-view');
    var listView = document.getElementById('msb-space-list-view');
    var infoView = document.getElementById('msb-space-info-view');
    if (spaceView) spaceView.style.display = 'none';
    if (listView) listView.style.display = 'none';
    if (infoView) infoView.style.display = 'flex';

    msbMatrixPaused = false;
    var roll = document.getElementById('msb-matrix-credits-roll');
    var badge = document.getElementById('msb-matrix-pause-badge');
    if (roll) roll.style.animationPlayState = 'running';
    if (badge) {
        badge.textContent = '▶️ ИДЁТ ЭФИР (нажмите для паузы)';
        badge.classList.remove('is-paused');
    }

    if (typeof updateBroadcastTicker === 'function') {
        try { updateBroadcastTicker(); } catch (e) {}
    }
}

function landOnWorkPlanet() {
    msbOpenedWorkFromSpace = true;
    closeSystemDirectoryModal();
    if (typeof openWorkNewWindow === 'function') {
        openWorkNewWindow();
    }
}
window.landOnWorkPlanet = landOnWorkPlanet;

function handleSpaceTopCloseBtn() {
    var spaceView = document.getElementById('msb-space-stage-view');
    if (spaceView && spaceView.style.display === 'none') {
        backToSpacePlanetsView();
        return;
    }
    closeSystemDirectoryModal();
}
window.handleSpaceTopCloseBtn = handleSpaceTopCloseBtn;

function backToSpacePlanetsView() {
    msbShipIsFlying = false;
    if (msbShipFlightTimer) {
        clearTimeout(msbShipFlightTimer);
        msbShipFlightTimer = null;
    }
    var statusBanner = document.getElementById('msb-ship-flight-banner');
    if (statusBanner) statusBanner.classList.remove('show');

    var spaceView = document.getElementById('msb-space-stage-view');
    var listView = document.getElementById('msb-space-list-view');
    var infoView = document.getElementById('msb-space-info-view');
    if (listView) listView.style.display = 'none';
    if (infoView) infoView.style.display = 'none';
    if (spaceView) spaceView.style.display = 'flex';
    setTimeout(startMatrixSymbolsRain, 40);
    setTimeout(startShipClockwisePatrol, 60);
}

window.revealSpaceInfoPlanetView = revealSpaceInfoPlanetView;

var emptyPlanetToastTimer = null;
function showEmptySectorPlanetToast(sectorTitle) {
    var box = document.getElementById('msb-empty-planet-toast');
    if (!box) return;
    box.innerHTML = '🪐 <b>' + escapeEdgeHtml(sectorTitle || 'Неизведанная планета') + '</b><br>Здесь нет бригады и бойцов';
    box.style.display = 'block';
    box.classList.add('show');
    if (emptyPlanetToastTimer) clearTimeout(emptyPlanetToastTimer);
    emptyPlanetToastTimer = setTimeout(function() {
        box.classList.remove('show');
        setTimeout(function() {
            if (!box.classList.contains('show')) box.style.display = 'none';
        }, 250);
    }, 4500);
}
window.showEmptySectorPlanetToast = showEmptySectorPlanetToast;

function updateMsbPopulationBadge(countNum) {
    var num = parseInt(countNum, 10);
    if (isNaN(num)) return;
    try { localStorage.setItem('msb_total_reg_count', String(num)); } catch (e) {}
    var el = document.getElementById('msb-planet-total-count');
    if (el) el.textContent = String(num);
}

function isCivilUserMode() {
    var u = (typeof currentUser !== 'undefined' && currentUser)
        ? String(currentUser).trim()
        : String(localStorage.getItem('journal_user') || '').trim();
    return u === 'Гражданские/Дом';
}

function refreshMsbPopulationCounter() {
    var u = getActiveChatIdentity() || '';
    fetch('/api/users/directory?user=' + encodeURIComponent(u) + '&t=' + Date.now(), { cache: 'no-store' })
        .then(function(r) { return r.json(); })
        .then(function(data) {
            if (!data) return;
            if (data.ok === false) {
                var listEl = document.getElementById('msb-sys-dir-list');
                if (listEl) {
                    listEl.innerHTML = '<div style="text-align:center;color:#facc15;padding:16px;">⚠️ Обновите вход в аккаунт (выйдите и войдите снова)</div>';
                }
                return;
            }
            var usersRaw = Array.isArray(data.users) ? data.users : [];
            if (isCivilUserMode()) {
                usersRaw = usersRaw.filter(function(x) {
                    return x && String(x.unit || '').trim() === 'Гражданские/Дом';
                });
                window._msbLastSystemUsers = usersRaw;
                renderSystemDirectoryItems(usersRaw);
                updateMsbPopulationBadge(usersRaw.length);
                return;
            }
            window._msbLastSystemUsers = usersRaw;
            renderSystemDirectoryItems(usersRaw);
            var total = (typeof data.totalRegistered === 'number')
                ? data.totalRegistered
                : usersRaw.length;
            updateMsbPopulationBadge(total);
        })
        .catch(function() {});
}

function openSystemDirectoryModal() {
    chatUser = getActiveChatIdentity();
    if (!chatUser) return;
    if (typeof msbEnsureStreamStyles === 'function') msbEnsureStreamStyles();
    var cachedCount = localStorage.getItem('msb_total_reg_count') || '…';
    var modal = document.getElementById('msb-system-directory-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'msb-system-directory-modal';
        modal.className = 'msb-space-overlay';

        modal.innerHTML = [
            '<canvas id="msb-matrix-canvas" class="msb-space-matrix-bg-canvas"></canvas>',
            '<button type="button" class="msb-space-close-btn" onclick="handleSpaceTopCloseBtn()">✖ Закрыть</button>',

            '<div id="msb-space-stage-view" class="msb-space-stage">',
            '  <div class="msb-space-hint">Выберите планету для посадки корабля</div>',
            '  <div id="msb-planets-cosmos-box" class="msb-planets-cosmos-box">',

            '    <div class="msb-planet-orbit-item planet-left planet-profile-user" onclick="flyShipToPlanetAndOpen(this, landOnProfilePlanet)">',
            '      <div class="msb-real-planet msb-svg-planet-wrap" style="width:68px;height:68px;">',
            '        <svg viewBox="0 0 100 100"><defs><radialGradient id="plProf" cx="32%" cy="28%" r="70%"><stop offset="0%" stop-color="#bae6fd"/><stop offset="45%" stop-color="#0284c7"/><stop offset="100%" stop-color="#082f49"/></radialGradient></defs>',
            '        <circle cx="50" cy="50" r="44" fill="url(#plProf)" stroke="#38bdf8" stroke-width="1.5"/>',
            '        <ellipse cx="50" cy="50" rx="43" ry="14" fill="none" stroke="rgba(186,230,253,0.45)" stroke-width="1.5" transform="rotate(-18 50 50)"/>',
            '        <circle cx="34" cy="36" r="6" fill="rgba(255,255,255,0.22)"/><circle cx="64" cy="60" r="9" fill="rgba(8,47,73,0.45)"/></svg>',
            '      </div>',
            '      <span class="msb-profile-planet-label">Мой профиль</span>',
            '    </div>',

            '    <div class="msb-planet-orbit-item planet-right" onclick="flyShipToPlanetAndOpen(this, function(){ showEmptySectorPlanetToast(\'Дальняя планета\'); })">',
            '      <div class="msb-real-planet msb-svg-planet-wrap" style="width:66px;height:66px;">',
            '        <svg viewBox="0 0 120 100"><defs><radialGradient id="plSat" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fed7aa"/><stop offset="55%" stop-color="#c2410c"/><stop offset="100%" stop-color="#431407"/></radialGradient></defs>',
            '        <ellipse cx="60" cy="50" rx="55" ry="15" fill="none" stroke="rgba(251,146,60,0.65)" stroke-width="4" transform="rotate(-22 60 50)"/>',
            '        <circle cx="60" cy="50" r="32" fill="url(#plSat)"/>',
            '        <path d="M 8 66 Q 60 82 112 34" fill="none" stroke="rgba(253,186,116,0.85)" stroke-width="3.5" stroke-linecap="round"/></svg>',
            '      </div>',
            '      <span class="msb-info-planet-label" style="color:#fdba74!important;">Сектор-9</span>',
            '    </div>',

            '    <div class="msb-planet-orbit-item planet-info-msb" onclick="flyShipToPlanetAndOpen(this, revealSpaceInfoPlanetView)">',
            '      <div class="msb-real-planet msb-svg-planet-wrap" style="width:68px;height:68px;">',
            '        <svg viewBox="0 0 100 100"><defs><radialGradient id="plInfo" cx="32%" cy="28%" r="70%"><stop offset="0%" stop-color="#f3e8ff"/><stop offset="48%" stop-color="#9333ea"/><stop offset="100%" stop-color="#2e1065"/></radialGradient></defs>',
            '        <circle cx="50" cy="50" r="44" fill="url(#plInfo)" stroke="#c084fc" stroke-width="1.5"/>',
            '        <path d="M16 42 Q50 28 84 42 M14 58 Q50 72 86 58" fill="none" stroke="rgba(243,232,255,0.4)" stroke-width="2.5"/>',
            '        <circle cx="66" cy="34" r="5" fill="#e879f9" opacity="0.75"/></svg>',
            '      </div>',
            '      <span class="msb-info-planet-label">Информация МСБ-55115</span>',
            '    </div>',

            '    <div class="msb-planet-orbit-item planet-work-user" onclick="flyShipToPlanetAndOpen(this, landOnWorkPlanet)">',
            '      <div class="msb-real-planet msb-svg-planet-wrap" style="width:68px;height:68px;">',
            '        <svg viewBox="0 0 100 100"><defs><radialGradient id="plWork" cx="32%" cy="28%" r="70%"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#d97706"/><stop offset="100%" stop-color="#451a03"/></radialGradient></defs>',
            '        <circle cx="50" cy="50" r="44" fill="url(#plWork)" stroke="#facc15" stroke-width="1.5"/>',
            '        <circle cx="35" cy="38" r="8" fill="rgba(120,53,15,0.35)"/><circle cx="62" cy="56" r="11" fill="rgba(120,53,15,0.4)"/><circle cx="48" cy="68" r="5" fill="rgba(254,240,138,0.45)"/></svg>',
            '      </div>',
            '      <span class="msb-work-planet-label">Работа</span>',
            '    </div>',

            '    <div class="msb-planet-orbit-item planet-stream-msb" onclick="flyShipToPlanetAndOpen(this, landOnStreamPlanet)">',
            '      <div class="msb-real-planet msb-svg-planet-wrap" style="width:72px;height:72px;">',
            '        <svg viewBox="0 0 100 100"><defs><radialGradient id="plStrm" cx="32%" cy="28%" r="70%"><stop offset="0%" stop-color="#fecdd3"/><stop offset="48%" stop-color="#e11d48"/><stop offset="100%" stop-color="#4c0519"/></radialGradient></defs>',
            '        <circle cx="50" cy="50" r="42" fill="url(#plStrm)" stroke="#fb7185" stroke-width="1.8"/>',
            '        <circle cx="50" cy="50" r="47" fill="none" stroke="#fda4af" stroke-width="1.2" stroke-dasharray="6 5"><animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="9s" repeatCount="indefinite"/></circle>',
            '        <polygon points="44,38 64,50 44,62" fill="#fff" opacity="0.88"/></svg>',
            '      </div>',
            '      <span class="msb-stream-planet-label">Стрим</span>',
            '    </div>',

            '    <div class="msb-planet-main-wrap" onclick="flyShipToPlanetAndOpen(this, revealSystemDirectoryList)">',
            '      <div class="msb-real-planet msb-svg-planet-wrap" style="width:128px;height:128px;">',
            '        <svg viewBox="0 0 140 140"><defs><radialGradient id="plEarth" cx="34%" cy="30%" r="68%"><stop offset="0%" stop-color="#6ee7b7"/><stop offset="45%" stop-color="#059669"/><stop offset="80%" stop-color="#064e3b"/><stop offset="100%" stop-color="#022c22"/></radialGradient></defs>',
            '        <circle cx="70" cy="70" r="64" fill="url(#plEarth)" stroke="#4ade80" stroke-width="2.2"/>',
            '        <path d="M35 45 Q55 30 75 48 T108 55 Q95 82 70 78 T32 65 Z" fill="rgba(74,222,128,0.32)"/>',
            '        <path d="M45 92 Q70 84 95 98 Q78 118 52 110 Z" fill="rgba(167,243,208,0.25)"/>',
            '        <circle cx="70" cy="70" r="67" fill="none" stroke="rgba(74,222,128,0.35)" stroke-width="2"/></svg>',
            '        <div class="msb-planet-inside-stat">',
            '          <span class="msb-stat-caption">Нас уже:</span>',
            '          <span id="msb-planet-total-count" class="msb-stat-number">' + cachedCount + '</span>',
            '        </div>',
            '      </div>',
            '      <div class="msb-planet-label">МСБ-55115</div>',
            '    </div>',
            '    <div id="msb-cosmos-spaceship" class="msb-cosmos-spaceship" style="opacity:0;">',
            '      <span class="msb-ship-body">🚀</span>',
            '      <span class="msb-ship-flame"></span>',
            '    </div>',
            '  </div>',
            '  <div id="msb-ship-flight-banner" class="msb-ship-flight-banner">🚀 Полёт к планете...</div>',
            '  <div id="msb-empty-planet-toast" class="msb-empty-planet-toast" style="display:none;">Здесь нет бригады и бойцов</div>',
            '</div>',

            '<div id="msb-space-list-view" class="modal-box msb-themed-card msb-space-list-card" style="display:none;">',
            '  <h3 class="msb-themed-title" style="gap:8px;">',
            '    <button type="button" class="msb-space-back-planet-btn" onclick="backToSpacePlanetsView()" title="К планетам">🪐</button>',
            '    <span id="msb-sys-list-header-title" style="flex:1; text-align:left;">Кто в системе МСБ-55115</span>',
            '    <button type="button" class="modal-close" onclick="backToSpacePlanetsView()">&times;</button>',
            '  </h3>',
            '  <div class="msb-sys-search-wrap">',
            '    <input type="text" id="msb-sys-dir-search" class="msb-sys-search-input" placeholder="🔍 Поиск по позывному или роте..." oninput="filterSystemDirectoryList()">',
            '  </div>',
            '  <div id="msb-sys-dir-list" class="modal-list" style="max-height:58vh;"></div>',
            '</div>',

            '<div id="msb-space-info-view" class="modal-box msb-themed-card msb-space-info-card" style="display:none;">',
            '  <h3 class="msb-themed-title" style="gap:8px; margin-bottom:8px;">',
            '    <button type="button" class="msb-space-back-planet-btn" onclick="backToSpacePlanetsView()" title="К планетам">🪐</button>',
            '    <span style="flex:1; text-align:left;">📡 Информация МСБ-55115</span>',
            '    <button type="button" class="modal-close" onclick="backToSpacePlanetsView()">&times;</button>',
            '  </h3>',
            '  <div id="msb-matrix-pause-badge" class="msb-matrix-pause-badge" onclick="toggleMatrixCreditsPause()">▶️ ИДЁТ ЭФИР (нажмите для паузы)</div>',
            '  <div class="msb-matrix-credits-viewport matrix-transparent-box" onclick="toggleMatrixCreditsPause()">',
            '    <div id="msb-matrix-credits-roll" class="msb-matrix-credits-roll"></div>',
            '  </div>',
            '</div>'
        ].join('');

        document.body.appendChild(modal);
    }

    backToSpacePlanetsView();
    var toastEl = document.getElementById('msb-empty-planet-toast');
    if (toastEl) {
        toastEl.classList.remove('show');
        toastEl.style.display = 'none';
    }
    var listEl = document.getElementById('msb-sys-dir-list');
    var searchInp = document.getElementById('msb-sys-dir-search');
    if (searchInp) searchInp.value = '';
    var civilNow = isCivilUserMode();
    var workPlanetEl = modal.querySelector('.planet-work-user');
    if (workPlanetEl) workPlanetEl.style.display = civilNow ? 'none' : 'flex';
    var mainPlanetLbl = modal.querySelector('.msb-planet-label');
    if (mainPlanetLbl) mainPlanetLbl.textContent = civilNow ? 'МЫ' : 'МСБ-55115';
    var sysListTitle = document.getElementById('msb-sys-list-header-title');
    if (sysListTitle) sysListTitle.textContent = civilNow ? 'Кто в системе МЫ' : 'Кто в системе МСБ-55115';
    if (listEl) listEl.innerHTML = '<div style="text-align:center;color:#94a3b8;padding:16px;">' + (civilNow ? 'Загрузка списка...' : 'Загрузка списка бойцов...') + '</div>';
    modal.style.display = 'flex';

    refreshMsbPopulationCounter();
}
window.closeSystemDirectoryModal = closeSystemDirectoryModal;
window.revealSystemDirectoryList = revealSystemDirectoryList;
window.backToSpacePlanetsView = backToSpacePlanetsView;


function filterSystemDirectoryList() {
    var q = String((document.getElementById('msb-sys-dir-search') || {}).value || '').trim().toLowerCase();
    var all = Array.isArray(window._msbLastSystemUsers) ? window._msbLastSystemUsers : [];
    if (!q) return renderSystemDirectoryItems(all);
    var filtered = all.filter(function(u) {
        return String(u.username || '').toLowerCase().indexOf(q) !== -1 ||
               String(u.unit || '').toLowerCase().indexOf(q) !== -1;
    });
    renderSystemDirectoryItems(filtered);
}

function renderSystemDirectoryItems(usersArr) {
    var listEl = document.getElementById('msb-sys-dir-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    if (isCivilUserMode()) {
        usersArr = (Array.isArray(usersArr) ? usersArr : []).filter(function(u) {
            return u && String(u.unit || '').trim() === 'Гражданские/Дом';
        });
    }
    var meLow = String(chatUser || '').trim().toLowerCase();
    var myFriendKeys = new Set(
        (Array.isArray(friendsList) ? friendsList : [])
            .filter(function(f) { return f && !f.isGroup; })
            .map(function(f) { return String(f.name || '').trim().toLowerCase(); })
    );
    var sorted = usersArr.slice().sort(function(a, b) {
        if (a.online !== b.online) return a.online ? -1 : 1;
        return Number(b.lastSeenTs || 0) - Number(a.lastSeenTs || 0);
    });

    if (sorted.length === 0) {
        listEl.innerHTML = '<div style="text-align:center;color:#94a3b8;padding:16px;">Никого не найдено</div>';
        return;
    }

    sorted.forEach(function(u) {
        var uLow = String(u.username || '').trim().toLowerCase();
        var isMe = (uLow === meLow);
        var isFriend = myFriendKeys.has(uLow);
        var safeName = String(u.username || '').replace(/'/g, "\\'");
        var unitBadge = u.unit ? (' <span class="friend-unit-pill">' + escapeEdgeHtml(u.unit) + '</span>') : '';
        var statusTxt = u.online ? '<span style="color:#4ade80;font-weight:700;">🟢 в сети</span>' : '<span style="color:#94a3b8;">⚫ не в сети</span>';

        var avData = getCachedUserAvatar(u.username, u.avatarHash || '');
        var dotHTML = '<span class="online-dot ' + (u.online ? 'online' : 'offline') + '"></span>';
        var avClass = 'avatar friend-list-avatar' + (u.online ? ' friend-avatar-online' : '');
        var avInner = (avData
            ? ('<img src="' + avData + '" alt="av">')
            : escapeEdgeHtml(String(u.username || '?').substring(0, 2).toUpperCase())) + dotHTML;

        var actionBtn = '';
        if (isMe) {
            actionBtn = '<span style="font-size:12px;color:#facc15;font-weight:800;">Это вы</span>';
        } else if (isFriend) {
            actionBtn = '<button type="button" class="msb-dir-act-btn chat" onclick="document.getElementById(\'msb-system-directory-modal\').style.display=\'none\'; openMessengerWindow(\'' + safeName + '\')">💬 Чат</button>';
        } else {
            actionBtn = '<button type="button" class="msb-dir-act-btn add" onclick="sendFriendRequestDirect(\'' + safeName + '\', this)">➕ Друзья</button>';
        }

        var row = document.createElement('div');
        row.className = 'modal-item';
        row.style.cursor = 'default';
        row.innerHTML =
            '<div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">' +
                '<div class="' + avClass + '" style="width:42px;height:42px;min-width:42px;cursor:pointer;" onclick="event.stopPropagation(); openAvatarInViewer(this, \'' + safeName + '\')">' + avInner + '</div>' +
                '<div style="display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;">' +
                    '<div style="font-weight:700;font-size:15px;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeEdgeHtml(u.username) + unitBadge + '</div>' +
                    '<div style="font-size:12px;">' + statusTxt + '</div>' +
                '</div>' +
            '</div>' +
            actionBtn;
        listEl.appendChild(row);
    });
}

function sendFriendRequestDirect(targetName, btnEl) {
    chatUser = getActiveChatIdentity();
    if (!chatUser || !targetName) return;
    if (btnEl) {
        btnEl.disabled = true;
        btnEl.textContent = '⏳...';
    }
    fetch('/api/friends/request/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: chatUser, to: targetName })
    })
    .then(function(r) { return r.json(); })
    .then(function(d) {
        if (d && d.success) {
            if (btnEl) btnEl.textContent = '✅ Отправлено';
            loadFriendsAndRequests(true);
        } else {
            if (btnEl) { btnEl.disabled = false; btnEl.textContent = '➕ Друзья'; }
            alert('❌ ' + (d && d.message ? d.message : 'Ошибка'));
        }
    }).catch(function() {
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = '➕ Друзья'; }
    });
}

window.closeSidebarDotsMenu = closeSidebarDotsMenu;
window.openSystemDirectoryModal = openSystemDirectoryModal;
window.filterSystemDirectoryList = filterSystemDirectoryList;
window.sendFriendRequestDirect = sendFriendRequestDirect;

function ensureContactsDirectoryBanner() {
    setupSidebarSearchAndDotsMenu();
    var box = document.getElementById('friends-box');
    if (!box || !box.parentElement) return;
    if (document.getElementById('msb-contacts-directory-title')) return;

    var banner = document.createElement('div');
    banner.id = 'msb-contacts-directory-title';
    banner.className = 'msb-directory-header';
    banner.innerHTML =
        '<span class="msb-dir-line"></span>' +
        '<span class="msb-dir-pill">📖 Мой справочник контактов</span>' +
        '<span class="msb-dir-line"></span>';

    box.parentElement.insertBefore(banner, box);
}

function renderFriends() {
    chatUser = getActiveChatIdentity();
    var box = document.getElementById('friends-box');
    if (!box || !chatUser) return;
    ensureContactsDirectoryBanner();

    var sortedFriends = friendsList.slice().sort(function(a, b) {
        return getFriendActivityScore(b) - getFriendActivityScore(a);
    });

    var sig = String(currentRoomId || '') + '||' + sortedFriends.map(function(f) {
        var rId = f.isGroup ? f.id : makeDirectRoomId(chatUser, f.name);
        var typersCount = getActiveTypersForRoom(rId, f.isGroup ? '' : f.name).length;
        return [
            f.isGroup ? f.id : f.name,
            f.online ? 1 : 0,
            f.unread || 0,
            typersCount,
            f.lastMessage || f.lastMsg || '',
            f.time || f.lastTime || '',
            f.lastSeen || '',
            f.avatar ? f.avatar.length : 0
        ].join(':');
    }).join(';');

    if (sig === lastFriendsRenderSig) return;
    lastFriendsRenderSig = sig;

    box.innerHTML = '';
    if (sortedFriends.length === 0) {
        box.innerHTML = '<div style="padding:20px; text-align:center; color:#64748b; font-size:13px;">Список друзей пуст</div>';
        return;
    }
    var frag = document.createDocumentFragment();
    sortedFriends.forEach(function(friend) {

        var activeId = friend.isGroup ? friend.id : makeDirectRoomId(chatUser, friend.name);
        var isActive = currentRoomId && currentRoomId === activeId;
        var item = document.createElement('div');
        item.className = 'friend-item ' + (isActive ? 'active' : '');
        item.onclick = function() { selectChat(friend); };
        var lastTextVal = friend.lastMessage || friend.lastMsg || '';
        var lastTimeVal = friend.time || friend.lastTime || '';
        var pendingInThisRoom = getMergedPendingForRoom(String(activeId || '').trim().toLowerCase());
        if (pendingInThisRoom.length > 0) {
            var lastPend = pendingInThisRoom[pendingInThisRoom.length - 1];
            lastTextVal = '⏳ ' + (
                lastPend.type === 'audio' ? 'Голосовое...' :
                lastPend.type === 'video' ? 'Кружок...' :
                lastPend.type === 'file'  ? 'Файл...' : (lastPend.text || 'Отправка...')
            );
        }

        if (!lastTextVal || lastTextVal === 'Нет сообщений') {
            if (!window._msbLastMsgMem) window._msbLastMsgMem = {};
            var memHit = window._msbLastMsgMem[activeId];
            if (!memHit) {
                try {
                    var locRaw = localStorage.getItem('msb_cache_room_' + activeId);
                    var locArr = locRaw ? JSON.parse(locRaw) : [];
                    if (locArr.length > 0) {
                        var lm = locArr[locArr.length - 1];
                        memHit = {
                            txt: lm.type === 'audio' ? '🎙️ Голосовое' :
                                 lm.type === 'video' ? '🎥 Кружок' :
                                 lm.type === 'file' ? '📎 Файл' : (lm.text || ''),
                            tm: lm.time || ''
                        };
                        window._msbLastMsgMem[activeId] = memHit;
                    } else {
                        window._msbLastMsgMem[activeId] = { empty: true };
                    }
                } catch (e) {}
            }
            if (memHit && !memHit.empty) {
                lastTextVal = memHit.txt || lastTextVal;
                lastTimeVal = memHit.tm || lastTimeVal;
            }
        }


        var hasUnread = (friend.unread > 0 && !isActive);
        var badgeHTML = hasUnread ? ('<div class="unread-badge">' + friend.unread + '</div>') : '';
        var unitTag = (!friend.isGroup && friend.unit) ? (' <span class="friend-unit-pill">' + escapeEdgeHtml(friend.unit) + '</span>') : '';
        var groupIcon = friend.isGroup ? '👥 ' : '';
        var displayName = groupIcon + escapeEdgeHtml(friend.name) + unitTag;

        var activeTypers = getActiveTypersForRoom(activeId, friend.isGroup ? '' : friend.name);
        var subLineHTML = '';
        if (activeTypers.length > 0) {
            var typingText = friend.isGroup
                ? ('✍️ ' + escapeEdgeHtml(activeTypers.join(', ')) + ' набирает...')
                : '✍️ набирает сообщение...';
            subLineHTML = '<div class="friend-typing-green">' + typingText + '</div>';
        } else {
            var previewMsg = lastTextVal || 'Нет сообщений';
            var msgColorStyle = hasUnread ? ' style="color:#4ade80; font-weight:700;"' : '';
            subLineHTML = '<div class="friend-last-msg"' + msgColorStyle + '>' + escapeEdgeHtml(previewMsg) + '</div>';
        }

        var isOnline = !friend.isGroup && (Boolean(friend.online) || activeTypers.length > 0);

        // Справа под звонками показываем по факту активность самого собеседника (независимо от ваших сообщений)
        var timeHTML = '';
        if (friend.isGroup) {
            var grpTime = formatFriendListTimeMax(lastTimeVal);
            timeHTML = grpTime ? ('<span class="friend-time-label">' + escapeEdgeHtml(grpTime) + '</span>') : '';
        } else if (isOnline) {
            timeHTML = '<span class="friend-time-label is-online-now">в сети</span>';
        } else {
            var dtSeen = (Number(friend.lastSeenTs || 0) > 0)
                ? new Date(Number(friend.lastSeenTs))
                : (friend.lastSeen ? parseMsbRuDateTime(friend.lastSeen) : null);
            var partnerSeenLabel = '';
            if (dtSeen && !isNaN(dtSeen.getTime())) {
                var nowD = new Date();
                var todayMidnight = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate()).getTime();
                var seenMidnight = new Date(dtSeen.getFullYear(), dtSeen.getMonth(), dtSeen.getDate()).getTime();
                var diffDays = Math.round((todayMidnight - seenMidnight) / 86400000);

                if (diffDays <= 0) {
                    partnerSeenLabel = String(dtSeen.getHours()).padStart(2, '0') + ':' + String(dtSeen.getMinutes()).padStart(2, '0');
                } else if (diffDays === 1) {
                    partnerSeenLabel = 'вчера';
                } else if (diffDays < 7) {
                    partnerSeenLabel = dtSeen.getDate() + ' ' + RU_SHORT_MONTHS[dtSeen.getMonth()];
                } else {
                    partnerSeenLabel = 'давно';
                }
            } else {
                partnerSeenLabel = 'давно';
            }
            timeHTML = '<span class="friend-time-label">' + escapeEdgeHtml(partnerSeenLabel) + '</span>';
        }
        var dotHTML = !friend.isGroup ? ('<span class="online-dot ' + (isOnline ? 'online' : 'offline') + '"></span>') : '';
        var avClass = 'avatar friend-list-avatar' + (isOnline ? ' friend-avatar-online' : '');
        var avInner = (friend.avatar ? ('<img src="' + friend.avatar + '" alt="av">') : escapeEdgeHtml(friend.name.substring(0, 2).toUpperCase())) + dotHTML;

        var friendDataEscaped = JSON.stringify({
            id: friend.id,
            name: friend.name,
            isGroup: friend.isGroup,
            avatarHash: friend.avatarHash || '',
            online: isOnline,
            lastSeen: friend.lastSeen || ''
        }).replace(/"/g, '&quot;');

        var safeNameJs = String(friend.name || '').replace(/'/g, "\\'");
        var callBtnsHTML =
            '<div class="friend-calls-row">' +
                '<button class="friend-call-mini" onclick="event.stopPropagation(); triggerCallInDev(\'Аудиозвонок\', \'' + safeNameJs + '\')" title="Аудиозвонок">' + MSB_UI_SVGS.phone + '</button>' +
                '<button class="friend-call-mini" onclick="event.stopPropagation(); triggerCallInDev(\'Видеозвонок\', \'' + safeNameJs + '\')" title="Видеозвонок">' + MSB_UI_SVGS.video + '</button>' +
            '</div>';
        var delBtnHTML = '<button class="delete-friend-btn" onclick="deleteFriend(' + friendDataEscaped + ', event)">&times;</button>';

        item.innerHTML =
            '<div class="friend-info">' +
                '<div class="' + avClass + '" onclick="event.stopPropagation(); openAvatarInViewer(this, \'' + safeNameJs + '\')">' + avInner + '</div>' +
                '<div class="friend-meta">' +
                    '<div class="friend-name">' + displayName + '</div>' +
                    subLineHTML +
                '</div>' +
            '</div>' +
            '<div class="friend-right-col">' +
                callBtnsHTML +
                '<div class="friend-time-badge-row">' + timeHTML + badgeHTML + '</div>' +
            '</div>' +
            delBtnHTML;
        frag.appendChild(item);

    });
    box.appendChild(frag);
}




function openCreateGroupModal() {
    document.getElementById('group-modal').style.display = 'flex';
}

function closeGroupModal() {
    document.getElementById('group-modal').style.display = 'none';
}
function submitCreateGroup() {
    chatUser = getActiveChatIdentity();
    var nameInput = document.getElementById('group-name-input');
    var membersInput = document.getElementById('group-members-input');
    var gName = nameInput.value.trim();
    var gMembersRaw = membersInput.value.trim();
    if (!gName || !gMembersRaw || !chatUser) {
        return alert("Заполните поля!");
    }
    var memberArray = gMembersRaw.split(',').map(function(m) {
        return m.trim();
    }).filter(function(m) {
        return m !== '';
    });
    fetch('/api/groups/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creator: chatUser, groupName: gName, members: memberArray })
    })
    .then(function(res) { return res.json(); })
    .then(function(data) {
        if (data.success) {
            nameInput.value = '';
            membersInput.value = '';
            closeGroupModal();
            loadFriendsAndRequests(true);
        }
    });
}

function deleteFriend(friendObj, event) {
    chatUser = getActiveChatIdentity();
    if (event) event.stopPropagation();
    if (!chatUser) return;
    if (friendObj.isGroup) {
        if (!confirm('Покинуть и удалить конференцию "' + friendObj.name + '" у себя из списка?')) return;
        fetch('/api/groups/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ groupId: friendObj.id, user: chatUser })
        }).then(function() {
            if (isCurrentGroup && currentRoomId === friendObj.id) resetChatArea();
            loadFriendsAndRequests(true);
        });
        return;
    }
    if (!confirm('Удалить ' + friendObj.name + ' из контактов?')) return;
    var targetLow = String(friendObj.name || '').trim().toLowerCase();
    friendsList = friendsList.filter(function(f) {
        return f.isGroup || String(f.name || '').trim().toLowerCase() !== targetLow;
    });
    try {
        var slim = friendsList.map(function(x) { return Object.assign({}, x, { avatar: '' }); });
        localStorage.setItem('msb_cache_friends_' + chatUser.toLowerCase(), JSON.stringify(slim));
    } catch (e) {}
    lastFriendsRenderSig = '';
    renderFriends();

    if (!isCurrentGroup && currentPartner && currentPartner.toLowerCase() === targetLow) {
        resetChatArea();
    }
    fetch('/api/friends/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: chatUser, target: friendObj.name })
    }).then(function() {
        loadFriendsAndRequests(true);
    });
}

var msgFetchAbortCtrl = null;
var lastMarkReadMap = {};

function resetChatArea() {
    if (msgFetchAbortCtrl) {
        try { msgFetchAbortCtrl.abort(); } catch (e) {}
        msgFetchAbortCtrl = null;
    }
    isFetchingMessages = false;
    currentPartner = null;
    currentRoomId = null;
    isCurrentGroup = false;
    cancelReply();
    clearNetworkErrorBanner();
    lastMessagesCount = -1;
    renderedMsgIds.clear();
    document.getElementById('partner-display-name').textContent = "Чат не выбран";
    renderAvatarElement(document.getElementById('partner-avatar'), '', '');
    var tInput = document.getElementById('text-input');
    if (tInput) {
        tInput.setAttribute('disabled', 'true');
        tInput.placeholder = "Сообщение...";
    }
    var mDiv = getMessagesDiv();
    if (mDiv) {
        mDiv.innerHTML = '<div class="chat-placeholder">Выберите контакт или конференцию слева.</div>';
    }
    ensureChatClearTrashBtn();
    updateTopBackButtonVisibility();
}

function selectChat(itemObj) {
    chatUser = getActiveChatIdentity();
    if (msgFetchAbortCtrl) {
        try { msgFetchAbortCtrl.abort(); } catch (e) {}
        msgFetchAbortCtrl = null;
    }
    isFetchingMessages = false;

    if (itemObj.isGroup) {
        currentPartner = itemObj.name;
        currentRoomId = String(itemObj.id || '').trim().toLowerCase();
        isCurrentGroup = true;
    } else {
        currentPartner = itemObj.name;
        isCurrentGroup = false;
        currentRoomId = makeDirectRoomId(chatUser, currentPartner);
    }

    document.getElementById('partner-display-name').textContent = currentPartner;
    var avUrl = itemObj.avatar || (!itemObj.isGroup ? getCachedUserAvatar(currentPartner, itemObj.avatarHash || '') : '');
    renderAvatarElement(document.getElementById('partner-avatar'), currentPartner, avUrl);
    partnerLastSeenCache = itemObj.lastSeen || '';
    renderPartnerPresenceHeader(Boolean(itemObj.online), partnerLastSeenCache, null);
    ensureChatClearTrashBtn();
    syncMessengerWeakBanner(Boolean(window.msbIsWeakNetwork));
    chatVisibleLimit = 45;
    lastMessagesCount = -1;
    renderedMsgIds.clear();
    cancelReply();
    clearNetworkErrorBanner();
    var tInput = document.getElementById('text-input');
    if (tInput) {
        tInput.removeAttribute('disabled');
        tInput.disabled = false;
        tInput.placeholder = "Написать сообщение...";
    }
    if (window.innerWidth < 768) {
        var sb = document.getElementById('app-sidebar');
        if (sb) sb.classList.add('hidden');
    }
    updateTopBackButtonVisibility();
    var mDiv = getMessagesDiv();
    if (mDiv) mDiv.innerHTML = '';

    friendsList.forEach(function(f) {
        var fid = f.isGroup ? f.id : makeDirectRoomId(chatUser, f.name);
        if (fid === currentRoomId) f.unread = 0;
    });
    updateTotalUnreadBadge();
    renderFriends();
    renderPendingBubbles();

    requestAnimationFrame(function() {
        renderPendingBubbles();
        fetchMessages();
        markChatAsRead(currentRoomId);
    });
    setTimeout(renderPendingBubbles, 200);
    setTimeout(renderPendingBubbles, 600);
}
function closeChatMobile() {
    resetChatArea();
    var sb = document.getElementById('app-sidebar');
    if (sb) sb.classList.remove('hidden');
    updateTopBackButtonVisibility();
    lastFriendsRenderSig = '';
    loadFriendsAndRequests(true);
}

(function initChatLeftSwipeToFriends() {
    var touchStartX = 0;
    var touchStartY = 0;
    var isLeftSwipeAllowed = false;

    document.addEventListener('touchstart', function(e) {
        if (window.innerWidth > 768) return;
        var modal = document.getElementById('messenger-modal');
        var sb = document.getElementById('app-sidebar');
        if (!modal || modal.style.display !== 'flex') return;
        if (!sb || !sb.classList.contains('hidden')) return;

        var t = e.touches.item(0);
        touchStartX = t.clientX;
        touchStartY = t.clientY;
        var isNearRightEdge = (window.innerWidth - touchStartX) <= 55;
        var isOnBubble = e.target && e.target.closest && e.target.closest('.swipe-container');
        isLeftSwipeAllowed = isNearRightEdge || !isOnBubble;
    }, { passive: true });

    document.addEventListener('touchend', function(e) {
        if (!isLeftSwipeAllowed || window.innerWidth > 768) return;
        isLeftSwipeAllowed = false;

        var t = e.changedTouches.item(0);
        var diffX = t.clientX - touchStartX;
        var diffY = Math.abs(t.clientY - touchStartY);

        if (diffX < -75 && diffY < 60) {
            closeChatMobile();
        }
    }, { passive: true });
})();



function clearNativeChatShadeForPartner(partnerTitle) {
    if (!partnerTitle) return;
    if (window.MsbNative && typeof window.MsbNative.cancelChatNotification === 'function') {
        try {
            window.MsbNative.cancelChatNotification(String(partnerTitle).trim());
            var noGroupPrefix = String(partnerTitle).replace(/^👥\s*/, '').trim();
            if (noGroupPrefix !== String(partnerTitle).trim()) {
                window.MsbNative.cancelChatNotification(noGroupPrefix);
            }
        } catch (e) {}
    }
}

function markChatAsRead(roomId) {
    chatUser = getActiveChatIdentity();
    if (!chatUser || !roomId) return;
    if (currentPartner) {
        clearNativeChatShadeForPartner(currentPartner);
    }
    var now = Date.now();
    if (lastMarkReadMap[roomId] && (now - lastMarkReadMap[roomId] < 1800)) return;
    lastMarkReadMap[roomId] = now;

    fetch('/api/messages/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: chatUser, room: roomId })
    }).catch(function() {});
}

var editingMessageId = null;
var lastKnownScrollH = 36;

function sendMessage() {
    chatUser = getActiveChatIdentity();
    var textInput = document.getElementById('text-input');
    if (!textInput) return;
    var text = textInput.value.trim();
    if (text === '' || !chatUser || !currentRoomId) return;

    if (editingMessageId) {
        var editId = editingMessageId;
        var editRoom = currentRoomId;
        editingMessageId = null;
        textInput.value = '';
        textInput.style.height = '36px';
        lastKnownScrollH = 36;
        if (stopTypingDebounce) clearTimeout(stopTypingDebounce);
        notifyServerTyping(false);
        cancelReply();

        // 1. Сразу обновляем сообщение на экране и в локальном кэше без ожидания сети
        if (typeof window.handleIncomingChatWS === 'function') {
            window.handleIncomingChatWS({
                type: 'chat_msg_edited',
                room: editRoom,
                messageId: editId,
                text: text
            });
        }

        // 2. Дублируем по WebSocket для мгновенной доставки собеседнику
        if (typeof ws !== 'undefined' && ws && ws.readyState === WebSocket.OPEN) {
            try {
                ws.send(JSON.stringify({
                    type: 'chat_edit_ws',
                    room: editRoom,
                    messageId: editId,
                    sender: chatUser,
                    text: text
                }));
            } catch (e) {}
        }

        // 3. Отправляем по HTTP с автоповтором при слабой сети
        var sendEditHttp = function(attempt) {
            fetch('/api/messages/edit', {
                method: 'POST',
                keepalive: true,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    room: editRoom,
                    messageId: editId,
                    sender: chatUser,
                    text: text
                })
            }).then(function(r) {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                loadFriendsAndRequests(true);
            }).catch(function() {
                if (attempt < 5) {
                    setTimeout(function() { sendEditHttp(attempt + 1); }, 2500);
                }
            });
        };
        sendEditHttp(1);
        return;
    }


    var qId = quotedMessageId || null;
    var qTxt = quotedMessageText || null;
    var qSnd = quotedMessageSender || null;

    textInput.value = '';
    textInput.style.height = '36px';
    lastKnownScrollH = 36;
    syncSendOrMicButton();
    if (stopTypingDebounce) clearTimeout(stopTypingDebounce);


    notifyServerTyping(false);
    cancelReply();

    enqueueChatPayload({
        sender: chatUser,
        room: currentRoomId,
        type: 'text',
        text: text,
        quoteId: qId,
        quoteText: qTxt,
        quoteSender: qSnd
    });
    textInput.focus();
}
var voiceRecTimer = null;
var voiceRecStartTs = 0;
var voiceRecDurationSec = 0;
var voiceRecCanceled = false;

function formatVoiceSec(sec) {
    var total = Math.max(0, Math.round(Number(sec) || 0));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return m + ':' + String(s).padStart(2, '0');
}

var voiceRecPaused = false;
var voiceRecAccMs = 0;
var tgRecLockedOrPaused = false;

function showInlineComposerRecordUI(show) {
    var capsule = document.getElementById('tg-capsule-wrap');
    var inputContainer = document.querySelector('#messenger-modal .input-container');
    var sendBtn = document.getElementById('send-btn');
    if (!capsule) return;

    var inlineRec = document.getElementById('tg-inline-voice-timer');
    if (!inlineRec) {
        inlineRec = document.createElement('div');
        inlineRec.id = 'tg-inline-voice-timer';
        inlineRec.className = 'tg-inline-voice-timer';
        inlineRec.innerHTML =
            '<div class="tg-rec-left-time">' +
                '<span id="tg-rec-live-dot" class="voice-rec-dot"></span>' +
                '<span id="voice-rec-clock" class="voice-rec-clock">0:00</span>' +
            '</div>' +
            '<button type="button" id="tg-rec-center-cancel" class="tg-rec-center-cancel" title="Отменить запись">' +
                '<svg width="20" height="20" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="13" stroke="#fecaca" stroke-width="2.3"/><line x1="11.5" y1="11.5" x2="20.5" y2="20.5" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/><line x1="20.5" y1="11.5" x2="11.5" y2="20.5" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/></svg>' +
            '</button>';
        capsule.insertBefore(inlineRec, sendBtn || null);

        document.getElementById('tg-rec-center-cancel').onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            cancelActiveMediaRecording();
        };
    }

    var pauseDock = document.getElementById('tg-above-send-dock');
    if (!pauseDock && inputContainer) {
        inputContainer.style.position = 'relative';
        pauseDock = document.createElement('div');
        pauseDock.id = 'tg-above-send-dock';
        pauseDock.className = 'tg-above-send-dock';
        pauseDock.innerHTML =
            '<button type="button" id="tg-above-pause-btn" class="tg-above-pause-btn msb-pause-blinking" title="Пауза записи">' +
                '<svg width="22" height="22" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="13" stroke="#fde047" stroke-width="2.2"/><rect x="12" y="10.5" width="3" height="11" rx="1.5" fill="#ffffff"/><rect x="17" y="10.5" width="3" height="11" rx="1.5" fill="#ffffff"/></svg>' +
            '</button>';
        inputContainer.appendChild(pauseDock);

        document.getElementById('tg-above-pause-btn').onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            toggleActiveRecordingPause();
        };
    }

    var camDock = document.getElementById('tg-above-cam-dock');
    if (!camDock && inputContainer) {
        inputContainer.style.position = 'relative';
        camDock = document.createElement('div');
        camDock.id = 'tg-above-cam-dock';
        camDock.className = 'tg-above-cam-dock';
        camDock.innerHTML =
            '<button type="button" id="tg-above-cam-btn" class="tg-above-cam-btn">🔄</button>';
        inputContainer.appendChild(camDock);

        document.getElementById('tg-above-cam-btn').onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            switchRoundCameraLive();
        };
    }

    var isVideoModeNow = Boolean(
        show && (
            (videoRecorder && videoRecorder.state !== 'inactive') ||
            (document.getElementById('msb-round-stage') &&
             document.getElementById('msb-round-stage').style.display === 'block')
        )
    );

    capsule.classList.toggle('is-recording-now', Boolean(show));
    inlineRec.style.display = show ? 'flex' : 'none';
    if (pauseDock) {
        pauseDock.style.display = show ? 'flex' : 'none';
    }
    if (camDock) {
        camDock.style.display = isVideoModeNow ? 'flex' : 'none';
    }

    if (show) {
        var tInput = document.getElementById('text-input');
        if (tInput) tInput.blur();
    } else {
        tgRecLockedOrPaused = false;
        voiceRecPaused = false;
        voiceRecAccMs = 0;
        var pBtn = document.getElementById('tg-above-pause-btn');
        if (pBtn) {
            pBtn.innerHTML = '<svg width="22" height="22" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="13" stroke="#fde047" stroke-width="2.2"/><rect x="12" y="10.5" width="3" height="11" rx="1.5" fill="#ffffff"/><rect x="17" y="10.5" width="3" height="11" rx="1.5" fill="#ffffff"/></svg>';
            pBtn.classList.remove('is-paused');
            pBtn.classList.add('msb-pause-blinking');
        }
        var dot = document.getElementById('tg-rec-live-dot');
        if (dot) dot.classList.remove('paused');
    }
}

function finishAndSendActiveRecording() {
    window.__msbHoldFingerDown = false;
    tgRecLockedOrPaused = false;
    if (audioRecorder && audioRecorder.state !== 'inactive') {
        toggleVoiceRecord();
    }
    if (videoRecorder && videoRecorder.state !== 'inactive') {
        toggleVideoRecord();
    }
    showInlineComposerRecordUI(false);
    syncSendOrMicButton(true);
}

function showVoiceRecordBar(show) {
    showInlineComposerRecordUI(show);
}

function cancelActiveMediaRecording() {
    window.__msbHoldFingerDown = false;
    tgRecLockedOrPaused = false;
    if (audioRecorder && audioRecorder.state !== 'inactive') {
        cancelVoiceRecord();
    }
    if (videoRecorder && videoRecorder.state !== 'inactive') {
        discardRoundRecording();
    }
    showInlineComposerRecordUI(false);
    syncSendOrMicButton(true);
}

function toggleActiveRecordingPause() {
    var pBtn = document.getElementById('tg-above-pause-btn');
    var dot = document.getElementById('tg-rec-live-dot');
    tgRecLockedOrPaused = true;

    var svgPauseIcon = '<svg width="22" height="22" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="13" stroke="#fde047" stroke-width="2.2"/><rect x="12" y="10.5" width="3" height="11" rx="1.5" fill="#ffffff"/><rect x="17" y="10.5" width="3" height="11" rx="1.5" fill="#ffffff"/></svg>';
    var svgPlayIcon = '<svg width="22" height="22" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="13" stroke="#7dd3fc" stroke-width="2.2"/><polygon points="13,10.5 22,16 13,21.5" fill="#ffffff"/></svg>';

    if (audioRecorder && audioRecorder.state !== 'inactive') {
        if (audioRecorder.state === 'recording') {
            try { audioRecorder.pause(); } catch (e) {}
            voiceRecAccMs += (Date.now() - voiceRecStartTs);
            voiceRecPaused = true;
            if (pBtn) { pBtn.innerHTML = svgPlayIcon; pBtn.classList.add('is-paused'); }
            if (dot) dot.classList.add('paused');
        } else if (audioRecorder.state === 'paused') {
            try { audioRecorder.resume(); } catch (e) {}
            voiceRecStartTs = Date.now();
            voiceRecPaused = false;
            if (pBtn) { pBtn.innerHTML = svgPauseIcon; pBtn.classList.remove('is-paused'); }
            if (dot) dot.classList.remove('paused');
        }
        syncSendOrMicButton();
        return;
    }

    if (videoRecorder && videoRecorder.state !== 'inactive') {
        toggleRoundPausePlay();
        var isVidPaused = roundRecPaused;
        if (pBtn) {
            pBtn.innerHTML = isVidPaused ? svgPlayIcon : svgPauseIcon;
            pBtn.classList.toggle('is-paused', isVidPaused);
        }
        if (dot) dot.classList.toggle('paused', isVidPaused);
        syncSendOrMicButton();
    }
}

function cancelVoiceRecord() {
    voiceRecCanceled = true;
    if (voiceRecTimer) {
        clearInterval(voiceRecTimer);
        voiceRecTimer = null;
    }
    showVoiceRecordBar(false);
    var btn = document.getElementById('voice-btn');
        if (btn) {
            btn.classList.remove('recording');
            btn.innerHTML = MSB_UI_SVGS.mic;
        }
        syncSendOrMicButton();
    if (audioRecorder && audioRecorder.state === 'recording') {
        try { audioRecorder.stop(); } catch (e) {}
    }
}

function toggleVoiceRecord() {
    chatUser = getActiveChatIdentity();
    if (!currentRoomId) return alert('Сначала выберите чат слева!');
    var btn = document.getElementById('voice-btn');

    if (audioRecorder && audioRecorder.state !== 'inactive') {
        var totalRecMs = voiceRecAccMs + (voiceRecPaused ? 0 : (Date.now() - voiceRecStartTs));
        voiceRecDurationSec = Math.max(1, Math.round(totalRecMs / 1000));
        if (voiceRecTimer) {
            clearInterval(voiceRecTimer);
            voiceRecTimer = null;
        }
        showVoiceRecordBar(false);
        audioRecorder.stop();
        if (btn) {
            btn.classList.remove('recording');
            btn.innerHTML = MSB_UI_SVGS.mic;
        }
        syncSendOrMicButton();
    } else {
        voiceRecCanceled = false;
        navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, sampleRate: 48000 }
        }).then(function(stream) {
            if (!window.__msbHoldFingerDown) {
                stream.getTracks().forEach(function(t) { t.stop(); });
                showVoiceRecordBar(false);
                syncSendOrMicButton(true);
                return;
            }
            audioChunks = new Array();
            var slowEdge = (typeof isSlowEdgeConnection === 'function') && isSlowEdgeConnection();
            var options = { audioBitsPerSecond: slowEdge ? 28000 : 40000 };
            if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) options.mimeType = 'audio/webm;codecs=opus';
            else if (MediaRecorder.isTypeSupported('audio/mp4')) options.mimeType = 'audio/mp4';

            audioRecorder = new MediaRecorder(stream, options);
            audioRecorder.ondataavailable = function(e) {
                if (e.data && e.data.size > 0) audioChunks.push(e.data);
            };
            audioRecorder.onstop = function() {
                stream.getTracks().forEach(function(track) { track.stop(); });
                if (voiceRecCanceled) {
                    voiceRecCanceled = false;
                    audioChunks = new Array();
                    return;
                }
                var readyTranscript = '';
                var rawMime = audioRecorder.mimeType || 'audio/webm';
                var cleanMime = rawMime.indexOf('mp4') !== -1 ? 'audio/mp4' : 'audio/webm';
                var ext = cleanMime === 'audio/mp4' ? 'mp4' : 'webm';
                var blob = new Blob(audioChunks, { type: cleanMime });
                if (!blob || blob.size < 100) return;
                var qId = quotedMessageId || null, qTxt = quotedMessageText || null, qSnd = quotedMessageSender || null;
                cancelReply();

                enqueueChatPayload({
                    sender: chatUser,
                    room: currentRoomId,
                    type: 'audio',
                    blob: blob,
                    fileName: 'voice_' + voiceRecDurationSec + 's.' + ext,
                    duration: voiceRecDurationSec,
                    transcript: readyTranscript,
                    quoteId: qId,
                    quoteText: qTxt,
                    quoteSender: qSnd
                });
            };

            voiceRecStartTs = Date.now();
            voiceRecAccMs = 0;
            voiceRecPaused = false;
            voiceRecDurationSec = 0;
            showVoiceRecordBar(true);
            var clockEl = document.getElementById('voice-rec-clock');
            if (clockEl) clockEl.textContent = '0:00';

            if (voiceRecTimer) clearInterval(voiceRecTimer);
            voiceRecTimer = setInterval(function() {
                if (voiceRecPaused) return;
                var curMs = voiceRecAccMs + (Date.now() - voiceRecStartTs);
                var sec = Math.floor(curMs / 1000);
                voiceRecDurationSec = sec;
                var cEl = document.getElementById('voice-rec-clock');
                if (cEl) cEl.textContent = formatVoiceSec(sec);
            }, 250);


                                   audioRecorder.start(250);


            if (btn) {
                btn.classList.add('recording');
                btn.textContent = '🛑';
            }
            syncSendOrMicButton();
        }).catch(function() {

            alert('Нет доступа к микрофону!');
        });
    }
}
window.cancelVoiceRecord = cancelVoiceRecord;


var roundCamFacing = 'user';
var roundRecCanvas = null;
var roundRecRaf = null;
var roundRecAccMs = 0;
var roundRecSegTs = 0;
var roundRecPaused = false;
var roundRecTrash = false;
var roundAudioStream = null;
var MAX_ROUND_SEC = 60;

function ensureRoundVideoStage() {
    var st = document.getElementById('msb-round-stage');
    if (st) return st;

    st = document.createElement('div');
    st.id = 'msb-round-stage';
    st.innerHTML = [
        '<svg class="msb-round-ring-svg" viewBox="0 0 120 120">',
        '  <circle class="msb-round-ring-bg" cx="60" cy="60" r="57"></circle>',
        '  <circle id="msb-round-ring-prog" class="msb-round-ring-prog" cx="60" cy="60" r="57"></circle>',
        '</svg>',
        '<div id="msb-round-time-pill" class="msb-round-time-pill">',
        '  <span class="msb-rec-dot"></span>',
        '  <span id="msb-round-time-text">0:00</span>',
        '</div>',
        '<div class="msb-round-controls-bar">',
        '  <button type="button" id="msb-round-discard" class="msb-round-ctrl-btn trash-round-btn" title="Удалить"><span class="rc-ico">🗑️</span></button>',
        '  <button type="button" id="msb-round-cam-flip" class="msb-round-ctrl-btn flip-round-btn" title="Камера"><span class="rc-ico">🔄</span></button>',
        '  <button type="button" id="msb-round-pause-play" class="msb-round-ctrl-btn pause-round-btn" title="Пауза"><span class="rc-ico">⏸</span></button>',
        '  <button type="button" id="msb-round-stop-send" class="msb-round-ctrl-btn send-round-btn" title="Отправить"><span class="rc-ico">➤</span></button>',
        '</div>'
    ].join('');

    document.body.appendChild(st);

    document.getElementById('msb-round-discard').onclick = function(e) {
        e.stopPropagation();
        discardRoundRecording();
    };
    document.getElementById('msb-round-cam-flip').onclick = function(e) {
        e.stopPropagation();
        switchRoundCameraLive();
    };
    document.getElementById('msb-round-pause-play').onclick = function(e) {
        e.stopPropagation();
        toggleRoundPausePlay();
    };
    document.getElementById('msb-round-stop-send').onclick = function(e) {
        e.stopPropagation();
        if (videoRecorder && videoRecorder.state !== 'inactive') {
            toggleVideoRecord();
        }
    };
    return st;
}
function setRoundRingProgress(frac, sec, isRec) {
    var prog = document.getElementById('msb-round-ring-prog');
    var pill = document.getElementById('msb-round-time-pill');
    var txt = document.getElementById('msb-round-time-text');
    var circ = 358.14;
    var cl = Math.max(0, Math.min(1, frac || 0));

    if (prog) {
        prog.style.strokeDashoffset = String(circ * (1 - cl));
        prog.classList.toggle('is-rec-active', Boolean(isRec && !roundRecPaused));
    }
    if (pill) {
        pill.classList.toggle('is-rec-blinking', Boolean(isRec && !roundRecPaused));
        pill.classList.toggle('is-rec-paused', Boolean(isRec && roundRecPaused));
    }
    var tot = Math.max(0, Math.floor(sec || 0));
    var mm = Math.floor(tot / 60);
    var ss = String(tot % 60).padStart(2, '0');
    if (txt) {
        txt.textContent = mm + ':' + ss;
    } else if (pill) {
        pill.innerHTML = (isRec ? '<span class="msb-rec-dot"></span>' : '') + mm + ':' + ss;
    }
}

function toggleRoundPausePlay() {
    if (!videoRecorder || videoRecorder.state === 'inactive') return;
    var pp = document.getElementById('msb-round-pause-play');

    if (videoRecorder.state === 'recording') {
        try { videoRecorder.pause(); } catch (e) {}
        roundRecAccMs += (Date.now() - roundRecSegTs);
        roundRecPaused = true;
        if (pp) pp.textContent = '▶️';
        setRoundRingProgress((roundRecAccMs / 1000) / MAX_ROUND_SEC, roundRecAccMs / 1000, true);
    } else if (videoRecorder.state === 'paused') {
        try { videoRecorder.resume(); } catch (e) {}
        roundRecSegTs = Date.now();
        roundRecPaused = false;
        if (pp) pp.textContent = '⏸';
    }
}

function discardRoundRecording() {
    roundRecTrash = true;
    var btn = document.getElementById('video-btn');
    if (btn) {
        btn.classList.remove('recording');
        btn.innerHTML = MSB_UI_SVGS.video;
    }
    if (videoRecorder && videoRecorder.state !== 'inactive') {
        try { videoRecorder.stop(); } catch (e) {}
    }
    cleanupRoundRecordingUI();
}
async function openCameraByFacing(facing) {
    var base = {
        width: { ideal: 360, max: 480 },
        height: { ideal: 360, max: 480 },
        frameRate: { ideal: 24, max: 30 }
    };
    try {
        return await navigator.mediaDevices.getUserMedia({
            video: Object.assign({}, base, { facingMode: { exact: facing } }),
            audio: false
        });
    } catch (e1) {}

    try {
        var devs = await navigator.mediaDevices.enumerateDevices();
        var cams = devs.filter(function(d) { return d.kind === 'videoinput'; });
        if (cams.length > 1) {
            var wantFront = (facing === 'user');
            var found = cams.find(function(d) {
                var l = String(d.label || '').toLowerCase();
                return wantFront
                    ? (l.indexOf('front') !== -1 || l.indexOf('user') !== -1 || l.indexOf('передн') !== -1)
                    : (l.indexOf('back') !== -1 || l.indexOf('rear') !== -1 || l.indexOf('environment') !== -1 || l.indexOf('задн') !== -1);
            });
            var pick = found || (wantFront ? cams : cams[cams.length - 1]);
            if (pick && pick.deviceId) {
                return await navigator.mediaDevices.getUserMedia({
                    video: Object.assign({}, base, { deviceId: { exact: pick.deviceId } }),
                    audio: false
                });
            }
        }
    } catch (e2) {}

    return await navigator.mediaDevices.getUserMedia({
        video: Object.assign({}, base, { facingMode: facing }),
        audio: false
    });
}

async function switchRoundCameraLive() {
    if (!videoRecorder || videoRecorder.state === 'inactive') return;
    var flip = document.getElementById('msb-round-cam-flip');
    var leftFlip = document.getElementById('tg-above-cam-btn');
    if (flip) flip.disabled = true;
    if (leftFlip) leftFlip.disabled = true;


    var next = (roundCamFacing === 'user') ? 'environment' : 'user';
    var prev = document.getElementById('video-preview');

    if (videoStreamRef) {
        videoStreamRef.getVideoTracks().forEach(function(t) { t.stop(); });
        videoStreamRef = null;
    }

    try {
        var ns = await openCameraByFacing(next);
        roundCamFacing = next;
        videoStreamRef = ns;
        if (prev) {
            prev.srcObject = ns;
            prev.classList.toggle('rear-cam', roundCamFacing === 'environment');
            await prev.play().catch(function() {});
        }
    } catch (err) {
        try {
            var fb = await openCameraByFacing(roundCamFacing);
            videoStreamRef = fb;
            if (prev) {
                prev.srcObject = fb;
                await prev.play().catch(function() {});
            }
        } catch (e) {}
    } finally {
        if (flip) flip.disabled = false;
        if (leftFlip) leftFlip.disabled = false;
    }
}


function cleanupRoundRecordingUI() {
    if (roundRecRaf) {
        cancelAnimationFrame(roundRecRaf);
        roundRecRaf = null;
    }
    roundRecPaused = false;
    roundRecAccMs = 0;

    var pp = document.getElementById('msb-round-pause-play');
    if (pp) pp.textContent = '⏸';

    var prev = document.getElementById('video-preview');
    if (prev) {
        prev.style.display = 'none';
        prev.srcObject = null;
    }
    var st = document.getElementById('msb-round-stage');
    if (st) {
        st.style.display = 'none';
        st.classList.remove('mode-rec', 'is-hold-mode');
    }
    if (videoStreamRef) {
        videoStreamRef.getTracks().forEach(function(t) { t.stop(); });
        videoStreamRef = null;
    }
    if (roundAudioStream) {
        roundAudioStream.getTracks().forEach(function(t) { t.stop(); });
        roundAudioStream = null;
    }
    syncSendOrMicButton(true);
}

function toggleVideoRecord() {
    chatUser = getActiveChatIdentity();
    if (!currentRoomId) return alert('Сначала выберите чат слева!');
    var btn = document.getElementById('video-btn');
    var prev = document.getElementById('video-preview');

    if (videoRecorder && videoRecorder.state !== 'inactive') {
        try { videoRecorder.stop(); } catch (e) {}
    if (btn) {
        btn.classList.remove('recording');
        btn.innerHTML = MSB_UI_SVGS.video;
    }
        cleanupRoundRecordingUI();
        return;
    }

    closeBigVideoRoundOverlay();
    roundCamFacing = 'user';
    roundRecPaused = false;
    roundRecTrash = false;
    roundRecAccMs = 0;

    navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1, sampleRate: 16000 },
        video: { width: { ideal: 360, max: 480 }, height: { ideal: 360, max: 480 }, frameRate: { ideal: 24, max: 30 }, facingMode: 'user' }
    }).then(function(stream) {
        if (!window.__msbHoldFingerDown) {
            stream.getTracks().forEach(function(t) { t.stop(); });
            cleanupRoundRecordingUI();
            return;
        }
        videoChunks = new Array();
        videoStreamRef = new MediaStream(stream.getVideoTracks());
        roundAudioStream = new MediaStream(stream.getAudioTracks());

        var st = ensureRoundVideoStage();
        st.classList.add('mode-rec', 'is-hold-mode');
        st.style.display = 'block';
        showInlineComposerRecordUI(true);

        var pp = document.getElementById('msb-round-pause-play');
        if (pp) pp.textContent = '⏸';
        setRoundRingProgress(0, 0, true);

        if (prev) {
            if (prev.parentElement !== st) st.insertBefore(prev, st.firstChild);
            prev.classList.remove('rear-cam');
            prev.muted = true;
            prev.setAttribute('playsinline', '');
            prev.srcObject = videoStreamRef;
            prev.style.display = 'block';
            prev.play().catch(function() {});
        }

        if (!roundRecCanvas) {
            roundRecCanvas = document.createElement('canvas');
            roundRecCanvas.width = 360;
            roundRecCanvas.height = 360;
        }
        var ctx = roundRecCanvas.getContext('2d');
        roundRecSegTs = Date.now();
        var lastRecordedRoundSec = 1;

        function drawFrameLoop() {
            if (!roundRecPaused) {
                if (prev && prev.readyState >= 2) {
                    var vw = prev.videoWidth || 360;
                    var vh = prev.videoHeight || 360;
                    var minS = Math.min(vw, vh);
                    var sx = (vw - minS) / 2;
                    var sy = (vh - minS) / 2;
                    ctx.save();
                    if (roundCamFacing === 'user') {
                        ctx.translate(360, 0);
                        ctx.scale(-1, 1);
                    }
                    ctx.drawImage(prev, sx, sy, minS, minS, 0, 0, 360, 360);
                    ctx.restore();
                }
                var totMs = roundRecAccMs + (Date.now() - roundRecSegTs);
                var elap = totMs / 1000;
                lastRecordedRoundSec = Math.max(1, Math.round(elap));
                setRoundRingProgress(elap / MAX_ROUND_SEC, elap, true);
                var inlineClock = document.getElementById('voice-rec-clock');
                if (inlineClock) inlineClock.textContent = formatVoiceSec(Math.floor(elap));
                if (elap >= MAX_ROUND_SEC && videoRecorder && videoRecorder.state !== 'inactive') {
                    toggleVideoRecord();
                    return;
                }
            }
            roundRecRaf = requestAnimationFrame(drawFrameLoop);
        }
        roundRecRaf = requestAnimationFrame(drawFrameLoop);

        var comb = new MediaStream();
        var cStr = roundRecCanvas.captureStream(24);
        cStr.getVideoTracks().forEach(function(t) { comb.addTrack(t); });
        roundAudioStream.getAudioTracks().forEach(function(t) { comb.addTrack(t); });

        var mime = '';
        if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) mime = 'video/webm;codecs=vp8,opus';
        else if (MediaRecorder.isTypeSupported('video/webm')) mime = 'video/webm';
        else if (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1,mp4a.40.2')) mime = 'video/mp4;codecs=avc1,mp4a.40.2';
        else if (MediaRecorder.isTypeSupported('video/mp4')) mime = 'video/mp4';

        var opts = { videoBitsPerSecond: 550000, audioBitsPerSecond: 32000 };
        if (mime) opts.mimeType = mime;
        videoRecorder = new MediaRecorder(comb, opts);
        videoRecorder.ondataavailable = function(e) {
            if (e.data && e.data.size > 0) videoChunks.push(e.data);
        };
        videoRecorder.onstop = function() {
            if (roundRecTrash) {
                roundRecTrash = false;
                videoChunks = new Array();
                cleanupRoundRecordingUI();
                return;
            }
            var blob = new Blob(videoChunks, { type: videoRecorder.mimeType || 'video/webm' });
            var ext = (videoRecorder.mimeType && videoRecorder.mimeType.indexOf('mp4') !== -1) ? 'mp4' : 'webm';
            var qId = quotedMessageId || null;
            var qTxt = quotedMessageText || null;
            var qSnd = quotedMessageSender || null;
            cancelReply();
            cleanupRoundRecordingUI();
            enqueueChatPayload({
                sender: chatUser, room: currentRoomId, type: 'video',
                blob: blob, fileName: 'video_' + lastRecordedRoundSec + 's.' + ext,
                quoteId: qId, quoteText: qTxt, quoteSender: qSnd
            });
        };
                videoRecorder.start();

        if (btn) {
            btn.classList.add('recording');
            btn.textContent = '🛑';
        }
        syncSendOrMicButton();
    }).catch(function() { alert('Нет доступа к камере или микрофону!'); });
}

function setupSwipe(rowElement, msgId, rawText, msgType, sender) {
    var container = rowElement.querySelector('.swipe-container');
    var leftIndicator = rowElement.querySelector('.left-indicator');
    var rightIndicator = rowElement.querySelector('.right-indicator');
    var startX = 0, startY = 0, currentX = 0, isSwiping = false, isHorizontal = false, swipeLockedVertical = false;
    var displayStr = rawText;
    if (msgType === 'audio') displayStr = "🎙️ Голосовое сообщение";
    if (msgType === 'video') displayStr = "🎥 Видео-кружок";
    if (msgType === 'gif') displayStr = "🎬 GIF-анимация";
    if (msgType === 'contact') displayStr = "👤 Контакт";
    if (msgType === 'file') {
        try { displayStr = '📎 Файл: ' + JSON.parse(rawText).name; } catch (e) {}
    }

    container.addEventListener('touchstart', function(e) {
        var touch = e.touches.item(0);
        startX = touch.clientX; startY = touch.clientY;
        isSwiping = true; isHorizontal = false; swipeLockedVertical = false;
        container.style.transition = 'none';
    }, { passive: true });

    container.addEventListener('touchmove', function(e) {
        if (!isSwiping || swipeLockedVertical) return;
        var touch = e.touches.item(0);
        var diffX = touch.clientX - startX;
        var diffY = touch.clientY - startY;
        if (!isHorizontal) {
            if (Math.abs(diffY) > 10 && Math.abs(diffY) >= Math.abs(diffX)) {
                swipeLockedVertical = true;
                return;
            }
            if (Math.abs(diffX) > 14 && Math.abs(diffX) > Math.abs(diffY) * 1.5) {
                isHorizontal = true;
            } else {
                return;
            }
        }
        currentX = Math.max(-80, Math.min(80, diffX * 0.6));
        container.style.transform = 'translate3d(' + currentX + 'px, 0, 0)';
        leftIndicator.style.opacity = (currentX > 35) ? '1' : '0';
        rightIndicator.style.opacity = (currentX < -35) ? '1' : '0';
    }, { passive: true });

    container.addEventListener('touchend', function() {
        isSwiping = false;
        swipeLockedVertical = false;
        if (currentX !== 0) {
            container.style.transition = 'transform 0.2s cubic-bezier(0.1, 0.8, 0.3, 1)';
            container.style.transform = 'translate3d(0px, 0, 0)';
            leftIndicator.style.opacity = '0';
            rightIndicator.style.opacity = '0';
            if (currentX > 50) handleQuoteTrigger(msgId, displayStr, sender);
            else if (currentX < -50) handleForwardTrigger(msgId, rawText, msgType, sender);
            currentX = 0;
        }
    }, { passive: true });
}


function handleQuoteTrigger(id, text, sender) {
    quotedMessageId = id; quotedMessageText = text; quotedMessageSender = sender;
    var bar = document.getElementById('reply-bar');
    var textEl = document.getElementById('reply-bar-text');
    if (textEl) textEl.textContent = 'Цитата от ' + sender + ': ' + text;
    if (bar) bar.style.display = 'flex';
    var ti = document.getElementById('text-input');
    if (ti) ti.focus();
}

function cancelReply() {
    var wasEditing = Boolean(editingMessageId);
    editingMessageId = null;
    quotedMessageId = null;
    quotedMessageText = null;
    quotedMessageSender = null;
    var bar = document.getElementById('reply-bar');
    if (bar) bar.style.display = 'none';
    if (wasEditing) {
        var input = document.getElementById('text-input');
        if (input) {
            input.value = '';
            input.style.height = '36px';
        }
    }
}




function handleForwardTrigger(id, text, type, sender) {
    activeMessageId = id; activeMessageText = text; activeMessageType = type; activeMessageOriginalSender = sender;
    var modal = document.getElementById('forward-modal');
    var listContainer = document.getElementById('modal-contacts-list');
    if (!modal || !listContainer) return;
    listContainer.innerHTML = '';
    if (friendsList.length === 0) {
        listContainer.innerHTML = '<div style="color:#64748b;font-size:14px;text-align:center;">Нет контактов</div>';
    } else {
        friendsList.forEach(function(f) {
            var item = document.createElement('div');
            item.className = 'modal-item';
            item.innerHTML = '<span>' + (f.isGroup ? '👥 ' : (f.online ? '🟢 ' : '⚫ ')) + escapeEdgeHtml(f.name) + '</span><span class="modal-forward-icon">➔</span>';
            item.onclick = function() { executeForward(f); };
            listContainer.appendChild(item);
        });
    }
    modal.style.display = 'flex';
}

function closeForwardModal() {
    var m = document.getElementById('forward-modal');
    if (m) m.style.display = 'none';
}
function executeForward(targetObj) {
    chatUser = getActiveChatIdentity();
    var targetRoomId = targetObj.isGroup ? targetObj.id : makeDirectRoomId(chatUser, targetObj.name);
    var originalAuthor = activeMessageOriginalSender || chatUser;
    if (activeMessageType === 'audio' || activeMessageType === 'video' || activeMessageType === 'file') {
        var fileUrl = activeMessageType === 'file' ? JSON.parse(activeMessageText).path : activeMessageText;
        var origName = activeMessageType === 'file' ? JSON.parse(activeMessageText).name : ('media.' + (fileUrl.split('.').pop() || 'mp4'));
        fetch(fileUrl).then(function(res) { return res.blob(); }).then(function(blob) {
            closeForwardModal();
            enqueueChatPayload({
                sender: chatUser, room: targetRoomId, type: activeMessageType,
                blob: blob, fileName: origName, forwardedFrom: originalAuthor
            });
            loadFriendsAndRequests(true);
        });
    } else {
        closeForwardModal();
        enqueueChatPayload({
            sender: chatUser, room: targetRoomId, type: activeMessageType || 'text',
            text: activeMessageText, forwardedFrom: originalAuthor
        });
        loadFriendsAndRequests(true);
    }
}

function inlineDeleteMessage(msgId) {
    var row = document.querySelector('.message-row[data-msg-id="' + msgId + '"]');
    if (!row) return;
    if (row.getAttribute('data-ant-eating') === '1') return;

    row.setAttribute('data-ant-eating', '1');
    var roomToDel = currentRoomId;
    var container = row.querySelector('.swipe-container');
    var bubble = row.querySelector('.bubble');

    if (bubble) {
        bubble.classList.add('ant-being-eaten-both');
    }

    if (container) {
        container.classList.add('ant-stage-wrap');

        // Муравей слева (ползёт снаружи слева к центру и грызёт)
        var antLeft = document.createElement('div');
        antLeft.className = 'ant-dual-eater ant-from-left';
        antLeft.innerHTML = '<span class="ant-crumbs">✦ ‧</span><span class="ant-bug">🐜</span>';
        container.appendChild(antLeft);

        // Муравей справа (ползёт снаружи справа к центру и грызёт)
        var antRight = document.createElement('div');
        antRight.className = 'ant-dual-eater ant-from-right';
        antRight.innerHTML = '<span class="ant-bug">🐜</span><span class="ant-crumbs">‧ ✦</span>';
        container.appendChild(antRight);
    }

    // Через 10 секунд оба муравья доедают сообщение в центре -> строка схлопывается и удаляется
    setTimeout(function() {
        row.classList.add('ant-row-collapse');
        setTimeout(function() {
            if (row && row.parentNode) row.remove();
            renderedMsgIds.delete(msgId);
        }, 350);

        fetch('/api/messages/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ room: roomToDel, messageId: msgId, sender: chatUser })
        }).catch(function() {});
    }, 10000);
}

function injectPendingIntoMessagesList(roomLow, serverList) {
    var base = Array.isArray(serverList) ? serverList.slice() : [];
    var deliveredClientIds = new Set();
    base.forEach(function(m) {
        if (m && m.clientMsgId) {
            var cid = String(m.clientMsgId);
            deliveredClientIds.add(cid);
            if (msbOutboxQueue.some(function(q) { return q && q.lid === cid; })) {
                completeOutboxDelivery(cid, roomLow, null);
            } else {
                removePendingBackupRecord(cid);
                removeOutboxItemFromIDB(cid);
            }
        }
    });

    var pendList = getMergedPendingForRoom(roomLow);
    pendList.forEach(function(p) {
        if (!p || !p.lid) return;
        if (deliveredClientIds.has(String(p.lid))) return;
        if (base.some(function(x) { return x && (x.id === p.lid || x.clientMsgId === p.lid); })) return;

        var dt = new Date(Number(p.ts || Date.now()));
        var tStr = String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
        var descText = p.text || '';
        if (p.type === 'audio') descText = '🎙️ Голосовое сообщение (ожидание сети...)';
        else if (p.type === 'video') descText = '🎥 Видео-кружок (ожидание сети...)';
        else if (p.type === 'file') descText = '📎 Файл: ' + (p.fileName || 'вложение');

        base.push({
            id: p.lid,
            clientMsgId: p.lid,
            _isPendingRow: true,
            _progress: typeof p._progress === 'number' ? p._progress : 10,
            sender: p.sender || getActiveChatIdentity(),
            room: roomLow,
            type: (p.type === 'audio' || p.type === 'video' || p.type === 'file') ? 'text' : (p.type || 'text'),
            text: descText,
            time: tStr,
            timestamp: Number(p.ts || Date.now()),
            quoteId: p.quoteId || null,
            quoteText: p.quoteText || null,
            quoteSender: p.quoteSender || null
        });
    });
    return base;
}

function fetchMessages() {
    chatUser = getActiveChatIdentity();
    var mDiv = getMessagesDiv();
    if (!chatUser || !currentRoomId || !mDiv) return;
    var requestedRoom = String(currentRoomId).trim().toLowerCase();
    var modal = document.getElementById('messenger-modal');
    var isModalOpen = modal && modal.style.display === 'flex';

    if (renderedMsgIds.size === 0) {
        try {
            var rawRoomCache = localStorage.getItem('msb_cache_room_' + requestedRoom);
            var cachedMsgs = rawRoomCache ? JSON.parse(rawRoomCache) : new Array();
            var mergedInit = injectPendingIntoMessagesList(requestedRoom, cachedMsgs);
            if (mergedInit.length > 0) {
                applyMessagesToDOM(mDiv, mergedInit, isModalOpen);
            }
        } catch (e) {}
    }

    if (isFetchingMessages && (Date.now() - (window._msbFetchStartedAt || 0) < 5000)) return;
    if (msgFetchAbortCtrl) {
        try { msgFetchAbortCtrl.abort(); } catch (e) {}
    }
    isFetchingMessages = true;
    window._msbFetchStartedAt = Date.now();
    msgFetchAbortCtrl = new AbortController();

    fetch('/api/messages?room=' + encodeURIComponent(requestedRoom) + '&user=' + encodeURIComponent(chatUser) + '&t=' + Date.now(), {
        signal: msgFetchAbortCtrl.signal
    })
    .then(function(res) { return res.json(); })
    .then(function(resp) {
        isFetchingMessages = false;
        if (String(currentRoomId || '').trim().toLowerCase() !== requestedRoom) return;
        var data = Array.isArray(resp) ? resp : (resp && Array.isArray(resp.messages) ? resp.messages : new Array());
        setTimeout(function() {
            try {
                var oldRaw = localStorage.getItem('msb_cache_room_' + requestedRoom);
                var oldArr = oldRaw ? JSON.parse(oldRaw) : [];
                var byId = {};
                oldArr.forEach(function(m) {
                    if (!m || !m.id || m._pending || String(m.id).indexOf('c_') === 0) return;
                    byId[m.id] = m;
                });
                data.forEach(function(m) { if (m && m.id) byId[m.id] = m; });
                var combined = Object.values(byId).sort(function(a, b) {
                    return Number(a.timestamp || 0) - Number(b.timestamp || 0);
                }).slice(-100);
                                scheduleNonBlockingStorageSet('msb_cache_room_' + requestedRoom, combined);
            } catch (e) {}
        }, 50);

        var partnerOnline = (resp && typeof resp.partnerOnline === 'boolean') ? resp.partnerOnline : false;
        if (resp && typeof resp.partnerLastSeen === 'string' && resp.partnerLastSeen) partnerLastSeenCache = resp.partnerLastSeen;
        var typingUsers = (resp && Array.isArray(resp.typingUsers)) ? resp.typingUsers : new Array();
        if (currentPartner) renderPartnerPresenceHeader(partnerOnline, partnerLastSeenCache, typingUsers);

        var fullDataWithPending = injectPendingIntoMessagesList(requestedRoom, data);
        applyMessagesToDOM(mDiv, fullDataWithPending, isModalOpen);
    }).catch(function() {
        isFetchingMessages = false;
        if (String(currentRoomId || '').trim().toLowerCase() === requestedRoom) {
            var fallbackWithPending = injectPendingIntoMessagesList(requestedRoom, []);
            if (fallbackWithPending.length > 0) applyMessagesToDOM(mDiv, fallbackWithPending, isModalOpen);
        }
    });
}
var chatVisibleLimit = 45;

function applyMessagesToDOM(mDiv, data, isModalOpen) {
    var curLow = String(currentRoomId || '').trim().toLowerCase();
    var confirmedOnly = (Array.isArray(data) ? data : []).filter(function(x) {
        return x && !x._isPendingRow;
    }).sort(function(a, b) {
        return Number(a.timestamp || 0) - Number(b.timestamp || 0);
    }).slice(-60);

    data = injectPendingIntoMessagesList(curLow, confirmedOnly);

    if (data.length === 0) {
        var hasAnyPending = getMergedPendingForRoom(curLow).length > 0 || mDiv.querySelector('.msb-pending-row');
        if (!hasAnyPending) {
            if (renderedMsgIds.size > 0 || lastMessagesCount !== 0 || !mDiv.querySelector('.chat-placeholder')) {
                renderedMsgIds.clear();
                lastMessagesCount = 0;
                mDiv.innerHTML = '<div class="chat-placeholder">История сообщений пуста.</div>';
            }
        }
        renderPendingBubbles();
        return;
    }
    var placeholder = mDiv.querySelector('.chat-placeholder');
    if (placeholder) placeholder.remove();
    var addedNew = false, hasUnreadIncoming = false;
    var frag = document.createDocumentFragment();
    data.forEach(function(msg) {
        var isMy = String(msg.sender || '').trim().toLowerCase() === String(chatUser || '').trim().toLowerCase();
        if (!isMy && !msg.read) hasUnreadIncoming = true;
        var checkIcon = isMy
            ? (msg.read
                ? ' <span class="msg-check" style="color:#38bdf8;font-weight:900;margin-left:5px;font-size:13px;" title="Прочитано">✓✓</span>'
                : ' <span class="msg-check" style="color:rgba(255,255,255,0.6);font-weight:bold;margin-left:5px;font-size:13px;" title="Доставлено">✓</span>')
            : '';
        if (renderedMsgIds.has(msg.id)) {
            var existingRow = mDiv.querySelector('.message-row[data-msg-id="' + msg.id + '"]');
            if (existingRow) {
                if ((!msg.type || msg.type === 'text') && existingRow.getAttribute('data-raw-text') !== String(msg.text || '')) {
                    existingRow.setAttribute('data-raw-text', String(msg.text || ''));
                    var txtBox = existingRow.querySelector('.msg-text');
                    if (txtBox) txtBox.innerHTML = renderMessageTextWithLiveEmojis(msg.text);
                }
                var editedTag = msg.edited ? '<span class="msg-edited-tag">(изм.)</span>' : '';
                var timeBox = existingRow.querySelector('.msg-time');
                var desiredTimeHTML = editedTag + msg.time + checkIcon;
                if (timeBox && timeBox.innerHTML !== desiredTimeHTML) timeBox.innerHTML = desiredTimeHTML;
            }
            return;
        }

        renderedMsgIds.add(msg.id);
        addedNew = true;
        renderSingleRow(frag, msg, isMy, checkIcon);
    });
    if (addedNew) {
        var prevLastRow = mDiv.querySelector('.message-row:not(.msb-pending-row):last-of-type');
        var prevLastTs = prevLastRow ? Number(prevLastRow.getAttribute('data-ts') || 0) : 0;
        var firstNewEl = frag.firstElementChild;
        var firstNewTs = firstNewEl ? Number(firstNewEl.getAttribute('data-ts') || 0) : 0;

        mDiv.appendChild(frag);

        if (prevLastTs > 0 && firstNewTs > 0 && firstNewTs < prevLastTs) {
            var rowsArr = Array.from(mDiv.querySelectorAll('.message-row:not(.msb-pending-row)'));
            rowsArr.sort(function(r1, r2) {
                return Number(r1.getAttribute('data-ts') || 0) - Number(r2.getAttribute('data-ts') || 0);
            });
            rowsArr.forEach(function(r) { mDiv.appendChild(r); });
        }
        mDiv.scrollTop = mDiv.scrollHeight;
        requestAnimationFrame(function() { mDiv.scrollTop = mDiv.scrollHeight; });
        setTimeout(function() { mDiv.scrollTop = mDiv.scrollHeight; }, 120);
    } else if (lastMessagesCount <= 0) {
        requestAnimationFrame(function() { mDiv.scrollTop = mDiv.scrollHeight; });
        setTimeout(function() { mDiv.scrollTop = mDiv.scrollHeight; }, 120);
    }
    lastMessagesCount = Math.max(lastMessagesCount, data.length);
    renderPendingBubbles();
    var isWinActive = (document.visibilityState === 'visible') && (typeof document.hasFocus !== 'function' || document.hasFocus());
    if (isModalOpen && isWinActive && (addedNew || hasUnreadIncoming) && currentPartner) {
        markChatAsRead(currentRoomId);
    }
}

function renderSingleRow(parentContainer, msg, isMy, checkIcon) {
    if (msg._isPendingRow) {
        var pRow = document.createElement('div');
        pRow.className = 'message-row my-msg msb-pending-row';
        pRow.setAttribute('data-msg-id', msg.id);
        pRow.setAttribute('data-lid', msg.id);
        pRow.setAttribute('data-ts', String(msg.timestamp || Date.now()));
        var pctVal = typeof msg._progress === 'number' ? msg._progress : 10;
        var qHtml = (msg.quoteId && msg.quoteText)
            ? ('<div class="msg-quote-block"><div class="msg-quote-author">' + escapeEdgeHtml(msg.quoteSender || 'Система') + '</div>' + escapeEdgeHtml(msg.quoteText) + '</div>')
            : '';
        pRow.innerHTML =
            '<div class="swipe-container">' +
                '<div class="bubble" style="opacity:0.95; border:1px dashed #facc15 !important;">' +
                    qHtml +
                    '<div class="msg-text">' + escapeEdgeHtml(msg.text || '') + '</div>' +
                    '<div class="msb-upload-prog-track"><div class="msb-upload-prog-fill" style="width:' + pctVal + '%;"></div></div>' +
                    '<div class="msg-time msb-pending-status" style="color:#facc15; font-weight:bold;">⏳ Отправка... ' + pctVal + '%</div>' +
                '</div>' +
            '</div>';
        parentContainer.appendChild(pRow);
        return;
    }

    if (msg.clientMsgId) {
        var mDivReal = getMessagesDiv();
        if (mDivReal) {
            var tempDup = mDivReal.querySelector('.msb-pending-row[data-lid="' + msg.clientMsgId + '"]');
            if (tempDup) tempDup.remove();
            var tempById = mDivReal.querySelector('.msb-pending-row[data-msg-id="' + msg.clientMsgId + '"]');
            if (tempById) tempById.remove();
        }
        renderedMsgIds.delete(msg.clientMsgId);
        msbOutboxQueue = msbOutboxQueue.filter(function(item) { return item && item.lid !== msg.clientMsgId; });
        removePendingBackupRecord(msg.clientMsgId);
        saveTextOutboxToStorage();
        removeOutboxItemFromIDB(msg.clientMsgId);
    }

    if (msg.clientMsgId) {
        var dupByClient = document.querySelector('.message-row[data-client-id="' + msg.clientMsgId + '"]');
        if (dupByClient && dupByClient.getAttribute('data-msg-id') !== String(msg.id)) {
            dupByClient.remove();
        }
    }
    var row = document.createElement('div');
    row.className = 'message-row ' + (isMy ? 'my-msg' : 'other-msg');
    row.setAttribute('data-msg-id', msg.id);
    row.setAttribute('data-ts', String(msg.timestamp || 0));
    row.setAttribute('data-raw-text', String(msg.text || ''));


    if (msg.clientMsgId) row.setAttribute('data-client-id', msg.clientMsgId);
    row.innerHTML = '<div class="swipe-indicator left-indicator">💬</div><div class="swipe-container"><div class="bubble"></div></div><div class="swipe-indicator right-indicator">↪️</div>';
    var bubble = row.querySelector('.bubble');
    var quoteHTML = (msg.quoteId && msg.quoteText) ? ('<div class="msg-quote-block"><div class="msg-quote-author">' + escapeEdgeHtml(msg.quoteSender || 'Система') + '</div>' + escapeEdgeHtml(msg.quoteText) + '</div>') : '';
    var forwardHTML = msg.forwardedFrom ? ('<div class="msg-forwarded-label">↪ Переслано от: ' + escapeEdgeHtml(msg.forwardedFrom) + '</div>') : '';
    var authorHTML = (isCurrentGroup && !isMy) ? ('<div class="msg-author">' + escapeEdgeHtml(msg.sender) + '</div>') : '';
    var safeMsgId = String(msg.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    var delBtnHTML = '<button class="msg-del-inline-btn" onclick="inlineDeleteMessage(\'' + safeMsgId + '\')">&times;</button>';
    var contentHTML = '';
    var rawResolved = window.resolveMsbMediaUrl ? window.resolveMsbMediaUrl(msg.text) : msg.text;
    var mediaSrc = (/^(https?:\/\/|\/uploads\/|blob:|data:image\/)/i.test(String(rawResolved || '')))
        ? String(rawResolved)
        : '';
    if (msg.type === 'audio') {
        contentHTML = buildMsbVoicePlayerHTML(mediaSrc, safeMsgId);

        if ((Date.now() - Number(msg.timestamp || 0)) < 600000) {
            fetch(mediaSrc, { cache: 'force-cache' }).catch(function() {});
        }
    } else if (msg.type === 'video') {
        bubble.classList.add('video-bubble-clean');
        var isRecentVid = (Date.now() - Number(msg.timestamp || 0)) < 900000;
        var preloadMode = isRecentVid ? 'metadata' : 'none';
        contentHTML = '<div class="video-round-wrap"><video class="video-round" data-orig-src="' + escapeEdgeHtml(mediaSrc) + '" src="' + escapeEdgeHtml(mediaSrc) + '" playsinline muted preload="' + preloadMode + '" onloadeddata="if(!this.dataset.initSeek){this.dataset.initSeek=1;this.currentTime=0.1;}" onclick="playVideoWithSound(this)"></video></div>';
        if (isRecentVid && typeof preloadRoundVideoToBlob === 'function') {
            preloadRoundVideoToBlob(mediaSrc);
        }
    } else if (msg.type === 'gif') {
        var safeGifAttr = escapeEdgeHtml(mediaSrc);
        var gifFileName = 'anim_' + safeMsgId + '.gif';
        contentHTML =
            '<div class="msb-media-attach-box" style="display:flex;flex-direction:column;gap:6px;">' +
                '<img class="chat-image" src="' + safeGifAttr + '" loading="lazy" onclick="openMsgPhotoViewer(this.src, \'🎬 GIF\')">' +
                '<button type="button" class="msb-dir-act-btn chat" style="width:100%;justify-content:center;" data-dl-url="' + safeGifAttr + '" data-dl-name="' + escapeEdgeHtml(gifFileName) + '" onclick="downloadChatAttachment(event, this.dataset.dlUrl, this.dataset.dlName)">📥 Скачать GIF</button>' +
            '</div>';
    } else if (msg.type === 'file') {
        try {
            var fileObj = JSON.parse(msg.text);
            var rawPath = window.resolveMsbMediaUrl ? window.resolveMsbMediaUrl(fileObj.path) : fileObj.path;
            var fullPath = (/^(https?:\/\/|\/uploads\/)/i.test(String(rawPath || ''))) ? String(rawPath) : '';
            var ext = String(fileObj.name || '').split('.').pop().toLowerCase();
            var safeUrlAttr = escapeEdgeHtml(fullPath);
            var safeFnAttr = escapeEdgeHtml(fileObj.name || 'file');
            if (Array.of('jpg', 'jpeg', 'png', 'gif', 'webp').includes(ext)) {
                contentHTML =
                    '<div class="msb-media-attach-box" style="display:flex;flex-direction:column;gap:6px;">' +
                        '<img class="chat-image" src="' + safeUrlAttr + '" loading="lazy" onclick="openMsgPhotoViewer(this.src, \'📷 Фото\')">' +
                        '<button type="button" class="msb-dir-act-btn chat" style="width:100%;justify-content:center;" data-dl-url="' + safeUrlAttr + '" data-dl-name="' + safeFnAttr + '" onclick="downloadChatAttachment(event, this.dataset.dlUrl, this.dataset.dlName)">📥 Скачать фото (' + safeFnAttr + ')</button>' +
                    '</div>';
            } else {
                contentHTML = '<a href="' + safeUrlAttr + '" download="' + safeFnAttr + '" data-dl-url="' + safeUrlAttr + '" data-dl-name="' + safeFnAttr + '" onclick="return downloadChatAttachment(event, this.dataset.dlUrl, this.dataset.dlName)" class="chat-file-card"><span class="chat-file-icon">📄</span><div class="chat-file-info"><span class="chat-file-name">' + safeFnAttr + '</span><span class="chat-file-action">📥 Скачать файл</span></div></a>';
            }
        } catch (e) { contentHTML = '<div class="msg-text">Поврежденный файл</div>'; }

    } else if (msg.type === 'missed_call') {
        var callTargetName = isMy ? (msg.target || currentPartner || '') : (msg.sender || currentPartner || '');
        var safeCallTarget = String(callTargetName).replace(/'/g, "\\'");
        var missedTitle = isMy ? '📵 Недозвон (абонент не ответил)' : '📵 Пропущенный вызов';
        contentHTML =
            '<div class="msb-missed-call-card" onclick="triggerCallInDev(\'Аудиозвонок\', \'' + safeCallTarget + '\')">' +
                '<div class="msb-missed-call-top">' +
                    '<span class="msb-missed-ico">📵</span>' +
                    '<div class="msb-missed-info">' +
                        '<div class="msb-missed-title">' + missedTitle + '</div>' +
                        '<div class="msb-missed-sub">Нажмите, чтобы перезвонить</div>' +
                    '</div>' +
                '</div>' +
                '<button type="button" class="msb-missed-callback-btn">📞 Позвонить</button>' +
            '</div>';
    } else if (msg.type === 'contact') {
        var cObj = { name: msg.text || 'Боец', unit: '' };
        try {
            var parsedC = JSON.parse(msg.text);
            if (parsedC && parsedC.name) cObj = parsedC;
        } catch (e) {}
        var safeCName = String(cObj.name || '').replace(/'/g, "\\'");
        var cUnitBadge = cObj.unit ? (' <span class="friend-unit-pill">' + escapeEdgeHtml(cObj.unit) + '</span>') : '';
        contentHTML =
            '<div class="msb-shared-contact-card">' +
                '<div class="msb-shared-contact-top">' +
                    '<div class="msb-shared-contact-ico">👤</div>' +
                    '<div class="msb-shared-contact-meta">' +
                        '<div class="msb-shared-contact-label">Контакт МСБ-55115</div>' +
                        '<div class="msb-shared-contact-name">' + escapeEdgeHtml(cObj.name) + cUnitBadge + '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="msb-shared-contact-actions">' +
                    '<button type="button" class="msb-contact-act-btn chat" onclick="openSharedContactChat(\'' + safeCName + '\')">💬 Написать</button>' +
                    '<button type="button" class="msb-contact-act-btn call call-live-green" onclick="triggerCallInDev(\'Аудиозвонок\', \'' + safeCName + '\')">📞</button>' +
                '</div>' +
            '</div>';
    } else {
        contentHTML = '<div class="msg-text">' + renderMessageTextWithLiveEmojis(msg.text) + '</div>';
    }

    var editedBadge = msg.edited
        ? '<span class="msg-edited-tag">(изм.)</span>'
        : '';
    var timeBlock = '<div class="msg-time">' +
        editedBadge + msg.time + checkIcon +
        '</div>';
    bubble.innerHTML = delBtnHTML + quoteHTML + forwardHTML +
        authorHTML + contentHTML + timeBlock;
    parentContainer.appendChild(row);
    setupSwipe(row, msg.id, msg.text, msg.type, msg.sender);
    attachLongPressActions(row, msg, isMy);
}

var activeMsbAudio = null;
var activeMsbAudioCard = null;
var msbAudioRaf = null;

function extractVoiceSecondsFromUrl(url) {
    var m = String(url || '').match(/voice_(\d+)s/i);
    return m ? Number(m.at(1)) : 0;
}

function buildMsbVoicePlayerHTML(audioUrl, msgId) {
    var presetSec = extractVoiceSecondsFromUrl(audioUrl);
    var initialLabel = presetSec > 0 ? formatVoiceSec(presetSec) : '0:01';
    var barsCount = 24;
    var heights = Array.of(32, 65, 90, 48, 82, 55, 100, 72, 40, 88, 60, 95, 45, 76, 52, 92, 68, 38, 84, 58, 96, 50, 74, 42);
    var barsHTML = '';
    for (var i = 0; i < barsCount; i++) {
        var h = heights.at(i % heights.length);
        barsHTML += '<span class="msb-eq-bar" style="height:' + h + '%; --bar-i:' + i + ';"></span>';
    }

    return Array.of(
        '<div class="msb-voice-card" data-audio-url="' + escapeEdgeHtml(audioUrl) + '" data-fixed-sec="' + presetSec + '" id="voice-card-' + escapeEdgeHtml(msgId) + '">',
        '  <button type="button" class="msb-voice-play-btn" onclick="toggleMsbVoicePlay(this)">▶</button>',
        '  <div class="msb-voice-body">',
        '    <div class="msb-voice-eq-track" onclick="seekMsbVoice(event, this)">',
        '      <div class="msb-voice-eq-bars">' + barsHTML + '</div>',
        '    </div>',
        '    <div class="msb-voice-meta">',
        '      <span class="msb-voice-timer">' + initialLabel + '</span>',
        '      <button type="button" class="msb-voice-transcribe-btn" onclick="transcribeMsbVoiceCard(event, this)">Текст</button>',
        '    </div>',
        '    <div class="msb-voice-transcript-box"></div>',
        '  </div>',
        '</div>'
    ).join('');
}
function stopActiveMsbAudio() {
    if (msbAudioRaf) {
        cancelAnimationFrame(msbAudioRaf);
        msbAudioRaf = null;
    }
    if (activeMsbAudio) {
        try {
            activeMsbAudio.pause();
            activeMsbAudio.currentTime = 0;
        } catch (e) {}
    }
    if (activeMsbAudioCard) {
        activeMsbAudioCard.classList.remove('is-playing');
        var btn = activeMsbAudioCard.querySelector('.msb-voice-play-btn');
        if (btn) btn.textContent = '▶';
        var timerEl = activeMsbAudioCard.querySelector('.msb-voice-timer');
        var fixedSec = Number(activeMsbAudioCard.getAttribute('data-fixed-sec') || 0);
        if (timerEl && fixedSec > 0) {
            timerEl.textContent = formatVoiceSec(fixedSec);
        }
        activeMsbAudioCard.querySelectorAll('.msb-eq-bar').forEach(function(b) {
            b.classList.remove('played');
        });
    }
    activeMsbAudio = null;
    activeMsbAudioCard = null;
}

var sharedMsbVoiceAudio = null;
function getSharedVoiceAudio(url, forceReload) {
    if (!sharedMsbVoiceAudio) {
        sharedMsbVoiceAudio = document.createElement('audio');
        sharedMsbVoiceAudio.preload = 'auto';
        sharedMsbVoiceAudio.setAttribute('playsinline', '');
    }
    if (url && (forceReload || sharedMsbVoiceAudio.getAttribute('data-cur-url') !== url || sharedMsbVoiceAudio.error)) {
        try { sharedMsbVoiceAudio.pause(); } catch (e) {}
        sharedMsbVoiceAudio.setAttribute('data-cur-url', url);
        sharedMsbVoiceAudio.src = forceReload
            ? (url + (url.indexOf('?') === -1 ? '?r=' : '&r=') + Date.now())
            : url;
        try { sharedMsbVoiceAudio.load(); } catch (e) {}
    }
    return sharedMsbVoiceAudio;
}

function toggleMsbVoicePlay(btnEl) {
    var card = btnEl.closest('.msb-voice-card');
    if (!card) return;
    var rawUrl = card.getAttribute('data-audio-url') || '';
    if (!rawUrl) return;

    var isSameCard = (activeMsbAudioCard === card);
    if (activeMsbAudioCard && !isSameCard) {
        stopActiveMsbAudio();
    }

    var needReload = card.getAttribute('data-load-err') === '1';
    card.removeAttribute('data-load-err');
    var audio = getSharedVoiceAudio(rawUrl, needReload);
    var timerEl = card.querySelector('.msb-voice-timer');
    var bars = card.querySelectorAll('.msb-eq-bar');
    if (!audio) return;

    if (!audio.paused && isSameCard) {
        audio.pause();
        card.classList.remove('is-playing');
        btnEl.textContent = '▶';
        if (msbAudioRaf) cancelAnimationFrame(msbAudioRaf);
        return;
    }

    activeMsbAudio = audio;
    activeMsbAudioCard = card;
    btnEl.textContent = '⏳';

    var playWallStart = Date.now() - Math.round((audio.currentTime || 0) * 1000);

    function updateProgressLoop() {
        if (!audio || audio.paused || audio.ended) return;

        var fixedSec = Number(card.getAttribute('data-fixed-sec') || 0);
        var cur = (isFinite(audio.currentTime) && audio.currentTime > 0) ? audio.currentTime : 0;

        var totalDur = fixedSec > 0
            ? fixedSec
            : ((isFinite(audio.duration) && audio.duration > 0 && audio.duration < 600) ? audio.duration : Math.max(1, Math.ceil(cur)));

        if (cur > totalDur) cur = totalDur;

        if (timerEl) {
            timerEl.textContent = formatVoiceSec(Math.floor(cur)) + ' / ' + formatVoiceSec(totalDur);
        }

        var ratio = totalDur > 0 ? Math.min(1, Math.max(0, cur / totalDur)) : 0;
        var playedBars = Math.round(ratio * bars.length);
        bars.forEach(function(b, idx) {
            b.classList.toggle('played', idx < playedBars);
        });

        msbAudioRaf = requestAnimationFrame(updateProgressLoop);
    }

    audio.onwaiting = function() {
        if (activeMsbAudioCard === card) btnEl.textContent = '⏳';
    };

    audio.onplaying = function() {
        if (activeMsbAudioCard !== card) return;
        card.classList.add('is-playing');
        btnEl.textContent = '⏸';
        playWallStart = Date.now() - Math.round((audio.currentTime || 0) * 1000);
        if (msbAudioRaf) cancelAnimationFrame(msbAudioRaf);
        msbAudioRaf = requestAnimationFrame(updateProgressLoop);
    };

    audio.onerror = function() {
        if (msbAudioRaf) cancelAnimationFrame(msbAudioRaf);
        card.classList.remove('is-playing');
        card.setAttribute('data-load-err', '1');
        audio.removeAttribute('data-cur-url');
        btnEl.textContent = '↻';
    };

    audio.onended = function() {
        if (msbAudioRaf) cancelAnimationFrame(msbAudioRaf);
        card.classList.remove('is-playing');
        btnEl.textContent = '▶';

        var fixedSec = Number(card.getAttribute('data-fixed-sec') || 0);
        if (fixedSec <= 0) {
            fixedSec = Math.max(1, Math.round((Date.now() - playWallStart) / 1000));
            card.setAttribute('data-fixed-sec', String(fixedSec));
        }

        try { audio.currentTime = 0; } catch (e) {}

        bars.forEach(function(b) { b.classList.add('played'); });
        if (timerEl) timerEl.textContent = formatVoiceSec(fixedSec);

        setTimeout(function() {
            if (audio.paused) {
                bars.forEach(function(b) { b.classList.remove('played'); });
            }
        }, 250);
    };

    audio.play().catch(function() {
        card.classList.remove('is-playing');
        card.setAttribute('data-load-err', '1');
        audio.removeAttribute('data-cur-url');
        btnEl.textContent = '▶';
    });
}


function seekMsbVoice(event, trackEl) {
    var card = trackEl.closest('.msb-voice-card');
    if (!card) return;
    var rawUrl = card.getAttribute('data-audio-url') || '';
    if (!rawUrl) return;
    var audio = getSharedVoiceAudio(rawUrl);
    if (!audio) return;

    var fixedSec = Number(card.getAttribute('data-fixed-sec') || 0);
    if (fixedSec <= 0) return;

    var rect = trackEl.getBoundingClientRect();
    var clickX = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    var ratio = clickX / rect.width;
    var targetTime = ratio * fixedSec;
    try {
        audio.currentTime = targetTime;
    } catch (e) {}

    var timerEl = card.querySelector('.msb-voice-timer');
    if (timerEl) {
        timerEl.textContent = formatVoiceSec(Math.floor(targetTime)) + ' / ' + formatVoiceSec(fixedSec);
    }

    var bars = card.querySelectorAll('.msb-eq-bar');
    var playedBars = Math.round(ratio * bars.length);
    bars.forEach(function(b, idx) {
        b.classList.toggle('played', idx < playedBars);
    });
}

window.toggleMsbVoicePlay = toggleMsbVoicePlay;
window.seekMsbVoice = seekMsbVoice;



function downloadChatAttachment(e, filePath, fileName) {
    if (e) e.preventDefault();
    var triggerEl = (e && e.currentTarget) ? e.currentTarget : null;
    if (triggerEl && triggerEl.getAttribute('data-downloading') === '1') return false;

    var baseOrig = window.API_ORIGIN || location.origin;
    var fullUrl = filePath.indexOf('http') === 0 ? filePath : (baseOrig + filePath);
    var dlUrl = fullUrl + (fullUrl.indexOf('?') === -1 ? '?' : '&') + 'dl=1&name=' + encodeURIComponent(fileName || 'file');

    var origHTML = triggerEl ? triggerEl.innerHTML : '';
    var progressBar = null;
    var labelSpan = null;

    if (triggerEl) {
        triggerEl.setAttribute('data-downloading', '1');
        triggerEl.classList.add('msb-dl-anim-btn', 'is-downloading');
        triggerEl.classList.remove('is-done');
        triggerEl.innerHTML =
            '<span class="msb-dl-progress-bg"></span>' +
            '<span class="msb-dl-btn-content">' +
                '<span class="msb-dl-spinner"></span>' +
                '<span class="msb-dl-label">Загрузка... 0%</span>' +
            '</span>';
        progressBar = triggerEl.querySelector('.msb-dl-progress-bg');
        labelSpan = triggerEl.querySelector('.msb-dl-label');
    }

    var finishAnim = function(isError) {
        if (!triggerEl) return;
        triggerEl.removeAttribute('data-downloading');
        triggerEl.classList.remove('is-downloading');
        if (!isError) {
            triggerEl.classList.add('is-done');
            if (progressBar) progressBar.style.width = '100%';
            if (triggerEl.querySelector('.msb-dl-spinner')) {
                triggerEl.querySelector('.msb-dl-spinner').outerHTML = '<span>✅</span>';
            }
            if (labelSpan) labelSpan.textContent = 'Сохранено!';
        } else {
            if (labelSpan) labelSpan.textContent = '❌ Ошибка загрузки';
        }
        setTimeout(function() {
            if (triggerEl) {
                triggerEl.classList.remove('is-done');
                triggerEl.innerHTML = origHTML;
            }
        }, 2200);
    };

    // В Android APK запускаем нативную загрузку в Download с имитацией плавной шкалы прогресса
    if (window.MsbNative && typeof window.MsbNative.downloadFile === 'function') {
        window.MsbNative.downloadFile(dlUrl, fileName || 'file');
        var fakePct = 10;
        var fakeTimer = setInterval(function() {
            fakePct = Math.min(95, fakePct + 18);
            if (progressBar) progressBar.style.width = fakePct + '%';
            if (labelSpan) labelSpan.textContent = 'Скачивание... ' + fakePct + '%';
        }, 180);
        setTimeout(function() {
            clearInterval(fakeTimer);
            finishAnim(false);
        }, 1150);
        return false;
    }

    // В браузере скачиваем через поток fetch с точным расчётом процентов по байтам
    fetch(dlUrl)
        .then(function(res) {
            if (!res.ok) throw new Error('HTTP_' + res.status);
            var total = Number(res.headers.get('Content-Length') || 0);
            if (!res.body || typeof res.body.getReader !== 'function') {
                return res.blob();
            }
            var reader = res.body.getReader();
            var received = 0;
            var chunks = [];
            function pump() {
                return reader.read().then(function(step) {
                    if (step.done) {
                        return new Blob(chunks);
                    }
                    chunks.push(step.value);
                    received += step.value.byteLength;
                    var pct = total > 0
                        ? Math.min(99, Math.round((received / total) * 100))
                        : Math.min(95, Math.round(received / 10240));
                    if (progressBar) progressBar.style.width = pct + '%';
                    if (labelSpan) labelSpan.textContent = 'Скачивание... ' + pct + '%';
                    return pump();
                });
            }
            return pump();
        })
        .then(function(blob) {
            var blobUrl = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = blobUrl;
            a.download = fileName || 'file';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(function() { URL.revokeObjectURL(blobUrl); }, 5000);
            finishAnim(false);
        })
        .catch(function() {
            finishAnim(true);
        });

    return false;
}
window.downloadChatAttachment = downloadChatAttachment;

function copyTextUniversal(text) {

    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(function() {});
    } else {
        var ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
    }
}

function attachLongPressActions(rowEl, msg, isMy) {
    var bubble = rowEl.querySelector('.bubble');
    if (!bubble) return;
    bubble.style.webkitUserSelect = 'none';
    bubble.style.userSelect = 'none';
    bubble.style.webkitTouchCallout = 'none';

    var pressTimer = null;
    var holdFired = false;
    var startX = 0;
    var startY = 0;
    var msgType = msg.type || 'text';

    function triggerHold() {
        pressTimer = null;
        holdFired = true;
        if (navigator.vibrate) navigator.vibrate(45);
        var actualText = rowEl.getAttribute('data-raw-text') || msg.text || '';
        if (msgType === 'text' && actualText) {
            copyTextUniversal(actualText);
        }
        openMessageActionSheet(msg.id, actualText, msgType, isMy);
    }

    bubble.addEventListener('touchstart', function(e) {
        if (e.target && e.target.closest('button, a, audio, video')) return;
        holdFired = false;
        var t = e.touches.item(0);
        startX = t.clientX;
        startY = t.clientY;
        if (pressTimer) clearTimeout(pressTimer);
        pressTimer = setTimeout(triggerHold, 420);
    }, { passive: true });

    bubble.addEventListener('touchmove', function(e) {
        if (!pressTimer) return;
        var t = e.touches.item(0);
        if (Math.abs(t.clientX - startX) > 16 || Math.abs(t.clientY - startY) > 16) {
            clearTimeout(pressTimer);
            pressTimer = null;
        }
    }, { passive: true });

    bubble.addEventListener('touchend', function() {
        if (pressTimer) {
            clearTimeout(pressTimer);
            pressTimer = null;
        }
    });

    bubble.addEventListener('touchcancel', function() {
        if (pressTimer) {
            clearTimeout(pressTimer);
            pressTimer = null;
        }
    });

    bubble.addEventListener('contextmenu', function(e) {
        if (e.target && e.target.closest('a, audio, video')) return;
        e.preventDefault();
        if (!holdFired) triggerHold();
    });
}

function openMessageActionSheet(msgId, text, msgType, isMy) {
    var sheet = document.getElementById('msb-msg-action-sheet');
    if (!sheet) {
        sheet = document.createElement('div');
        sheet.id = 'msb-msg-action-sheet';
        sheet.className = 'custom-modal-overlay';
        sheet.style.zIndex = '225000';
        sheet.onclick = function(e) {
            if (e.target === sheet) sheet.style.display = 'none';
        };
        document.body.appendChild(sheet);
    }
    var canEdit = isMy && (!msgType || msgType === 'text');
    var editBtnHtml = canEdit
        ? '<button type="button" id="act-edit-msg-btn" ' +
          'class="msb-themed-btn" style="margin-bottom:8px;">' +
          '✏️ Исправить сообщение</button>'
        : '';

    sheet.innerHTML = [
        '<div class="login-box msb-themed-card" style="max-width:340px;">',
        '<div class="msb-themed-title" style="font-size:14px;">',
        '📋 Текст сразу скопирован в буфер!',
        '</div>',
        editBtnHtml,
        '<button type="button" id="act-copy-msg-btn" ',
        'class="msb-themed-btn-alt" style="margin-bottom:8px;">',
        '📋 Скопировать ещё раз',
        '</button>',
        '<button type="button" class="viewer-btn" id="act-close-msg-btn">',
        'Отмена',
        '</button>',
        '</div>'
    ].join('');

    sheet.style.display = 'flex';

    document.getElementById('act-close-msg-btn').onclick = function() {
        sheet.style.display = 'none';
    };
    document.getElementById('act-copy-msg-btn').onclick = function() {
        copyTextUniversal(text);
        sheet.style.display = 'none';
    };
    if (canEdit) {
        document.getElementById('act-edit-msg-btn').onclick = function() {
            sheet.style.display = 'none';
            startEditingMessage(msgId, text);
        };
    }
}

function startEditingMessage(msgId, oldText) {

    quotedMessageId = null;
    quotedMessageText = null;
    quotedMessageSender = null;
    editingMessageId = msgId;

    var bar = document.getElementById('reply-bar');
    var textEl = document.getElementById('reply-bar-text');
    var input = document.getElementById('text-input');

    if (textEl) textEl.textContent = '✏️ Исправление: ' + oldText;
    if (bar) bar.style.display = 'flex';

    if (input) {
        input.removeAttribute('disabled');
        input.disabled = false;
        input.value = oldText || '';
        input.dispatchEvent(new Event('input'));
        setTimeout(function() {
            input.focus();
            var len = input.value.length;
            try { input.setSelectionRange(len, len); } catch (e) {}
        }, 60);
    }
}



var activeSmallRoundVideo = null;
var roundPlayRaf = null;

function closeBigVideoRoundOverlay() {
    if (roundPlayRaf) {
        cancelAnimationFrame(roundPlayRaf);
        roundPlayRaf = null;
    }
    var ov = document.getElementById('msb-video-round-backdrop');
    if (ov) ov.style.display = 'none';

    var floatVid = document.getElementById('msb-floating-round-player');
    if (floatVid) {
        try { floatVid.pause(); } catch (e) {}
        floatVid.removeAttribute('src');
        floatVid.style.display = 'none';
    }

    var stage = document.getElementById('msb-round-stage');
    if (stage && !stage.classList.contains('mode-rec')) {
        stage.style.display = 'none';
    }

    if (activeSmallRoundVideo) {
        activeSmallRoundVideo.style.visibility = 'visible';
        activeSmallRoundVideo = null;
    }
}

window._msbVideoBlobCache = window._msbVideoBlobCache || {};
window._msbVideoBlobPending = window._msbVideoBlobPending || {};

function preloadRoundVideoToBlob(url) {
    if (!url || url.indexOf('blob:') === 0) return;
    if (window._msbVideoBlobCache[url] || window._msbVideoBlobPending[url]) return;
    window._msbVideoBlobPending[url] = true;
    fetch(url)
        .then(function(r) {
            if (!r.ok) throw new Error('HTTP');
            return r.blob();
        })
        .then(function(b) {
            delete window._msbVideoBlobPending[url];
            if (b && b.size > 0) {
                var bUrl = URL.createObjectURL(b);
                window._msbVideoBlobCache[url] = bUrl;
                document.querySelectorAll('video.video-round[data-orig-src="' + url + '"]').forEach(function(el) {
                    if (el.src !== bUrl) el.src = bUrl;
                });
            }
        })
        .catch(function() {
            delete window._msbVideoBlobPending[url];
        });
}

function playVideoWithSound(v) {
    if (!v) return;
    if (videoRecorder && videoRecorder.state === 'recording') return;

    if (activeSmallRoundVideo === v) {
        closeBigVideoRoundOverlay();
        return;
    }

    closeBigVideoRoundOverlay();

    var ov = document.getElementById('msb-video-round-backdrop');
    if (!ov) {
        ov = document.createElement('div');
        ov.id = 'msb-video-round-backdrop';
        ov.onclick = function() { closeBigVideoRoundOverlay(); };
        document.body.appendChild(ov);
    }

    var stage = ensureRoundVideoStage();
    stage.classList.remove('mode-rec');
    stage.style.display = 'block';
    setRoundRingProgress(0, 0, false);

    var floatVid = document.getElementById('msb-floating-round-player');
    if (!floatVid) {
        floatVid = document.createElement('video');
        floatVid.id = 'msb-floating-round-player';
        floatVid.setAttribute('playsinline', '');
        floatVid.onclick = function() { closeBigVideoRoundOverlay(); };
        stage.insertBefore(floatVid, stage.firstChild);
    }

    document.querySelectorAll('#messages video.video-round').forEach(function(other) {
        other.muted = true;
        other.pause();
    });

    activeSmallRoundVideo = v;
    v.style.visibility = 'hidden';

    var rawSrc = String(v.getAttribute('data-orig-src') || v.getAttribute('src') || v.src || '');
    var hashPos = rawSrc.indexOf('#');
    var cleanSrc = (hashPos !== -1) ? rawSrc.substring(0, hashPos) : rawSrc;
    var secMatch = cleanSrc.match(/video_(\d+)s/i);
    var presetSec = secMatch ? Number(secMatch[1]) : 0;

    var cachedBlobUrl = (window._msbVideoBlobCache && window._msbVideoBlobCache[cleanSrc]) || '';
    if (!cachedBlobUrl && typeof preloadRoundVideoToBlob === 'function') {
        preloadRoundVideoToBlob(cleanSrc);
    }

    ov.style.display = 'block';
    floatVid.src = cachedBlobUrl || cleanSrc;
    floatVid.style.display = 'block';
    floatVid.muted = false;
    floatVid.loop = false;
    floatVid.currentTime = 0;
    if (presetSec > 0) setRoundRingProgress(0, presetSec, false);
    floatVid.play().catch(function() {});

    function syncPlayProgress() {
        if (!floatVid || floatVid.paused || floatVid.ended) return;
        var dur = (floatVid.duration && isFinite(floatVid.duration) && floatVid.duration > 0)
            ? floatVid.duration
            : (presetSec > 0 ? presetSec : Math.max(1, floatVid.currentTime + 0.1));
        var cur = Math.min(dur, floatVid.currentTime || 0);
        var rem = Math.max(0, dur - cur);
        setRoundRingProgress(cur / dur, rem, false);
        roundPlayRaf = requestAnimationFrame(syncPlayProgress);
    }
    floatVid.onplay = function() {
        if (roundPlayRaf) cancelAnimationFrame(roundPlayRaf);
        roundPlayRaf = requestAnimationFrame(syncPlayProgress);
    };
    floatVid.onended = function() {
        setRoundRingProgress(1, 0, false);
        closeBigVideoRoundOverlay();
    };
}




function sendFriendRequest() {
    chatUser = getActiveChatIdentity();
    var input = document.getElementById('new-friend-name');
    if (!input) return;
    var targetName = input.value.trim();
    if (!targetName || !chatUser) return alert('Введите позывной!');
    if (targetName.toLowerCase() === chatUser.toLowerCase()) return alert('Нельзя добавить самого себя!');
    fetch('/api/friends/request/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: chatUser, to: targetName }) })
        .then(function(res) { return res.json(); }).then(function(data) {
            if (data && data.success) { input.value = ''; alert('✅ Заявка отправлена: ' + targetName); loadFriendsAndRequests(true); }
            else alert('❌ ' + (data && data.message ? data.message : 'Ошибка'));
        }).catch(function() { alert('❌ Ошибка связи'); });
}

function handleRequest(fromUser, action) {
    chatUser = getActiveChatIdentity();
    if (!chatUser || !fromUser) return;
    fetch('/api/friends/request/respond', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: chatUser, from: fromUser, action: action }) })
        .then(function() { loadFriendsAndRequests(true); }).catch(function() {});
}

function updateTotalUnreadBadge() {
    var badge = document.getElementById('msg-unread-total');
    if (!badge) return;
    var total = 0;
    if (Array.isArray(friendsList)) friendsList.forEach(function(f) { if (f && f.unread > 0) total += f.unread; });
    if (Array.isArray(friendRequests)) total += friendRequests.length;
    badge.style.display = total > 0 ? 'inline-block' : 'none';
    if (total > 0) badge.innerText = total;
}

function compressImageForEdgeIfNeeded(file) {
    return new Promise(function(resolve) {
        if (!file || !file.type || file.type.indexOf('image/') !== 0 || file.type === 'image/gif') {
            return resolve(file);
        }
        if (file.size < 250 * 1024) return resolve(file);
        var reader = new FileReader();
        reader.onload = function(ev) {
            var img = new Image();
            img.onload = function() {
                var slowNow = (typeof isSlowEdgeConnection === 'function') && isSlowEdgeConnection();
                var maxSide = slowNow ? 960 : 1440;
                var quality = slowNow ? 0.62 : 0.78;
                var w = img.width || maxSide;
                var h = img.height || maxSide;
                if (w > maxSide || h > maxSide) {
                    if (w > h) { h = Math.round(h * (maxSide / w)); w = maxSide; }
                    else { w = Math.round(w * (maxSide / h)); h = maxSide; }
                }
                var cvs = document.createElement('canvas');
                cvs.width = w;
                cvs.height = h;
                cvs.getContext('2d').drawImage(img, 0, 0, w, h);
                cvs.toBlob(function(blob) {
                    resolve(blob && blob.size > 0 ? blob : file);
                }, 'image/jpeg', quality);
            };
            img.onerror = function() { resolve(file); };
            img.src = ev.target.result;
        };
        reader.onerror = function() { resolve(file); };
        reader.readAsDataURL(file);
    });
}

function uploadAnyFile(inputEl) {
    chatUser = getActiveChatIdentity();
    if (!inputEl || !inputEl.files || inputEl.files.length === 0 || !currentRoomId || !chatUser) return;
    var file = inputEl.files.item(0);
    if (!file) return;
    var qId = quotedMessageId || null;
    var qTxt = quotedMessageText || null;
    var qSnd = quotedMessageSender || null;
    var roomTarget = currentRoomId;
    var senderTarget = chatUser;
    cancelReply();
    inputEl.value = '';

    compressImageForEdgeIfNeeded(file).then(function(finalBlob) {
        var finalName = (finalBlob !== file && file.name)
            ? file.name.replace(/\.[^.]+$/, '.jpg')
            : (file.name || 'file.bin');
        enqueueChatPayload({
            sender: senderTarget,
            room: roomTarget,
            type: 'file',
            blob: finalBlob,
            fileName: finalName,
            quoteId: qId,
            quoteText: qTxt,
            quoteSender: qSnd
        });
    });
}


window.addEventListener('online', function() {
    clearNetworkErrorBanner();
    renderPendingBubbles();
    flushOutboxQueue(true);
    if (currentRoomId) { fetchMessages(); markChatAsRead(currentRoomId); }
});
document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'hidden') {
        saveTextOutboxToStorage();
    } else if (document.visibilityState === 'visible') {
        renderPendingBubbles();
        flushOutboxQueue();
        lastFriendsRenderSig = '';
        renderFriends();
    }
});
window.addEventListener('pagehide', function() { saveTextOutboxToStorage(); });
window.addEventListener('beforeunload', function() { saveTextOutboxToStorage(); });
setInterval(function() {
    if (document.visibilityState === 'visible') {
        if (currentRoomId) renderPendingBubbles();
        if (msbOutboxQueue.length > 0) flushOutboxQueue();
    }
}, 2000);

window.selectChat = selectChat; window.closeChatMobile = closeChatMobile; window.sendMessage = sendMessage;
window.toggleVoiceRecord = toggleVoiceRecord; window.toggleVideoRecord = toggleVideoRecord; window.uploadAnyFile = uploadAnyFile;
window.uploadMyAvatar = uploadMyAvatar; window.deleteFriend = deleteFriend; window.openCreateGroupModal = openCreateGroupModal;
window.closeGroupModal = closeGroupModal; window.submitCreateGroup = submitCreateGroup; window.sendFriendRequest = sendFriendRequest;
window.handleRequest = handleRequest; window.closeForwardModal = closeForwardModal; window.cancelReply = cancelReply;
window.inlineDeleteMessage = inlineDeleteMessage; window.playVideoWithSound = playVideoWithSound; window.syncMessengerAuth = syncMessengerAuth;
window.flushRetryQueue = flushRetryQueue;
var msbExtraClockTimer = null;
var msbToolbarExpanded = false;

var RECENT_EMOJIS_KEY = 'msb_recent_emojis_v1';

function getRecentEmojis() {
    try {
        var raw = localStorage.getItem(RECENT_EMOJIS_KEY);
        var parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.slice(0, 24) : [];
    } catch (e) { return []; }
}

function saveRecentEmoji(em) {
    if (!em) return;
    var list = getRecentEmojis().filter(function(x) { return x !== em; });
    list.unshift(em);
    if (list.length > 24) list = list.slice(0, 24);
    try { localStorage.setItem(RECENT_EMOJIS_KEY, JSON.stringify(list)); } catch (e) {}
    refreshRecentEmojisGrid();
}

function refreshRecentEmojisGrid() {
    var grid = document.getElementById('tg-recent-emoji-grid');
    var title = document.getElementById('tg-ecat-recent');
    if (!grid || !title) return;
    var recents = getRecentEmojis();
    if (recents.length === 0) {
        title.style.display = 'none';
        grid.style.display = 'none';
        grid.innerHTML = '';
        return;
    }
    title.style.display = 'block';
    grid.style.display = 'grid';
    grid.innerHTML = recents.map(function(em) {
        var liveCls = getLiveEmojiAnimClass(em) ? ' live-preview' : '';
        return '<button type="button" class="tg-emoji-item' + liveCls + '" onclick="insertTgEmoji(\'' + em + '\')">' + em + '</button>';
    }).join('');
}

var LIVE_EMOJI_MAP = {
    '❤️':'anim-heart','🧡':'anim-heart','💛':'anim-heart','💚':'anim-heart','💙':'anim-heart','💜':'anim-heart','💖':'anim-heart','💗':'anim-heart','💓':'anim-heart','💔':'anim-heart',
    '🔥':'anim-fire','💥':'anim-fire','⚡':'anim-fire','✨':'anim-fire','🌟':'anim-fire','🎆':'anim-fire',
    '😂':'anim-bounce','🤣':'anim-bounce','😍':'anim-bounce','🥳':'anim-bounce','🤩':'anim-bounce','😎':'anim-bounce','🚀':'anim-bounce','🚁':'anim-bounce','🛸':'anim-bounce','🏆':'anim-bounce',
    '👍':'anim-shake','👋':'anim-shake','👏':'anim-shake','🤝':'anim-shake','🙏':'anim-shake','💪':'anim-shake','🚨':'anim-shake','⚠️':'anim-shake','🎉':'anim-shake'
};

function getLiveEmojiAnimClass(em) {
    return LIVE_EMOJI_MAP[em] || '';
}

function renderMessageTextWithLiveEmojis(rawText) {
    var safe = escapeEdgeHtml(rawText || '');
    var trimmed = safe.trim();
    var emojiKeys = Object.keys(LIVE_EMOJI_MAP);
    var onlySmallCount = Array.from(trimmed).length <= 3 && emojiKeys.some(function(k) { return trimmed.indexOf(k) !== -1; });
    var isSolo = onlySmallCount && trimmed.replace(/[\s\uFE0F]/g, '').length <= 6;

    emojiKeys.forEach(function(em) {
        if (safe.indexOf(em) !== -1) {
            var cls = 'msb-live-emoji ' + LIVE_EMOJI_MAP[em] + (isSolo ? ' big-solo' : '');
            safe = safe.split(em).join('<span class="' + cls + '">' + em + '</span>');
        }
    });
    return safe;
}

var TG_EMOJI_CATEGORIES = [
    {
        id: 'live',
        icon: '✨',
        title: '✨ Живые смайлики',
        items: [
            '❤️','🔥','😂','🤣','👍','😍','🥳','🤩','🚀','💥',
            '⚡','👋','👏','🤝','🙏','💪','😎','💖','💗','💔',
            '✨','🌟','🚁','🏆','🎉','⚠️'
        ]
    },
    {
        id: 'faces',
        icon: '😀',
        title: 'Эмоции',

        items: [
            '😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊','😇','🥰','😍','🤩',
            '😘','😗','😚','😙','🥲','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🤫','🤔','🤐',
            '🤨','😐','😑','😶','😏','😒','🙄','😬','🤥','😌','😔','😪','🤤','😴','😷','🤒',
            '🤕','🤢','🤮','🤧','🥵','🥶','🥴','😵','🤯','🤠','🥳','🥸','😎','🤓','🧐','😕',
            '😟','🙁','☹️','😮','😯','😲','😳','🥺','😦','😧','😨','😰','😥','😢','😭','😱',
            '😖','😣','😞','😓','😩','😫','🥱','😤','😡','😠','🤬','😈','👿','💀','☠️','🤡'
        ]
    },
    {
        id: 'gestures',
        icon: '👍',
        title: 'Жесты',
        items: [
            '👋','🤚','🖐️','✋','🖖','👌','🤌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆',
            '🖕','👇','☝️','👍','👎','✊','👊','🤛','🤜','👏','🙌','👐','🤲','🤝','🙏','✍️',
            '💪','🦾','🦵','🦶','👂','🦻','👃','🧠','🫀','🫁','🦷','🦴','👀','👁️','👅','👄'
        ]
    },
    {
        id: 'tactical',
        icon: '🪖',
        title: 'Служба и техника',
        items: [
            '🪖','🎖️','🏅','🥇','🏆','🚀','🛸','🛰️','🚁','🛩️','✈️','🚢','🚤','⚓','🚜','🚛',
            '🚚','🚗','🚓','🚑','🚒','📡','📻','🔋','🔌','🔦','🧭','🗺️','📍','📌','💣','🧨',
            '🔪','🗡️','⚔️','🛡️','🏹','🎯','🔭','🔬','🩺','🩹','💊','💉','🩸','🧰','🔧','🔨'
        ]
    },
    {
        id: 'symbols',
        icon: '🔥',
        title: 'Знаки и природа',
        items: [
            '❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖',
            '🔥','⚡','💥','✨','💫','⭐','🌟','☀️','🌤️','⛅','🌥️','☁️','🌦️','🌧️','⛈️','🌩️',
            '❄️','☃️','🌊','💧','🌲','🌳','🌴','🌵','🌿','☘️','🍀','🍁','🍂','🍃','🌍','🌙',
            '✅','❌','⚠️','🚫','⛔','🆘','🆗','🆙','🆕','🔴','🟠','🟡','🟢','🔵','🟣','⚫'
        ]
    }
];

var tgRecordMediaMode = 'audio'; // 'audio' (🎙️) или 'video' (🎥)

function syncSendOrMicButton(forceStopUi) {
    var sendBtn = document.getElementById('send-btn');
    var tInput = document.getElementById('text-input');
    if (!sendBtn || !tInput) return;

    var hasText = tInput.value.trim().length > 0;
    var isRecAudio = !forceStopUi && Boolean(audioRecorder && audioRecorder.state !== 'inactive');
    var isRecVideo = !forceStopUi && Boolean(videoRecorder && videoRecorder.state !== 'inactive');
    var isRecAny = isRecAudio || isRecVideo;

    if (hasText && !isRecAny) {
        sendBtn.innerHTML = MSB_UI_SVGS.send;
        sendBtn.dataset.mode = 'send';
        sendBtn.classList.remove('is-mic-mode', 'recording', 'ready-send-rec');
    } else {
        sendBtn.dataset.mode = tgRecordMediaMode;
        sendBtn.classList.add('is-mic-mode');
        sendBtn.classList.toggle('recording', isRecAny);
        if (isRecAny) {
            sendBtn.innerHTML = MSB_UI_SVGS.send;
            sendBtn.classList.add('ready-send-rec');
        } else {
            sendBtn.classList.remove('ready-send-rec');
            sendBtn.innerHTML = (tgRecordMediaMode === 'video') ? MSB_UI_SVGS.video : MSB_UI_SVGS.mic;
        }
    }
}


function buildTelegramComposerLayout() {
    if (document.getElementById('tg-capsule-wrap')) return;

    var inputContainer = document.querySelector('#messenger-modal .input-container');
    var toolsRow = document.querySelector('#messenger-modal .tools-row');
    var inputRow = document.querySelector('#messenger-modal .input-row');
    var textInput = document.getElementById('text-input');
    var sendBtn = document.getElementById('send-btn');

    if (!inputContainer || !toolsRow || !inputRow || !textInput) return;


      if (toolsRow.getAttribute('data-tg-tools') !== '1') {
        toolsRow.setAttribute('data-tg-tools', '1');
        toolsRow.className = 'tools-row msb-radial-tools-row tg-radial-wave-tray';

        var fileInput = toolsRow.querySelector('input[type="file"]');
        toolsRow.innerHTML =
            '<div class="msb-wing msb-wing-left" id="msb-wing-left">' +
                '<button type="button" class="media-btn" onclick="document.getElementById(\'msb-radial-file-input\').click()" title="Прикрепить файл">' + MSB_UI_SVGS.clip + '</button>' +
                '<button type="button" class="media-btn" onclick="openShareContactModal()" title="Поделиться контактом">' + MSB_UI_SVGS.user + '</button>' +
            '</div>' +
            '<button type="button" id="msb-center-toggle-btn" class="media-btn msb-center-plus-btn" onclick="toggleMsbRadialToolbar(false)" title="Свернуть панель">' + MSB_UI_SVGS.close + '</button>' +
            '<div class="msb-wing msb-wing-right" id="msb-wing-right">' +
                '<button type="button" class="media-btn" onclick="openThemeSettingsModal()" title="Темы и Гифки">' + MSB_UI_SVGS.palette + '</button>' +
                '<button type="button" id="msb-plus-menu-btn" class="media-btn" onclick="event.stopPropagation(); toggleMsbPlusDropdown()" title="Разделы МСБ-55115">' + MSB_UI_SVGS.plus + '</button>' +
            '</div>';

        if (fileInput) {
            fileInput.id = 'msb-radial-file-input';
            toolsRow.appendChild(fileInput);
        } else {
            var newFile = document.createElement('input');
            newFile.type = 'file';
            newFile.id = 'msb-radial-file-input';
            newFile.style.display = 'none';
            newFile.onchange = function() { uploadAnyFile(this); };
            toolsRow.appendChild(newFile);
        }
    }

    if (!document.getElementById('tg-emoji-drawer')) {
        var emojiDrawer = document.createElement('div');
        emojiDrawer.id = 'tg-emoji-drawer';
        emojiDrawer.className = 'tg-emoji-drawer';

        var recentTabBtn = '<button type="button" class="tg-emoji-tab active" data-cat="recent" onclick="scrollToEmojiCat(\'recent\')" title="Недавние">🕘</button>';
        var tabsHtml = recentTabBtn + TG_EMOJI_CATEGORIES.map(function(cat) {
            return '<button type="button" class="tg-emoji-tab" ' +
                   'data-cat="' + cat.id + '" onclick="scrollToEmojiCat(\'' + cat.id + '\')" title="' + cat.title + '">' +
                   cat.icon + '</button>';
        }).join('');

        var recentBlockHtml =
            '<div class="tg-emoji-cat-title" id="tg-ecat-recent" style="display:none;">🕘 Недавние</div>' +
            '<div class="tg-emoji-grid" id="tg-recent-emoji-grid" style="display:none;"></div>';

        var bodyHtml = recentBlockHtml + TG_EMOJI_CATEGORIES.map(function(cat) {
            var btns = cat.items.map(function(em) {
                var liveCls = (cat.id === 'live' || getLiveEmojiAnimClass(em)) ? ' live-preview' : '';
                return '<button type="button" class="tg-emoji-item' + liveCls + '" onclick="insertTgEmoji(\'' + em + '\')">' + em + '</button>';
            }).join('');
            return '<div class="tg-emoji-cat-title" id="tg-ecat-' + cat.id + '">' + cat.title + '</div>' +
                   '<div class="tg-emoji-grid">' + btns + '</div>';
        }).join('');

        emojiDrawer.innerHTML =
            '<div class="tg-emoji-tabs-bar">' +
                tabsHtml +
                '<button type="button" class="tg-emoji-backspace" onclick="backspaceTgEmoji()" title="Удалить символ">⌫</button>' +
                '<button type="button" class="tg-emoji-close" onclick="toggleTgEmojiDrawer(false)" title="Закрыть">✖</button>' +
            '</div>' +
            '<div class="tg-emoji-scroll-area" id="tg-emoji-scroll-area">' + bodyHtml + '</div>';

        inputContainer.insertBefore(emojiDrawer, toolsRow);
        refreshRecentEmojisGrid();
    }


    if (!document.getElementById('tg-capsule-wrap')) {
        inputRow.classList.add('tg-full-input-row');

        var capsule = document.createElement('div');
        capsule.id = 'tg-capsule-wrap';
        capsule.className = 'tg-input-capsule';

        var smileBtn = document.createElement('button');
        smileBtn.type = 'button';
        smileBtn.id = 'tg-smile-btn';
        smileBtn.className = 'tg-inside-btn tg-smile-btn';
        smileBtn.innerHTML = MSB_UI_SVGS.smile;
        smileBtn.title = 'Смайлики';
        smileBtn.onpointerdown = function(e) {
            e.preventDefault();
            e.stopPropagation();
            toggleTgEmojiDrawer();
        };

        var plusBtn = document.createElement('button');
        plusBtn.type = 'button';
        plusBtn.id = 'tg-inside-plus-btn';
        plusBtn.className = 'tg-inside-btn tg-plus-btn';
        plusBtn.innerHTML = MSB_UI_SVGS.plus;
        plusBtn.title = 'Инструменты';
              plusBtn.onpointerdown = function(e) {
            e.preventDefault();
            e.stopPropagation();
            toggleMsbRadialToolbar(true);
        };


           inputRow.insertBefore(capsule, textInput);
        capsule.appendChild(smileBtn);
        capsule.appendChild(textInput);
        capsule.appendChild(plusBtn);
        if (sendBtn) {
            sendBtn.classList.add('tg-inside-send-btn');
            sendBtn.removeAttribute('onclick');
            sendBtn.onclick = null;

            var holdTimer = null;
            var recStartedInGesture = false;
            var startTouchY = 0;
            var lastTouchEventTs = 0;
            window.__msbHoldFingerDown = false;

            var isRecordingActiveNow = function() {
                return Boolean(
                    (audioRecorder && audioRecorder.state !== 'inactive') ||
                    (videoRecorder && videoRecorder.state !== 'inactive')
                );
            };

            var triggerLockedMediaRecording = function() {
                if (holdTimer) {
                    clearTimeout(holdTimer);
                    holdTimer = null;
                }
                if (recStartedInGesture) return;
                recStartedInGesture = true;
                tgRecLockedOrPaused = true;
                window.__msbHoldFingerDown = true;
                sendBtn.style.transform = '';
                if (navigator.vibrate) navigator.vibrate(35);

                if (tgRecordMediaMode === 'video') {
                    if (!videoRecorder || videoRecorder.state === 'inactive') toggleVideoRecord();
                } else {
                    if (!audioRecorder || audioRecorder.state === 'inactive') toggleVoiceRecord();
                }
            };

            var handleGestureStart = function(clientY) {
                if (isRecordingActiveNow()) return;
                if (sendBtn.dataset.mode === 'send') return;
                if (!currentRoomId) {
                    alert('Сначала выберите чат слева!');
                    return;
                }
                if (holdTimer) clearTimeout(holdTimer);
                window.__msbHoldFingerDown = true;
                recStartedInGesture = false;
                startTouchY = clientY || 0;
                holdTimer = setTimeout(triggerLockedMediaRecording, 450);
            };

            var handleGestureMove = function(clientY) {
                if (!window.__msbHoldFingerDown || recStartedInGesture || isRecordingActiveNow()) return;
                var deltaUp = startTouchY - (clientY || 0);
                if (deltaUp > 6) {
                    var visualLift = Math.min(75, deltaUp);
                    sendBtn.style.transform = 'translateY(-' + visualLift + 'px) scale(1.12)';
                } else {
                    sendBtn.style.transform = '';
                }
                if (deltaUp >= 75) {
                    triggerLockedMediaRecording();
                }
            };

            var handleGestureEnd = function() {
                sendBtn.style.transform = '';
                if (holdTimer) {
                    clearTimeout(holdTimer);
                    holdTimer = null;
                }
                if (!recStartedInGesture && sendBtn.dataset.mode !== 'send' && !isRecordingActiveNow()) {
                    window.__msbHoldFingerDown = false;
                    tgRecordMediaMode = (tgRecordMediaMode === 'audio') ? 'video' : 'audio';
                    if (navigator.vibrate) navigator.vibrate(15);
                    syncSendOrMicButton();
                }
            };

            sendBtn.addEventListener('touchstart', function(e) {
                lastTouchEventTs = Date.now();
                if (isRecordingActiveNow()) {
                    if (e.cancelable) e.preventDefault();
                    e.stopPropagation();
                    finishAndSendActiveRecording();
                    return;
                }
                if (sendBtn.dataset.mode === 'send') return;
                if (e.cancelable) e.preventDefault();
                e.stopPropagation();
                var t = e.touches && e.touches[0];
                handleGestureStart(t ? t.clientY : 0);
            }, { passive: false });

            sendBtn.addEventListener('touchmove', function(e) {
                if (sendBtn.dataset.mode === 'send' || isRecordingActiveNow()) return;
                if (e.cancelable) e.preventDefault();
                var t = e.touches && e.touches[0];
                if (t) handleGestureMove(t.clientY);
            }, { passive: false });

            sendBtn.addEventListener('touchend', function(e) {
                lastTouchEventTs = Date.now();
                if (isRecordingActiveNow()) return;
                if (sendBtn.dataset.mode === 'send') {
                    if (e.cancelable) e.preventDefault();
                    sendMessage();
                    return;
                }
                if (e.cancelable) e.preventDefault();
                handleGestureEnd();
            }, { passive: false });

            sendBtn.addEventListener('mousedown', function(e) {
                if (Date.now() - lastTouchEventTs < 600) return;
                if (isRecordingActiveNow()) {
                    e.preventDefault();
                    e.stopPropagation();
                    finishAndSendActiveRecording();
                    return;
                }
                if (sendBtn.dataset.mode === 'send') return;
                e.preventDefault();
                handleGestureStart(e.clientY);
            });

            window.addEventListener('mousemove', function(e) {
                if (Date.now() - lastTouchEventTs < 600) return;
                if (window.__msbHoldFingerDown && !recStartedInGesture && !isRecordingActiveNow()) {
                    handleGestureMove(e.clientY);
                }
            });

            window.addEventListener('mouseup', function() {
                if (Date.now() - lastTouchEventTs < 600) return;
                if (window.__msbHoldFingerDown && !recStartedInGesture && !isRecordingActiveNow()) {
                    handleGestureEnd();
                }
            });

            sendBtn.addEventListener('click', function(e) {
                if (isRecordingActiveNow()) {
                    e.preventDefault();
                    finishAndSendActiveRecording();
                    return;
                }
                if (sendBtn.dataset.mode === 'send') {
                    e.preventDefault();
                    sendMessage();
                }
            });

            sendBtn.addEventListener('contextmenu', function(e) { e.preventDefault(); });
            sendBtn.addEventListener('selectstart', function(e) { e.preventDefault(); });

            capsule.appendChild(sendBtn);
            syncSendOrMicButton();
        }

        textInput.addEventListener('focus', function() {
            toggleTgEmojiDrawer(false);
        });
    }
}

function toggleTgEmojiDrawer(forceState) {
    buildTelegramComposerLayout();
    var drawer = document.getElementById('tg-emoji-drawer');
    if (!drawer) return;
    var show = (typeof forceState === 'boolean') ? forceState : (drawer.style.display !== 'flex');
    drawer.style.display = show ? 'flex' : 'none';
}

function scrollToEmojiCat(catId) {
    var scrollBox = document.getElementById('tg-emoji-scroll-area');
    var targetEl = document.getElementById('tg-ecat-' + catId);
    if (scrollBox && targetEl) {
        scrollBox.scrollTo({ top: targetEl.offsetTop - scrollBox.offsetTop, behavior: 'smooth' });
    }
    document.querySelectorAll('.tg-emoji-tab').forEach(function(btn) {
        btn.classList.toggle('active', btn.getAttribute('data-cat') === catId);
    });
}

function insertTgEmoji(emojiChar) {
    saveRecentEmoji(emojiChar);
    if (window.__msbNatActive && window.MsbNative && typeof window.MsbNative.appendChatEmoji === 'function') {
        window.MsbNative.appendChatEmoji(emojiChar);
        return;
    }
    var inp = document.getElementById('text-input');
    if (!inp || inp.disabled) return;
    var start = (typeof inp.selectionStart === 'number') ? inp.selectionStart : inp.value.length;
    var end = (typeof inp.selectionEnd === 'number') ? inp.selectionEnd : inp.value.length;
    inp.value = inp.value.slice(0, start) + emojiChar + inp.value.slice(end);
    var nextPos = start + emojiChar.length;
    inp.setSelectionRange(nextPos, nextPos);
    inp.dispatchEvent(new Event('input'));
}


function backspaceTgEmoji() {
    var inp = document.getElementById('text-input');
    if (!inp || inp.disabled || !inp.value) return;
    var start = (typeof inp.selectionStart === 'number') ? inp.selectionStart : inp.value.length;
    var end = (typeof inp.selectionEnd === 'number') ? inp.selectionEnd : inp.value.length;
    if (start !== end) {
        inp.value = inp.value.slice(0, start) + inp.value.slice(end);
        inp.setSelectionRange(start, start);
    } else if (start > 0) {
        var before = Array.from(inp.value.slice(0, start));
        before.pop();
        var newBefore = before.join('');
        inp.value = newBefore + inp.value.slice(end);
        inp.setSelectionRange(newBefore.length, newBefore.length);
    }
    inp.focus();
    inp.dispatchEvent(new Event('input'));
}


function toggleMsbRadialToolbar(forceState) {
    buildTelegramComposerLayout();
    var toolsRow = document.querySelector('#messenger-modal .tools-row');
    var insidePlus = document.getElementById('tg-inside-plus-btn');
    var drop = document.getElementById('msb-plus-dropdown');
    if (!toolsRow) return;

    msbToolbarExpanded = (typeof forceState === 'boolean') ? forceState : !msbToolbarExpanded;
    toolsRow.classList.toggle('open', msbToolbarExpanded);
    toolsRow.classList.toggle('expanded', msbToolbarExpanded);

    if (insidePlus) {
        insidePlus.style.display = msbToolbarExpanded ? 'none' : 'flex';
    }

    if (!msbToolbarExpanded && drop) {
        drop.classList.remove('open');
    }
}


window.toggleTgEmojiDrawer = toggleTgEmojiDrawer;
window.scrollToEmojiCat = scrollToEmojiCat;
window.insertTgEmoji = insertTgEmoji;
window.backspaceTgEmoji = backspaceTgEmoji;

function ensureMessengerExtraHub() {
    buildTelegramComposerLayout();


    if (!document.getElementById('msb-plus-dropdown')) {
        var inputContainer = document.querySelector('#messenger-modal .input-container');
        if (inputContainer) {
            inputContainer.style.position = 'relative';
            var drop = document.createElement('div');
            drop.id = 'msb-plus-dropdown';
            drop.className = 'msb-plus-dropdown';
            var streamMenuItem = canCurrentUserBroadcastStream()
                ? '<div class="msb-plus-item" onclick="openCreateStreamRoomModal()"><span>🎥</span><span>Стрим</span></div>'
                : '';
            drop.innerHTML =
                '<div class="msb-plus-item" onclick="openMsbDevTab(\'📡 Каналы\')"><span>📡</span><span>Каналы</span></div>' +
                '<div class="msb-plus-item" onclick="openMsbDevTab(\'⭐ Избранное\')"><span>⭐</span><span>Избранное</span></div>' +
                streamMenuItem +
                '<div class="msb-plus-item" onclick="openMsbDevTab(\'👤 Личное\')"><span>👤</span><span>Личное</span></div>' +
                '<div class="msb-plus-item" onclick="openMsbDevTab(\'💳 Кошелек\')"><span>💳</span><span>Кошелек</span></div>';
            inputContainer.appendChild(drop);
        }
    }

    if (!document.getElementById('msb-dev-tab-modal')) {
        var modal = document.createElement('div');
        modal.id = 'msb-dev-tab-modal';
        modal.className = 'custom-modal-overlay';
        modal.style.zIndex = '230000';
        modal.innerHTML =
            '<div class="msb-dev-tab-card">' +
                '<div class="msb-dev-tab-header">' +
                    '<span id="msb-dev-tab-title">Раздел</span>' +
                    '<button type="button" class="modal-close" onclick="closeMsbDevTab()">&times;</button>' +
                '</div>' +
                '<div class="msb-dev-clock-box">' +
                    '<div id="msb-dev-live-clock" class="msb-dev-clock-time">00:00:00</div>' +
                    '<div id="msb-dev-live-date" class="msb-dev-clock-date">—</div>' +
                '</div>' +
                '<div class="msb-dev-status-text">в разработке МСБ55115</div>' +
                '<button type="button" class="alert-btn" style="margin-top:16px;" onclick="closeMsbDevTab()">ЗАКРЫТЬ</button>' +
            '</div>';
        modal.onclick = function(e) {
            if (e.target === modal) closeMsbDevTab();
        };
        document.body.appendChild(modal);
    }
}

function toggleMsbPlusDropdown() {
    ensureMessengerExtraHub();
    var drop = document.getElementById('msb-plus-dropdown');
    if (!drop) return;
    var isOpen = drop.classList.contains('open');
    drop.classList.toggle('open', !isOpen);
}

function updateMsbDevClock() {
    var clockEl = document.getElementById('msb-dev-live-clock');
    var dateEl = document.getElementById('msb-dev-live-date');
    if (!clockEl) return;
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, '0');
    var mm = String(now.getMinutes()).padStart(2, '0');
    var ss = String(now.getSeconds()).padStart(2, '0');
    clockEl.textContent = hh + ':' + mm + ':' + ss;
    if (dateEl) {
        var dd = String(now.getDate()).padStart(2, '0');
        var mon = String(now.getMonth() + 1).padStart(2, '0');
        var yyyy = now.getFullYear();
        dateEl.textContent = dd + '.' + mon + '.' + yyyy;
    }
}

function openMsbDevTab(tabTitle) {
    ensureMessengerExtraHub();
    var drop = document.getElementById('msb-plus-dropdown');
    if (drop) drop.classList.remove('open');

    if (String(tabTitle).indexOf('Каналы') !== -1) {
        openMsbChannelsFeedModal();
        return;
    }

    var titleEl = document.getElementById('msb-dev-tab-title');
    var modal = document.getElementById('msb-dev-tab-modal');
    if (titleEl) titleEl.textContent = tabTitle;
    updateMsbDevClock();
    if (msbExtraClockTimer) clearInterval(msbExtraClockTimer);
    msbExtraClockTimer = setInterval(updateMsbDevClock, 1000);
    if (modal) modal.style.display = 'flex';
}

function openMsbChannelsFeedModal() {
    var modal = document.getElementById('msb-channels-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'msb-channels-modal';
        modal.className = 'msb-work-fullscreen-modal';
        modal.style.zIndex = '232000';
        modal.innerHTML = [
            '<div class="msb-work-window-header">',
            '  <span style="font-weight:900; font-size:15px; color:#f8fafc;">📡 КАНАЛЫ • ЭФИР</span>',
            '  <div style="display:flex; gap:6px; align-items:center;">',
            '    <button type="button" class="msb-channel-add-btn" onclick="pullMoreChannelReels()" title="Подгрузить свежие и перемешать">🎲 Эфир</button>',
            '    <button type="button" class="msb-channel-add-btn" onclick="toggleChannelUploadBox()">➕ Свой</button>',
            '    <button type="button" class="msb-work-close-btn" onclick="closeMsbChannelsModal()">✖</button>',
            '  </div>',
            '</div>',
            '<div id="msb-channel-upload-box" class="msb-channel-upload-box" style="display:none;">',
            '  <input type="text" id="msb-channel-title-inp" class="search-input" placeholder="Подпись к ролику (например: Прикол 😂)..." style="width:100%; margin-bottom:8px;">',
            '  <div style="display:flex; gap:8px; align-items:center;">',
            '    <input type="file" id="msb-channel-file-inp" accept="video/*" style="flex:1; color:#cbd5e1; font-size:12px;">',
            '    <button type="button" id="msb-channel-send-btn" class="msb-channel-add-btn" onclick="uploadChannelVideo()">📤 Залить</button>',
            '  </div>',
            '  <div id="msb-channel-upload-status" style="display:none; margin-top:8px; font-size:12px; color:#facc15; font-weight:bold;"></div>',
            '</div>',
            '<div id="msb-channels-feed-list" class="msb-channels-feed-list"></div>'
        ].join('');
        document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    loadMsbChannelsFeed();
}

function closeMsbChannelsModal() {
    var modal = document.getElementById('msb-channels-modal');
    if (modal) {
        modal.querySelectorAll('video').forEach(function(v) {
            try { v.pause(); } catch (e) {}
        });
        modal.style.display = 'none';
    }
}

function toggleChannelUploadBox() {
    var box = document.getElementById('msb-channel-upload-box');
    if (!box) return;
    box.style.display = (box.style.display === 'none') ? 'block' : 'none';
}

var MSB_FALLBACK_RU_REELS = new Array();

var MSB_HUMOR_TOPICS = Array.of(
    'смешные приколы',
    'приколы с животными',
    'смешные коты',
    'юмор скетчи',
    'приколы до слез',
    'веселые видео'
);

async function fetchClientRutubeShorts() {
    try {
        var q = MSB_HUMOR_TOPICS.at(Math.floor(Math.random() * MSB_HUMOR_TOPICS.length));
        var ctrl = new AbortController();
        var timer = setTimeout(function() { ctrl.abort(); }, 5000);
        var apiPath = ['/api', 'search', 'video', ''].join('/');
        var url = 'https://rutube.ru' + apiPath + '?query=' + encodeURIComponent(q) + '&format=json';
        var res = await fetch(url, { signal: ctrl.signal });
        clearTimeout(timer);
        if (!res.ok) return new Array();
        var data = await res.json();
        var results = (data && Array.isArray(data.results)) ? data.results : new Array();
        var out = new Array();
        results.forEach(function(v) {
            if (!v || !v.id || v.is_adult || v.is_hidden || v.is_deleted || v.is_locked || v.is_livestream) return;
            if (Number(v.duration || 0) > 300) return;
            var embUrl = v.embed_url ? String(v.embed_url) : ('https://rutube.ru' + ['/play', 'embed', String(v.id)].join('/'));
            if (embUrl.indexOf('/play/embed/') === -1) return;
            out.push({
                id: 'rt_live_' + String(v.id),
                author: '📺 ' + ((v.author && v.author.name) ? String(v.author.name).slice(0, 22) : 'Rutube Юмор'),
                isAuto: true,
                mediaKind: 'iframe',
                title: String(v.title || 'Прикол дня 😂').slice(0, 110),
                videoUrl: embUrl,
                time: 'Прямой эфир',
                likes: new Array()
            });
        });
        return out.sort(function() { return Math.random() - 0.5; }).slice(0, 12);
    } catch (e) {
        return new Array();
    }
}


function pullMoreChannelReels() {
    var listEl = document.getElementById('msb-channels-feed-list');
    if (listEl) {
        listEl.innerHTML = '<div class="chat-placeholder">🎲 Переключаем волну эфира...</div>';
    }
    var done = false;
    var finish = function() {
        if (done) return;
        done = true;
        loadMsbChannelsFeed(true);
    };
    var safetyTimer = setTimeout(finish, 3000);

    fetch('/api/channels/pull-now', { method: 'POST' })
        .then(function() { clearTimeout(safetyTimer); finish(); })
        .catch(function() { clearTimeout(safetyTimer); finish(); });
}

async function loadMsbChannelsFeed(forceShuffle) {
    var listEl = document.getElementById('msb-channels-feed-list');
    if (!listEl) return;
    var me = String(getActiveChatIdentity() || '').trim().toLowerCase();
    var isAdm = (typeof currentUser !== 'undefined' && currentUser === 'АДМИН') || (me === 'муравей');

    var serverItems = new Array();
    try {
        var r = await fetch('/api/channels/list?t=' + Date.now());
        var d = await r.json();
        if (d && Array.isArray(d.videos)) serverItems = d.videos;
    } catch (e) {}

    var clientLive = new Array();
    if (forceShuffle || serverItems.length < 4) {
        clientLive = await fetchClientRutubeShorts();
    }

    var userUploads = serverItems.filter(function(x) { return x && !x.isAuto; });
    var autoPool = serverItems.filter(function(x) { return x && x.isAuto; }).concat(clientLive);

    autoPool.sort(function() { return Math.random() - 0.5; });


    var seenUrls = new Set();
    var finalFeed = new Array();
    userUploads.concat(autoPool).forEach(function(it) {
        if (!it || !it.videoUrl || seenUrls.has(it.videoUrl)) return;
        seenUrls.add(it.videoUrl);
        finalFeed.push(it);
    });

    listEl.innerHTML = '';
	    if (finalFeed.length === 0) {
        listEl.innerHTML = '<div class="chat-placeholder">📡 Нажмите «🎲 Эфир» или загрузите свой ролик кнопкой «➕ Свой»!</div>';
        return;
    }

    finalFeed.slice(0, 25).forEach(function(item) {
        var card = document.createElement('div');
        card.className = 'msb-reel-card';
        var likesArr = Array.isArray(item.likes) ? item.likes : new Array();
        var isLiked = me && likesArr.includes(me);
        var canDel = !String(item.id).startsWith('rt_live_') && !String(item.id).startsWith('ru_fb_') &&
                     (isAdm || (me && String(item.author || '').trim().toLowerCase() === me));
        var vidSrc = window.resolveMsbMediaUrl ? window.resolveMsbMediaUrl(item.videoUrl) : item.videoUrl;
        var sourceBadge = item.isAuto
            ? '<span class="msb-reel-auto-pill">АВТО-ЭФИР</span>'
            : '<span class="msb-reel-auto-pill" style="color:#4ade80;border-color:#4ade80;">НАШ БОЕЦ</span>';

        var delHtml = canDel
            ? '<button type="button" class="msb-reel-del-btn" onclick="deleteChannelVideo(\'' + item.id + '\')" title="Удалить">🗑️</button>'
            : '';

        var isIframe = (item.mediaKind === 'iframe') ||
                       String(vidSrc).indexOf('/play/embed/') !== -1 ||
                       String(vidSrc).indexOf('://vk.com') !== -1;

        var playerHtml = isIframe
            ? '<iframe class="msb-reel-iframe" src="' + vidSrc + '" frameborder="0" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen loading="lazy"></iframe>'
            : '<video class="msb-reel-video" src="' + vidSrc + '" controls playsinline preload="metadata" onplay="pauseOtherChannelVideos(this)"></video>';

        card.innerHTML = Array.of(
            '<div class="msb-reel-header">',
            '  <div>',
            '    <span class="msb-reel-author">' + escapeEdgeHtml(item.author || 'Боец') + '</span>',
            sourceBadge,
            '    <span class="msb-reel-time">' + escapeEdgeHtml(item.time || '') + '</span>',
            '  </div>',
            delHtml,
            '</div>',
            '<div class="msb-reel-title">' + escapeEdgeHtml(item.title || '') + '</div>',
            playerHtml,
            '<div class="msb-reel-footer">',
            '  <button type="button" class="msb-reel-like-btn ' + (isLiked ? 'liked' : '') + '" onclick="toggleChannelVideoLike(\'' + item.id + '\', this)">',
            '    ' + (isLiked ? '❤️' : '🤍') + ' ' + likesArr.length,
            '  </button>',
            '</div>'
        ).join('');
        listEl.appendChild(card);
    });
}

function pauseOtherChannelVideos(activeVid) {
    var listEl = document.getElementById('msb-channels-feed-list');
    if (!listEl) return;
    listEl.querySelectorAll('video').forEach(function(v) {
        if (v !== activeVid) {
            try { v.pause(); } catch (e) {}
        }
    });
}

function toggleChannelVideoLike(videoId, btnEl) {
    var me = getActiveChatIdentity();
    if (!me) return;
    fetch('/api/channels/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: videoId, user: me })
    }).then(function() {
        if (btnEl) {
            var likedNow = !btnEl.classList.contains('liked');
            btnEl.classList.toggle('liked', likedNow);
            var num = parseInt(btnEl.textContent.replace(/\D+/g, ''), 10) || 0;
            num = likedNow ? (num + 1) : Math.max(0, num - 1);
            btnEl.textContent = (likedNow ? '❤️ ' : '🤍 ') + num;
        }
    }).catch(function() {});
}

function uploadChannelVideo() {
    var me = getActiveChatIdentity();
    if (!me) return alert('Сначала войдите под своим позывным!');
    var fileInp = document.getElementById('msb-channel-file-inp');
    var titleInp = document.getElementById('msb-channel-title-inp');
    var statusEl = document.getElementById('msb-channel-upload-status');
    var sendBtn = document.getElementById('msb-channel-send-btn');

    if (!fileInp || !fileInp.files || fileInp.files.length === 0) {
        return alert('Выберите видеоролик с устройства!');
    }
    var file = fileInp.files.item(0);
    if (!file) return alert('Файл не выбран!');
    if (file.size > 60 * 1024 * 1024) {
        return alert('Ролик слишком большой (максимум 60 МБ). Выберите короткое видео!');
    }

    var title = (titleInp && titleInp.value.trim()) ? titleInp.value.trim() : 'Юмор МСБ-55115 😂';
    if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.style.color = '#facc15';
        statusEl.textContent = '⏳ Отправка ролика на сервер...';
    }
    if (sendBtn) sendBtn.disabled = true;

    var upUrl = '/api/channels/upload' +
        '?sender=' + encodeURIComponent(me) +
        '&title=' + encodeURIComponent(title) +
        '&filename=' + encodeURIComponent(file.name || 'reel.mp4');

    fetch(upUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: file
    })
    .then(function(r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
    })
    .then(function(d) {
        if (d && d.ok) {
            fileInp.value = '';
            if (titleInp) titleInp.value = '';
            if (statusEl) statusEl.style.display = 'none';
            toggleChannelUploadBox();
            loadMsbChannelsFeed();
        } else {
            throw new Error('Save failed');
        }
    })
    .catch(function() {
        if (statusEl) {
            statusEl.style.color = '#ef4444';
            statusEl.textContent = '❌ Ошибка загрузки ролика на сервер';
        }
    })
    .finally(function() {
        if (sendBtn) sendBtn.disabled = false;
    });
}

function deleteChannelVideo(videoId) {
    if (!confirm('Удалить этот видеоролик из канала?')) return;
    fetch('/api/channels/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: videoId })
    }).then(function() { loadMsbChannelsFeed(); }).catch(function() {});
}

window.openMsbChannelsFeedModal = openMsbChannelsFeedModal;
window.closeMsbChannelsModal = closeMsbChannelsModal;
window.toggleChannelUploadBox = toggleChannelUploadBox;
window.pullMoreChannelReels = pullMoreChannelReels;
window.uploadChannelVideo = uploadChannelVideo;
window.loadMsbChannelsFeed = loadMsbChannelsFeed;
window.pauseOtherChannelVideos = pauseOtherChannelVideos;
window.toggleChannelVideoLike = toggleChannelVideoLike;
window.deleteChannelVideo = deleteChannelVideo;


function closeMsbDevTab() {
    var modal = document.getElementById('msb-dev-tab-modal');
    if (modal) modal.style.display = 'none';
    if (msbExtraClockTimer) {
        clearInterval(msbExtraClockTimer);
        msbExtraClockTimer = null;
    }
}

document.addEventListener('click', function(e) {
    var drop = document.getElementById('msb-plus-dropdown');
    var btn = document.getElementById('msb-plus-menu-btn');
    if (drop && drop.classList.contains('open')) {
        if (!drop.contains(e.target) && e.target !== btn) {
            drop.classList.remove('open');
        }
    }
});

document.addEventListener('DOMContentLoaded', ensureMessengerExtraHub);
setTimeout(ensureMessengerExtraHub, 250);

window.toggleMsbRadialToolbar = toggleMsbRadialToolbar;
window.openMsbDevTab = openMsbDevTab;
window.closeMsbDevTab = closeMsbDevTab;
window.toggleMsbPlusDropdown = toggleMsbPlusDropdown;

function openShareContactModal() {
    chatUser = getActiveChatIdentity();
    if (!currentRoomId || !chatUser) {
        alert('Сначала откройте чат, куда хотите отправить контакт!');
        return;
    }
    toggleMsbRadialToolbar(false);

    var modal = document.getElementById('msb-share-contact-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'msb-share-contact-modal';
        modal.className = 'modal-overlay';
        modal.style.zIndex = '235000';
        modal.innerHTML =
            '<div class="modal-box msb-themed-card">' +
                '<h3 class="msb-themed-title"><span>👤 Поделиться контактом</span>' +
                '<button type="button" class="modal-close" onclick="document.getElementById(\'msb-share-contact-modal\').style.display=\'none\'">&times;</button></h3>' +
                '<div id="msb-share-contact-list" class="modal-list"></div>' +
            '</div>';
        modal.onclick = function(e) {
            if (e.target === modal) modal.style.display = 'none';
        };
        document.body.appendChild(modal);
    }

    var listEl = document.getElementById('msb-share-contact-list');
    listEl.innerHTML = '';
    var contacts = friendsList.filter(function(f) { return f && !f.isGroup; });

    if (contacts.length === 0) {
        listEl.innerHTML = '<div style="color:#94a3b8;text-align:center;padding:14px;">В вашем списке пока нет друзей</div>';
    } else {
        contacts.forEach(function(c) {
            var row = document.createElement('div');
            row.className = 'modal-item';
            var unitTxt = c.unit ? (' (' + escapeEdgeHtml(c.unit) + ')') : '';
            row.innerHTML =
                '<span>👤 <b>' + escapeEdgeHtml(c.name) + '</b>' + unitTxt + '</span>' +
                '<span style="color:#4ade80;font-weight:800;">Отправить ➤</span>';
            row.onclick = function() {
                modal.style.display = 'none';
                var qId = quotedMessageId || null, qTxt = quotedMessageText || null, qSnd = quotedMessageSender || null;
                cancelReply();
                enqueueChatPayload({
                    sender: chatUser,
                    room: currentRoomId,
                    type: 'contact',
                    text: JSON.stringify({ name: c.name, unit: c.unit || '' }),
                    quoteId: qId,
                    quoteText: qTxt,
                    quoteSender: qSnd
                });
            };
            listEl.appendChild(row);
        });
    }
    modal.style.display = 'flex';
}

function openSharedContactChat(targetName) {
    chatUser = getActiveChatIdentity();
    if (!targetName || !chatUser) return;
    if (targetName.toLowerCase() === chatUser.toLowerCase()) {
        alert('Это ваш собственный контакт!');
        return;
    }
    var existing = friendsList.find(function(f) {
        return f && !f.isGroup && String(f.name || '').toLowerCase() === targetName.toLowerCase();
    });
    if (existing) {
        selectChat(existing);
    } else {
        if (confirm('Добавить бойца «' + targetName + '» в друзья и открыть чат?')) {
            fetch('/api/friends/request/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ from: chatUser, to: targetName })
            }).catch(function() {});
        }
             selectChat({ name: targetName, isGroup: false, avatar: '', online: true });
    }
}

window.openShareContactModal = openShareContactModal;
window.openSharedContactChat = openSharedContactChat;

(function initSmoothChatScrollBoost() {
    var scrollTimer = null;
    function bindScroll() {
        var mDiv = document.getElementById('messages');
        if (!mDiv || mDiv.getAttribute('data-smooth-bound') === '1') return;
        mDiv.setAttribute('data-smooth-bound', '1');
        mDiv.addEventListener('scroll', function() {
            if (!mDiv.classList.contains('is-scrolling')) {
                mDiv.classList.add('is-scrolling');
            }
            if (scrollTimer) clearTimeout(scrollTimer);
            scrollTimer = setTimeout(function() {
                mDiv.classList.remove('is-scrolling');
            }, 180);
        }, { passive: true });
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindScroll);
    } else {
        bindScroll();
    }
})();

function applyCustomChatWallpaper(dataUrl) {
    var mDiv = document.getElementById('messages');
    var chatArea = document.querySelector('#messenger-modal .chat-area');
    var targets = [mDiv, chatArea].filter(Boolean);
    if (!targets.length) return;

    if (dataUrl) {
        targets.forEach(function(el) {
            el.style.setProperty('background-image', 'linear-gradient(rgba(9,13,22,0.45), rgba(9,13,22,0.55)), url("' + dataUrl + '")', 'important');
            el.style.setProperty('background-size', 'cover', 'important');
            el.style.setProperty('background-position', 'center center', 'important');
            el.style.setProperty('background-repeat', 'no-repeat', 'important');
        });
    } else {
        targets.forEach(function(el) {
            el.style.removeProperty('background-image');
            el.style.removeProperty('background-size');
            el.style.removeProperty('background-position');
            el.style.removeProperty('background-repeat');
        });
    }
}

function handleCustomWallpaperFile(inputEl) {
    if (!inputEl || !inputEl.files || !inputEl.files[0]) return;
    var file = inputEl.files[0];
    var reader = new FileReader();
    reader.onload = function(ev) {
        var img = new Image();
        img.onload = function() {
            var maxSide = 1280;
            var w = img.width;
            var h = img.height;
            if (w > maxSide || h > maxSide) {
                if (w > h) { h = Math.round(h * maxSide / w); w = maxSide; }
                else { w = Math.round(w * maxSide / h); h = maxSide; }
            }
            var cvs = document.createElement('canvas');
            cvs.width = w;
            cvs.height = h;
            cvs.getContext('2d').drawImage(img, 0, 0, w, h);
            var compressed = cvs.toDataURL('image/jpeg', 0.82);
            try { localStorage.setItem('msb_custom_chat_wallpaper_v1', compressed); } catch (e) {}
            applyCustomChatWallpaper(compressed);
        };
        img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    inputEl.value = '';
}

function openCustomWallpaperSheet() {
    var sheet = document.getElementById('msb-wallpaper-sheet');
    if (!sheet) {
        sheet = document.createElement('div');
        sheet.id = 'msb-wallpaper-sheet';
        sheet.className = 'custom-modal-overlay';
        sheet.style.zIndex = '240000';
        sheet.innerHTML = [
            '<div class="login-box msb-themed-card" style="max-width:340px;">',
            '  <div class="msb-themed-title" style="font-size:15px;">🖼️ Обои чата МСБ-55115</div>',
            '  <input type="file" id="msb-wallpaper-file-inp" accept="image/*" style="display:none;" onchange="handleCustomWallpaperFile(this); document.getElementById(\'msb-wallpaper-sheet\').style.display=\'none\';">',
            '  <button type="button" class="msb-themed-btn" style="margin-bottom:8px;" onclick="var f=document.getElementById(\'msb-wallpaper-file-inp\'); if(f){f.value=\'\'; f.click();}">📷 Выбрать картинку из галереи</button>',
            '  <button type="button" class="msb-themed-btn-alt" style="margin-bottom:8px;" onclick="try{localStorage.removeItem(\'msb_custom_chat_wallpaper_v1\');}catch(e){} applyCustomChatWallpaper(\'\'); document.getElementById(\'msb-wallpaper-sheet\').style.display=\'none\';">🔄 Вернуть стандартные обои</button>',
            '  <button type="button" class="viewer-btn" onclick="document.getElementById(\'msb-wallpaper-sheet\').style.display=\'none\'">Отмена</button>',
            '</div>'
        ].join('');
        sheet.onclick = function(e) { if (e.target === sheet) sheet.style.display = 'none'; };
        document.body.appendChild(sheet);
    }
    sheet.style.display = 'flex';
}

(function initChatWallpaperLongPress() {
    function bindWallpaperHold() {
        var savedWp = '';
        try { savedWp = localStorage.getItem('msb_custom_chat_wallpaper_v1') || ''; } catch (e) {}
        if (savedWp) applyCustomChatWallpaper(savedWp);

        var mDiv = document.getElementById('messages');
        if (!mDiv || mDiv.getAttribute('data-wp-hold') === '1') return;
        mDiv.setAttribute('data-wp-hold', '1');

        var wpTimer = null;
        var sx = 0, sy = 0;

        mDiv.addEventListener('touchstart', function(e) {
            // Срабатывает только при зажатии на пустом фоне обоев (не на сообщении, кнопке или видео)
            if (e.target && e.target.closest('.bubble, button, a, input, textarea, video, audio, img')) return;
            var t = e.touches && e.touches[0];
            if (!t) return;
            sx = t.clientX;
            sy = t.clientY;
            if (wpTimer) clearTimeout(wpTimer);
            wpTimer = setTimeout(function() {
                wpTimer = null;
                if (navigator.vibrate) navigator.vibrate(45);
                openCustomWallpaperSheet();
            }, 520);
        }, { passive: true });

        mDiv.addEventListener('touchmove', function(e) {
            if (!wpTimer) return;
            var t = e.touches && e.touches[0];
            if (t && (Math.abs(t.clientX - sx) > 14 || Math.abs(t.clientY - sy) > 14)) {
                clearTimeout(wpTimer);
                wpTimer = null;
            }
        }, { passive: true });

        mDiv.addEventListener('touchend', function() {
            if (wpTimer) { clearTimeout(wpTimer); wpTimer = null; }
        });
        mDiv.addEventListener('touchcancel', function() {
            if (wpTimer) { clearTimeout(wpTimer); wpTimer = null; }
        });
        mDiv.addEventListener('contextmenu', function(e) {
            if (e.target && e.target.closest('.bubble, button, a, video, audio, img')) return;
            e.preventDefault();
            openCustomWallpaperSheet();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindWallpaperHold);
    } else {
        bindWallpaperHold();
    }
    setTimeout(bindWallpaperHold, 500);
})();

window.applyCustomChatWallpaper = applyCustomChatWallpaper;
window.handleCustomWallpaperFile = handleCustomWallpaperFile;
window.openCustomWallpaperSheet = openCustomWallpaperSheet;

function ensureChatClearTrashBtn() {
    mountChatHeaderIntoTopbar();
    var targetContainer = document.getElementById('msb-top-partner-bar') || document.querySelector('#messenger-modal .chat-header');
    if (!targetContainer) return;
    targetContainer.style.position = 'relative';

    var oldCalls = document.querySelector('#messenger-modal .chat-header-calls');
    if (oldCalls) oldCalls.style.display = 'none';


    var hub = document.getElementById('msb-chat-actions-hub');
    if (!hub) {
        hub = document.createElement('div');
        hub.id = 'msb-chat-actions-hub';
        hub.className = 'msb-chat-actions-hub';
        hub.innerHTML = [
            '<button type="button" id="msb-chat-hub-btn" class="msb-chat-hub-btn">',
            '  <span class="hub-mini-trio">',
            '    <span class="hm-ico hm-call">' + MSB_UI_SVGS.phone + '</span>',
            '    <span class="hm-ico hm-vid">' + MSB_UI_SVGS.video + '</span>',
            '    <span class="hm-ico hm-del">' + MSB_UI_SVGS.trash + '</span>',
            '  </span>',
            '  <span class="hub-caret">▾</span>',
            '</button>',
            '<div id="msb-chat-hub-menu" class="msb-chat-hub-menu">',
            '  <button type="button" class="msb-hub-item call" id="msb-hub-act-audio" title="Аудиозвонок">' + MSB_UI_SVGS.phone + '</button>',
            '  <button type="button" class="msb-hub-item video" id="msb-hub-act-video" title="Видеозвонок">' + MSB_UI_SVGS.video + '</button>',
            '  <button type="button" class="msb-hub-item trash" id="msb-hub-act-trash" title="Очистить чат">' + MSB_UI_SVGS.trash + '</button>',
            '</div>'
        ].join('');

        targetContainer.appendChild(hub);


        var toggleBtn = document.getElementById('msb-chat-hub-btn');
        var menuEl = document.getElementById('msb-chat-hub-menu');

        toggleBtn.onclick = function(e) {
            e.stopPropagation();
            var isOpen = menuEl.classList.contains('open');
            menuEl.classList.toggle('open', !isOpen);
            toggleBtn.classList.toggle('active', !isOpen);
        };

        document.getElementById('msb-hub-act-audio').onclick = function(e) {
            e.stopPropagation();
            menuEl.classList.remove('open');
            toggleBtn.classList.remove('active');
            triggerCallInDev('Аудиозвонок', currentPartner);
        };

        document.getElementById('msb-hub-act-video').onclick = function(e) {
            e.stopPropagation();
            menuEl.classList.remove('open');
            toggleBtn.classList.remove('active');
            triggerCallInDev('Видеозвонок', currentPartner);
        };

        document.getElementById('msb-hub-act-trash').onclick = function(e) {
            e.stopPropagation();
            menuEl.classList.remove('open');
            toggleBtn.classList.remove('active');
            clearCurrentRoomHistoryForever();
        };

        document.addEventListener('click', function(ev) {
            if (menuEl.classList.contains('open') && !hub.contains(ev.target)) {
                menuEl.classList.remove('open');
                toggleBtn.classList.remove('active');
            }
        });
    }

    if (hub.parentElement !== targetContainer) {
        targetContainer.appendChild(hub);
    }
    var menuRef = document.getElementById('msb-chat-hub-menu');
    var btnRef = document.getElementById('msb-chat-hub-btn');
    if (menuRef) menuRef.classList.remove('open');
    if (btnRef) btnRef.classList.remove('active');
    hub.style.display = currentRoomId ? 'flex' : 'none';
}



function clearCurrentRoomHistoryForever() {
    chatUser = getActiveChatIdentity();
    if (!currentRoomId || !chatUser) return;
    var label = isCurrentGroup ? ('конференции «' + currentPartner + '»') : ('с бойцом «' + currentPartner + '»');
    if (!confirm('⚠️ Полностью удалить ВСЮ переписку ' + label + ' без возможности восстановления?')) return;

    var roomToClear = String(currentRoomId).trim().toLowerCase();
    try { localStorage.removeItem('msb_cache_room_' + roomToClear); } catch (e) {}
    msbOutboxQueue.forEach(function(item) {
        if (item && String(item.room || '').trim().toLowerCase() === roomToClear) {
            removePendingBackupRecord(item.lid);
            removeOutboxItemFromIDB(item.lid);
        }
    });
    msbOutboxQueue = msbOutboxQueue.filter(function(item) { return !item || item.room !== roomToClear; });
    saveTextOutboxToStorage();
    renderedMsgIds.clear();
    lastMessagesCount = 0;

    var mDiv = getMessagesDiv();
    if (mDiv) {
        mDiv.innerHTML = '<div class="chat-placeholder">Переписка удалена без возможности восстановления.</div>';
    }
    if (window._msbLastMsgMem) delete window._msbLastMsgMem[roomToClear];
    lastFriendsRenderSig = '';
    renderFriends();

    if (typeof ws !== 'undefined' && ws && ws.readyState === WebSocket.OPEN) {
        try {
            ws.send(JSON.stringify({
                type: 'clear_room_history',
                room: roomToClear,
                sender: chatUser
            }));
        } catch (e) {}
    }

    fetch('/api/messages/clear-room', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: roomToClear, sender: chatUser })
    }).then(function() {
        loadFriendsAndRequests(true);
    }).catch(function() {});
}

(function hookRoomClearedWS() {
    var origHandler = window.handleIncomingChatWS;
    window.handleIncomingChatWS = function(packet) {
        if (packet && packet.type === 'chat_room_cleared' && packet.room) {
            var rClean = String(packet.room).trim().toLowerCase();
            try { localStorage.removeItem('msb_cache_room_' + rClean); } catch (e) {}
            if (window._msbLastMsgMem) delete window._msbLastMsgMem[rClean];
            if (currentRoomId && String(currentRoomId).trim().toLowerCase() === rClean) {
                renderedMsgIds.clear();
                lastMessagesCount = 0;
                var mDiv = getMessagesDiv();
                if (mDiv) {
                    mDiv.innerHTML = '<div class="chat-placeholder">Переписка удалена без возможности восстановления.</div>';
                }
            }
            lastFriendsRenderSig = '';
            loadFriendsAndRequests(true);
            return;
        }
        if (typeof origHandler === 'function') origHandler(packet);
    };
})();

window.ensureChatClearTrashBtn = ensureChatClearTrashBtn;
window.clearCurrentRoomHistoryForever = clearCurrentRoomHistoryForever;
/* === ИНТЕГРАЦИЯ ПЛАНЕТЫ «СТРИМ» И WEBRTC ВИДЕОКОНФЕРЕНЦИЙ (v6 WebRTC) === */
var msbStreamHub = {
  rooms: [],
  currentRoom: null,
  localScreenStream: null,
  isBroadcaster: false,
  nativeCaptureActive: false,
  zoomMode: 0,
  peers: {},
  viewerPc: null,
  viewerIceQueue: [],
  broadcasterName: '',
  nativeBridgeCanvas: null,
  nativeBridgeCtx: null,
  localVoiceStream: null,
  voiceMuted: true,
  voicePeers: {}
};

var SROOM_DOT = String.fromCharCode(46);
var SROOM_TURN_IP = ['130', '49', '211', '32'].join(SROOM_DOT);
var SROOM_SELECTEL_ORIGIN = 'https://' + ['130', '49', '211', '32'].join('-') + '.sslip.io';
var MSB_SROOM_RTC_CFG = {
  iceCandidatePoolSize: 4,
  bundlePolicy: 'max-bundle',
  rtcpMuxPolicy: 'require',
  iceTransportPolicy: 'all',
  iceServers: [
    {
      urls: [
        'stun:' + SROOM_TURN_IP + ':3478',
        'turn:' + SROOM_TURN_IP + ':3478?transport=udp',
        'turn:' + SROOM_TURN_IP + ':3478?transport=tcp'
      ],
      username: 'msb55115',
      credential: 'msb_pass_55115'
    },
        {
            urls: 'stun:' + ['stun', 'l', 'google', 'com'].join('.') + ':19302'
        }
  ]
};

function msbEnsureStreamStyles() {
  var old = document.getElementById('msb-sroom-injected-css');
  if (old) old.remove();
  var st = document.createElement('style');
  st.id = 'msb-sroom-injected-css';
  st.textContent = [
    '.planet-stream-msb { top: 44%; right: -6px;',
    '  animation: msbPlanetFloatBob 4s ease-in-out infinite; }',
    '.real-stream-crimson { width: 68px; height: 68px; background: #881337;',
    '  box-shadow: 0 0 24px rgba(244,63,94,0.7),',
    '  inset 0 0 12px rgba(254,205,211,0.8); }',
    '.real-stream-crimson .real-planet-tex { position: absolute; inset: 0;',
    '  width: 200%; animation: msbSurfaceRotate 14s linear infinite;',
    '  background: radial-gradient(circle at 30% 30%,',
    '    #fb7185, #e11d48 55%, #4c0519); }',
    '.msb-stream-planet-label { padding: 3px 10px; border-radius: 999px;',
    '  background: rgba(136,19,55,0.92); border: 1.5px solid #fb7185;',
    '  color: #ffe4e6; font-size: 11px; font-weight: 800; }',
    '#msb-sroom-create-modal, #msb-sroom-planet-modal {',
    '  z-index: 265000 !important; overflow-y: auto !important;',
    '  align-items: flex-start !important; padding: 16px 12px 40px !important; }',
    '#msb-sroom-create-modal .login-box, #msb-sroom-planet-modal .modal-box {',
    '  margin: auto !important; max-height: 88vh !important;',
    '  overflow-y: auto !important; width: 100% !important; }',
    '#msb-sroom-active-modal { position: fixed !important; top: 0 !important;',
    '  left: 0 !important; right: 0 !important; bottom: 0 !important;',
    '  width: 100% !important; height: 100% !important;',
    '  z-index: 295000 !important; padding: 0 !important;',
    '  margin: 0 !important; background: #000 !important; }',
    '.msb-sroom-box { width: 100%; height: 100%; background: #090d16;',
    '  color: #f8fafc; display: flex; flex-direction: column;',
    '  padding: max(6px, env(safe-area-inset-top)) 6px ',
    '           max(8px, env(safe-area-inset-bottom)) 6px;',
    '  gap: 6px; box-sizing: border-box; overflow: hidden; }',
    '.msb-sroom-top-hdr { position: relative; z-index: 1000; pointer-events: auto; }',
    '.msb-sroom-video-wrap { position: relative; flex: 1 1 auto;',
    '  width: 100%; min-height: 180px; background: #000;',
    '  border-radius: 10px; overflow: hidden; }',
    '#msb-sroom-player {',
    '  position: absolute !important; inset: 0 !important;',
    '  width: 100% !important; height: 100% !important;',
    '  max-width: none !important; max-height: none !important;',
    '  margin: 0 !important; object-fit: contain !important;',
    '  background: #000; transform-origin: center center; }',
    '.msb-sroom-video-wrap.zoom-cover #msb-sroom-player {',
    '  object-fit: cover !important; }',
    '.msb-sroom-video-wrap.zoom-apk-land #msb-sroom-player {',
    '  object-fit: contain !important; transform: scale(1.78) !important; }',
    '.msb-sroom-ctrl-overlay { position: absolute; left: 12px; right: 12px;',
    '  bottom: calc(16px + env(safe-area-inset-bottom, 0px));',
    '  z-index: 999; display: flex; flex-wrap: wrap;',
    '  justify-content: space-between; gap: 8px; pointer-events: auto; }',
    '.msb-sroom-ov-btn { pointer-events: auto; width: auto !important;',
    '  padding: 9px 14px !important; border-radius: 10px;',
    '  background: rgba(15,23,42,0.88) !important;',
    '  border: 1.5px solid #38bdf8 !important; color: #fff !important;',
    '  font-size: 13px !important; font-weight: 800; cursor: pointer;',
    '  box-shadow: 0 4px 12px rgba(0,0,0,0.7); }',
    '.msb-sroom-video-wrap.is-full { position: fixed !important;',
    '  top: 0 !important; left: 0 !important; right: 0 !important;',
    '  bottom: 0 !important; width: 100% !important; height: 100% !important;',
    '  z-index: 299999 !important; border-radius: 0 !important; }',
    '.msb-sroom-list-item { display: flex; justify-content: space-between;',
    '  align-items: center; gap: 10px; padding: 12px; border-radius: 12px;',
    '  background: rgba(15,23,42,0.8); border: 1px solid rgba(56,189,248,0.3); }',
    '@media (orientation: landscape) and (max-height: 620px) {',
    '  .msb-sroom-box { padding: 2px 6px !important; gap: 2px !important; }',
    '  #msb-sroom-active-sub, #msb-sroom-status-bar,',
    '  #msb-sroom-viewers-bar { display: none !important; }',
    '  .msb-sroom-top-hdr { padding: 2px 4px !important; }',
    '}',
    '.msb-sroom-side-fab { position: absolute; top: 50%; transform: translateY(-50%);',
    '  z-index: 1020; width: 46px !important; height: 46px !important; min-width: 46px !important;',
    '  border-radius: 50% !important; padding: 0 !important; display: flex;',
    '  align-items: center; justify-content: center; font-size: 20px !important;',
    '  background: rgba(15,23,42,0.88) !important; border: 1.5px solid #38bdf8 !important;',
    '  color: #fff !important; cursor: pointer; box-shadow: 0 4px 16px rgba(0,0,0,0.75); }',
    '.msb-sroom-side-fab.left { left: 10px; }',
    '.msb-sroom-side-fab.right { right: 10px; border-color: #22c55e !important; }',
    '.msb-sroom-fab-badge { position: absolute; top: -4px; right: -4px;',
    '  min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px;',
    '  background: #22c55e; color: #052e16; font-size: 11px; font-weight: 900;',
    '  display: flex; align-items: center; justify-content: center; }',
    '.msb-sroom-drawer { display: none; position: absolute; top: 56px; bottom: 68px;',
    '  width: min(300px, 84vw); z-index: 1050; background: rgba(9,13,22,0.95);',
    '  border: 1.5px solid #38bdf8; border-radius: 16px; padding: 10px;',
    '  flex-direction: column; box-shadow: 0 12px 32px rgba(0,0,0,0.85); }',
    '.msb-sroom-drawer.left { left: 10px; }',
    '.msb-sroom-drawer.right { right: 10px; border-color: #22c55e; }',
    '.msb-sroom-drawer-hdr { display: flex; justify-content: space-between;',
    '  align-items: center; padding-bottom: 8px; margin-bottom: 8px;',
    '  border-bottom: 1px solid rgba(255,255,255,0.12); font-weight: 800; font-size: 14px; }',
    '.msb-sroom-member-row { display: flex; align-items: center; gap: 10px;',
    '  padding: 7px 8px; border-radius: 10px; background: rgba(30,41,59,0.65); }',
    '.msb-sroom-chat-msgs { flex: 1; overflow-y: auto; display: flex;',
    '  flex-direction: column; gap: 6px; padding-right: 2px; margin-bottom: 8px; }',
    '.msb-sroom-chat-msg { background: rgba(30,41,59,0.85); border-radius: 10px;',
    '  padding: 6px 9px; font-size: 13px; line-height: 1.35; word-break: break-word; }',
    '.msb-sroom-toast-box { position: absolute; left: 14px; right: 14px;',
    '  bottom: calc(64px + env(safe-area-inset-bottom, 0px)); z-index: 1040;',
    '  display: flex; flex-direction: column; align-items: center; gap: 6px; pointer-events: none; }',
    '.msb-sroom-toast-msg { max-width: 92%; padding: 8px 14px; border-radius: 14px;',
    '  background: rgba(9,13,22,0.9); border: 1.5px solid #38bdf8; color: #f8fafc;',
    '  font-size: 13.5px; font-weight: 700; box-shadow: 0 6px 20px rgba(0,0,0,0.8);',
    '  animation: alertPopIn 0.22s ease; }',
    '.msb-sroom-rec-pill { position: absolute; top: 10px; left: 50%; transform: translateX(-50%);',
    '  z-index: 1030; display: none; align-items: center; gap: 7px;',
    '  padding: 5px 14px; border-radius: 999px; background: rgba(185,28,28,0.92);',
    '  border: 1.5px solid #fca5a5; color: #fff; font-family: monospace;',
    '  font-size: 13px; font-weight: 900; box-shadow: 0 4px 16px rgba(239,68,68,0.65); }',
    '.msb-sroom-rec-pill.paused { background: rgba(180,83,9,0.92); border-color: #fde047; }',
    '.msb-sroom-rec-dot { width: 9px; height: 9px; border-radius: 50%; background: #fff;',
    '  animation: pulseLive 1s infinite; }',
    '.msb-sroom-rec-pill.paused .msb-sroom-rec-dot { animation: none; background: #fde047; }'
  ].join('\n');
  document.head.appendChild(st);
}
function sendMsbStreamWS(payload) {
  if (typeof ws !== 'undefined' && ws && ws.readyState === WebSocket.OPEN) {
    try { ws.send(JSON.stringify(payload)); } catch (e) {}
  } else if (typeof connectWS === 'function') {
    connectWS(false);
  }
}


function canCurrentUserBroadcastStream() {
  var meLow = String(getActiveChatIdentity() || '').trim().toLowerCase();
  var uStr = (typeof currentUser !== 'undefined' && currentUser)
    ? String(currentUser).trim().toUpperCase()
    : String(localStorage.getItem('journal_user') || '').trim().toUpperCase();
  return (meLow === 'муравей' || uStr === 'АДМИНИСТРАТИРОВАНИЕ' || uStr === 'БПЛА');
}

function isCurrentUserBplaOnly() {
  var meLow = String(getActiveChatIdentity() || '').trim().toLowerCase();
  var uStr = (typeof currentUser !== 'undefined' && currentUser)
    ? String(currentUser).trim().toUpperCase()
    : String(localStorage.getItem('journal_user') || '').trim().toUpperCase();
  return (meLow !== 'муравей' && uStr === 'БПЛА');
}

window.toggleAllStreamNotifyFriends = function (selectAll) {
  var box = document.getElementById('msb-sroom-notify-friends-list');
  if (!box) return;
  box.querySelectorAll('input.msb-sroom-friend-chk').forEach(function (chk) {
    chk.checked = Boolean(selectAll);
  });
};

function renderStreamNotifyFriendsCheckboxes() {
  var listBox = document.getElementById('msb-sroom-notify-friends-list');
  if (!listBox) return;
  var meLow = String(getActiveChatIdentity() || '').trim().toLowerCase();
  var onlyFriends = (Array.isArray(friendsList) ? friendsList : []).filter(function (f) {
    return f && !f.isGroup && f.name && String(f.name).trim().toLowerCase() !== meLow;
  });

  if (onlyFriends.length === 0) {
    listBox.innerHTML = '<div style="color:#94a3b8; font-size:12.5px; padding:8px; text-align:center;">В вашем списке друзей пока никого нет</div>';
    return;
  }

  listBox.innerHTML = onlyFriends.map(function (f) {
    var safeName = escapeEdgeHtml(f.name);
    var unitBadge = f.unit ? (' <span style="color:#38bdf8; font-size:11px;">(' + escapeEdgeHtml(f.unit) + ')</span>') : '';
    var dot = f.online ? '🟢' : '⚫';
    return [
      '<label style="display:flex; align-items:center; gap:9px; padding:7px 10px; border-radius:9px; background:rgba(15,23,42,0.85); border:1px solid rgba(56,189,248,0.22); cursor:pointer; font-size:13.5px; margin-bottom:5px;">',
      '  <input type="checkbox" class="msb-sroom-friend-chk" value="' + safeName + '" checked style="width:17px; height:17px; margin:0; accent-color:#22c55e; flex-shrink:0;">',
      '  <span style="flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:#f8fafc; font-weight:700;">' + dot + ' ' + safeName + unitBadge + '</span>',
      '</label>'
    ].join('');
  }).join('');
}

window.openCreateStreamRoomModal = function () {
  if (!canCurrentUserBroadcastStream()) {
    alert('🔒 Создавать трансляцию может только подразделение БПЛА или АДМИН. Вы можете зайти через планету «Стрим» для просмотра!');
    return;
  }
  msbEnsureStreamStyles();
  var drop = document.getElementById('msb-plus-dropdown');
  if (drop) drop.classList.remove('open');
  if (typeof toggleMsbRadialToolbar === 'function') toggleMsbRadialToolbar(false);

  var m = document.getElementById('msb-sroom-create-modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'msb-sroom-create-modal';
    m.className = 'custom-modal-overlay';
    m.style.zIndex = '238000';
    m.innerHTML = [
      '<div class="login-box msb-themed-card" style="max-width:420px; text-align:left;">',
      '  <h3 class="msb-themed-title" style="text-align:center;">🎥 Создать видеоконференцию</h3>',
      '  <label style="font-size:12px; color:#94a3b8;">Название комнаты:</label>',
      '  <input type="text" id="msb-sroom-name-inp" placeholder="Например: Оперативный стрим">',
      '  <div id="msb-sroom-bpla-pin-box" style="display:none; margin-top:6px;">',
      '    <label style="font-size:12px; color:#facc15; font-weight:bold;">🔐 Подтвердите 4-значный ПИН БПЛА:</label>',
      '    <input type="password" id="msb-sroom-bpla-pin-inp" inputmode="numeric" maxlength="4" placeholder="Введите 4 цифры ПИН..." oninput="this.value=this.value.replace(/\\D/g,\'\').slice(0,4)">',
      '  </div>',
      '  <div style="margin: 10px 0;">',
      '    <div style="font-size:12px; color:#94a3b8; margin-bottom:6px;">Доступ к комнате:</div>',
      '    <label style="display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:pointer; font-size:14px;">',
      '      <input type="radio" name="msbSroomVis" value="all" checked style="width:auto; margin:0;">',
      '      <span>🌍 Видно всем</span>',
      '    </label>',
      '    <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:14px;">',
      '      <input type="radio" name="msbSroomVis" value="private" style="width:auto; margin:0;">',
      '      <span>🔒 Только выбранным и указанным участникам</span>',
      '    </label>',
      '  </div>',
      '  <div id="msb-sroom-members-box" style="display:none; margin-bottom:8px;">',
      '    <label style="font-size:12px; color:#94a3b8;">Доп. позывные через запятую (необязательно):</label>',
      '    <input type="text" id="msb-sroom-members-inp" placeholder="Позывной1, Позывной2">',
      '  </div>',
      '  <div style="margin: 10px 0 12px 0; padding: 10px; border-radius: 12px; background: rgba(9,13,22,0.6); border: 1px solid rgba(74,222,128,0.35);">',
      '    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px; flex-wrap:wrap;">',
      '      <span style="font-size:12.5px; font-weight:800; color:#4ade80;">🔔 Кому отправить уведомление о стриме:</span>',
      '      <div style="display:flex; gap:5px;">',
      '        <button type="button" onclick="toggleAllStreamNotifyFriends(true)" style="width:auto!important; padding:3px 8px!important; font-size:11px!important; border-radius:6px;">Все</button>',
      '        <button type="button" class="viewer-btn" onclick="toggleAllStreamNotifyFriends(false)" style="width:auto!important; padding:3px 8px!important; margin:0!important; font-size:11px!important; border-radius:6px;">Снять</button>',
      '      </div>',
      '    </div>',
      '    <div id="msb-sroom-notify-friends-list" style="max-height: 165px; overflow-y: auto; padding-right: 2px;"></div>',
      '  </div>',
      '  <button type="button" class="msb-themed-btn" onclick="submitCreateStreamRoom()">🚀 Создать и войти</button>',
      '  <button type="button" class="viewer-btn" onclick="document.getElementById(\'msb-sroom-create-modal\').style.display=\'none\'">Отмена</button>',
      '</div>'
    ].join('');
    document.body.appendChild(m);
    m.querySelectorAll('input[name="msbSroomVis"]').forEach(function (r) {
      r.addEventListener('change', function (e) {
        document.getElementById('msb-sroom-members-box').style.display = e.target.value === 'private' ? 'block' : 'none';
      });
    });
  }
  var pinBox = document.getElementById('msb-sroom-bpla-pin-box');
  var pinInp = document.getElementById('msb-sroom-bpla-pin-inp');
  if (pinBox) pinBox.style.display = isCurrentUserBplaOnly() ? 'block' : 'none';
  if (pinInp) pinInp.value = '';
  msbCreatingStreamLock = false;
  var subBtnReset = m.querySelector('.msb-themed-btn');
  if (subBtnReset) {
    subBtnReset.disabled = false;
    subBtnReset.textContent = '🚀 Создать и войти';
  }
  document.getElementById('msb-sroom-name-inp').value = '';
  document.getElementById('msb-sroom-members-inp').value = '';
  renderStreamNotifyFriendsCheckboxes();
  m.style.display = 'flex';
};

var msbCreatingStreamLock = false;

window.submitCreateStreamRoom = function () {
  if (msbCreatingStreamLock) return;
  var me = getActiveChatIdentity();
  if (!me) return alert('Сначала войдите под своим позывным!');
  if (!canCurrentUserBroadcastStream()) return alert('Создавать трансляцию может только БПЛА или АДМИН!');

  var streamPin = '';
  if (isCurrentUserBplaOnly()) {
    streamPin = String((document.getElementById('msb-sroom-bpla-pin-inp') || {}).value || '').trim();
    if (!/^\d{4}$/.test(streamPin)) {
      return alert('❌ Введите 4-значный ПИН-код подразделения БПЛА для подтверждения!');
    }
  }
  var name = (document.getElementById('msb-sroom-name-inp').value || '').trim() || ('Стрим ' + me);
  var visEl = document.querySelector('input[name="msbSroomVis"]:checked');
  var visibility = visEl ? visEl.value : 'all';

  var checkedFriends = [];
  var chkNodes = document.querySelectorAll('#msb-sroom-notify-friends-list input.msb-sroom-friend-chk:checked');
  chkNodes.forEach(function (c) {
    var val = String(c.value || '').trim();
    if (val) checkedFriends.push(val);
  });

  var membersRaw = document.getElementById('msb-sroom-members-inp').value || '';
  var extraMembers = membersRaw.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  var members = visibility === 'private'
    ? Array.from(new Set(checkedFriends.concat(extraMembers)))
    : [];

  if (visibility === 'private' && members.length === 0) {
    return alert('Отметьте галочками друзей или укажите хотя бы одного участника для закрытой комнаты!');
  }

  msbCreatingStreamLock = true;
  var submitBtn = document.querySelector('#msb-sroom-create-modal .msb-themed-btn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ Создание комнаты...';
  }

  var unlockCreateBtn = function () {
    msbCreatingStreamLock = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = '🚀 Создать и войти';
    }
  };

  fetch('/api/stream-rooms/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      creator: me,
      name: name,
      visibility: visibility,
      members: members,
      notifyTargets: checkedFriends,
      streamPin: streamPin
    })
  })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      unlockCreateBtn();
      if (d && d.ok && d.room) {
        document.getElementById('msb-sroom-create-modal').style.display = 'none';
        joinMsbStreamRoom(d.room.id);
      } else {
        alert('❌ ' + ((d && d.message) || 'Ошибка'));
      }
    })
    .catch(function () {
      unlockCreateBtn();
      alert('❌ Ошибка связи с сервером');
    });
};

window.landOnStreamPlanet = function () {
  msbEnsureStreamStyles();
  var me = getActiveChatIdentity();
  if (!me) return;
  var m = document.getElementById('msb-sroom-planet-modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'msb-sroom-planet-modal';
    m.className = 'custom-modal-overlay';
    m.style.zIndex = '237500';
    m.innerHTML = [
      '<div class="modal-box msb-themed-card" style="max-width:440px;">',
      '  <h3 class="msb-themed-title"><span>🎥 Планета «Стрим»</span>',
      '  <button type="button" class="modal-close" onclick="document.getElementById(\'msb-sroom-planet-modal\').style.display=\'none\'">&times;</button></h3>',
      '  <div id="msb-sroom-planet-list" class="modal-list" style="max-height:55vh;"></div>',
      '  <button type="button" id="msb-sroom-planet-create-btn" class="msb-themed-btn" style="margin-top:12px;" onclick="document.getElementById(\'msb-sroom-planet-modal\').style.display=\'none\'; openCreateStreamRoomModal();">➕ Создать свой стрим</button>',
      '</div>'
    ].join('');
    document.body.appendChild(m);
  }
  var createBtnInPlanet = document.getElementById('msb-sroom-planet-create-btn');
  if (createBtnInPlanet) {
    createBtnInPlanet.style.display = canCurrentUserBroadcastStream() ? 'block' : 'none';
  }
  m.style.display = 'flex';
  refreshStreamPlanetRoomsList();
};

function refreshStreamPlanetRoomsList() {
  var listEl = document.getElementById('msb-sroom-planet-list');
  var me = getActiveChatIdentity();
  if (!listEl || !me) return;
  listEl.innerHTML = '<div style="text-align:center; color:#94a3b8; padding:14px;">Сканирование эфира...</div>';
  fetch('/api/stream-rooms/list?user=' + encodeURIComponent(me) + '&t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      var rooms = (d && Array.isArray(d.rooms)) ? d.rooms : [];
      listEl.innerHTML = '';
      if (!rooms.length) {
        listEl.innerHTML = '<div style="text-align:center; color:#94a3b8; padding:18px;">Нет активных стримов</div>';
        return;
      }
      rooms.forEach(function (rm) {
        var row = document.createElement('div');
        row.className = 'msb-sroom-list-item';
        row.setAttribute('data-sroom-id', rm.id);
        var visLabel = rm.visibility === 'all' ? '🌍 Всем' : '🔒 Закрытая';
        var liveDot = rm.broadcaster ? '<span class="msb-stream-live-dot" title="Идёт прямой эфир"></span>' : '';
        var liveTag = rm.broadcaster ? (' • 🔴 ' + escapeEdgeHtml(rm.broadcaster)) : '';
        row.innerHTML = [
          '<div style="min-width:0; flex:1;">',
          '  <div style="font-weight:800; font-size:15px;">' + liveDot + escapeEdgeHtml(rm.name) + '</div>',
          '  <div style="font-size:12px; color:#94a3b8;">' + escapeEdgeHtml(rm.creator) + ' • ' + visLabel + liveTag + '</div>',
          '</div>',
          '<button type="button" class="msb-dir-act-btn chat" onclick="document.getElementById(\'msb-sroom-planet-modal\').style.display=\'none\'; joinMsbStreamRoom(\'' + rm.id + '\')">Войти</button>'
        ].join('');
        listEl.appendChild(row);
      });
    });
}

function ensureMsbStreamRoomModal() {
  var m = document.getElementById('msb-sroom-active-modal');
  if (m) return m;
  m = document.createElement('div');
  m.id = 'msb-sroom-active-modal';
  m.className = 'custom-modal-overlay';
  m.style.zIndex = '295000';
  m.innerHTML = [
    '<div class="msb-sroom-box">',
    '  <div class="msb-sroom-top-hdr" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; flex-shrink:0;">',
    '    <div style="min-width:0; flex:1;">',
    '      <h3 id="msb-sroom-active-title" style="margin:0; color:#38bdf8; font-size:16px;">🎥 Стрим</h3>',
    '      <div id="msb-sroom-active-sub" style="font-size:11px; color:#94a3b8;"></div>',
    '    </div>',
    '    <div style="display:flex; gap:6px; flex-wrap:wrap;">',
    '      <button type="button" id="msb-sroom-share-btn" class="msb-dir-act-btn add" onclick="toggleStreamRoomScreenShare()">🖥 Экран</button>',
    '      <button type="button" id="msb-sroom-close-all-btn" class="msb-work-close-btn" style="display:none; background:#b91c1c;" onclick="deleteMsbStreamRoom()">🗑 Закрыть</button>',
    '      <button type="button" class="msb-work-close-btn" onclick="leaveMsbStreamRoom()">Выйти</button>',
    '    </div>',
    '  </div>',
    '  <div id="msb-sroom-video-wrap" class="msb-sroom-video-wrap">',
    '    <video id="msb-sroom-player" autoplay playsinline></video>',
    '    <button type="button" class="msb-sroom-side-fab left" onclick="toggleSroomSideDrawer(\'chat\')" title="Общий чат комнаты">💬</button>',
    '    <button type="button" class="msb-sroom-side-fab right" onclick="toggleSroomSideDrawer(\'users\')" title="Участники в комнате">👥<span id="msb-sroom-fab-count" class="msb-sroom-fab-badge">1</span></button>',
    '    <div id="msb-sroom-chat-drawer" class="msb-sroom-drawer left">',
    '      <div class="msb-sroom-drawer-hdr"><span style="color:#38bdf8;">💬 Чат эфира</span><button type="button" class="modal-close" onclick="toggleSroomSideDrawer(\'chat\', false)">&times;</button></div>',
    '      <div id="msb-sroom-chat-msgs" class="msb-sroom-chat-msgs"></div>',
    '      <div style="display:flex; gap:6px;">',
    '        <input type="text" id="msb-sroom-chat-inp" class="search-input" style="height:38px; font-size:14px;" placeholder="Сообщение в эфир..." onkeydown="if(event.key===\'Enter\') sendSroomRoomChatMsg()">',
    '        <button type="button" class="msb-dir-act-btn chat" style="padding:0 12px;" onclick="sendSroomRoomChatMsg()">➤</button>',
    '      </div>',
    '    </div>',
    '    <div id="msb-sroom-users-drawer" class="msb-sroom-drawer right">',
    '      <div class="msb-sroom-drawer-hdr"><span style="color:#4ade80;">👥 В комнате сейчас</span><button type="button" class="modal-close" onclick="toggleSroomSideDrawer(\'users\', false)">&times;</button></div>',
    '      <div id="msb-sroom-users-list" style="flex:1; overflow-y:auto; display:flex; flex-direction:column; gap:6px;"></div>',
    '    </div>',
    '    <div id="msb-sroom-rec-pill" class="msb-sroom-rec-pill">',
    '      <span class="msb-sroom-rec-dot"></span>',
    '      <span id="msb-sroom-rec-timer">REC 00:00</span>',
    '    </div>',
    '    <div id="msb-sroom-toast-box" class="msb-sroom-toast-box"></div>',
    '    <div class="msb-sroom-ctrl-overlay">',
    '      <button type="button" id="msb-sroom-mic-btn" class="msb-sroom-ov-btn" style="border-color:#94a3b8;" onclick="toggleSroomVoiceMic()">🔇 Микрофон</button>',
    '      <button type="button" id="msb-sroom-rec-start-btn" class="msb-sroom-ov-btn" style="border-color:#ef4444; background:rgba(153,27,27,0.9)!important;" onclick="toggleSroomScreenRecording()">⏺ Запись</button>',
    '      <button type="button" id="msb-sroom-rec-pause-btn" class="msb-sroom-ov-btn" style="display:none; border-color:#f59e0b; background:rgba(146,64,14,0.92)!important;" onclick="toggleSroomScreenRecPause()">⏸ Пауза</button>',
    '      <button type="button" id="msb-sroom-zoom-btn" class="msb-sroom-ov-btn" style="border-color:#22c55e;" onclick="cycleMsbStreamZoom()">🔍 Масштаб: Авто</button>',
    '      <button type="button" id="msb-sroom-fs-btn" class="msb-sroom-ov-btn" onclick="toggleMsbStreamFullscreen()">⛶ На весь экран</button>',
    '    </div>',
    '  </div>',
    '  <div id="msb-sroom-status-bar" style="font-size:12px; color:#facc15; font-weight:700; flex-shrink:0;">Ожидание WebRTC-трансляции...</div>',
    '  <div id="msb-sroom-viewers-bar" style="font-size:11px; color:#cbd5e1; flex-shrink:0;"></div>',
    '</div>'
  ].join('');
  document.body.appendChild(m);
  return m;
}

window.toggleSroomSideDrawer = function (which, forceState) {
  var chatDr = document.getElementById('msb-sroom-chat-drawer');
  var usersDr = document.getElementById('msb-sroom-users-drawer');
  var target = (which === 'chat') ? chatDr : usersDr;
  var other = (which === 'chat') ? usersDr : chatDr;
  if (!target) return;
  var show = (typeof forceState === 'boolean') ? forceState : (target.style.display !== 'flex');
  if (other) other.style.display = 'none';
  target.style.display = show ? 'flex' : 'none';
  if (show && which === 'chat') {
    var box = document.getElementById('msb-sroom-chat-msgs');
    if (box) box.scrollTop = box.scrollHeight;
  }
};

window.sendSroomRoomChatMsg = function () {
  var inp = document.getElementById('msb-sroom-chat-inp');
  var me = getActiveChatIdentity();
  if (!inp || !me || !msbStreamHub.currentRoom) return;
  var txt = inp.value.trim();
  if (!txt) return;
  inp.value = '';
  sendMsbStreamWS({
    type: 'sroom_chat_send',
    roomId: msbStreamHub.currentRoom.id,
    user: me,
    text: txt
  });
};

function appendSroomChatMessage(msgObj, showBottomToast) {
  var box = document.getElementById('msb-sroom-chat-msgs');
  if (box && msgObj) {
    var row = document.createElement('div');
    row.className = 'msb-sroom-chat-msg';
    row.innerHTML =
      '<div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:2px;">' +
        '<b style="color:#38bdf8;">' + escapeEdgeHtml(msgObj.sender || 'Боец') + '</b>' +
        '<span style="color:#94a3b8;">' + escapeEdgeHtml(msgObj.time || '') + '</span>' +
      '</div>' +
      '<div style="color:#f8fafc;">' + escapeEdgeHtml(msgObj.text || '') + '</div>';
    box.appendChild(row);
    box.scrollTop = box.scrollHeight;
  }
  if (showBottomToast && msgObj) {
    var toastBox = document.getElementById('msb-sroom-toast-box');
    if (!toastBox) return;
    var toast = document.createElement('div');
    toast.className = 'msb-sroom-toast-msg';
    toast.innerHTML = '<span style="color:#38bdf8;">' + escapeEdgeHtml(msgObj.sender || 'Боец') + ':</span> ' + escapeEdgeHtml(msgObj.text || '');
    toastBox.appendChild(toast);
    setTimeout(function () {
      if (toast && toast.parentNode) toast.remove();
    }, 5000);
  }
}

var sroomRecState = {
  recorder: null,
  timer: null,
  accMs: 0,
  segStartTs: 0,
  paused: false,
  ownCaptureStream: null,
  recId: '',
  ext: 'webm',
  chunkSeq: 0,
  uploadChain: Promise.resolve(),
  uploadedBytes: 0,
  lastServerUrl: ''
};

function formatSroomRecTime(ms) {
  var totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
  var hh = Math.floor(totalSec / 3600);
  var mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  var ss = String(totalSec % 60).padStart(2, '0');
  return hh > 0 ? (hh + ':' + mm + ':' + ss) : (mm + ':' + ss);
}

function resetSroomRecordingUI() {
  if (sroomRecState.timer) {
    clearInterval(sroomRecState.timer);
    sroomRecState.timer = null;
  }
  if (sroomRecState.ownCaptureStream) {
    sroomRecState.ownCaptureStream.getTracks().forEach(function (t) {
      try { t.stop(); } catch (e) {}
    });
    sroomRecState.ownCaptureStream = null;
  }
  sroomRecState.recorder = null;
  sroomRecState.paused = false;
  sroomRecState.accMs = 0;

  var pill = document.getElementById('msb-sroom-rec-pill');
  var startBtn = document.getElementById('msb-sroom-rec-start-btn');
  var pauseBtn = document.getElementById('msb-sroom-rec-pause-btn');
  if (pill) {
    pill.style.display = 'none';
    pill.classList.remove('paused');
  }
  if (startBtn) {
    startBtn.textContent = '⏺ Запись';
    startBtn.style.borderColor = '#ef4444';
  }
  if (pauseBtn) {
    pauseBtn.style.display = 'none';
    pauseBtn.textContent = '⏸ Пауза';
  }
}

function enqueueRecChunkToServer(blobPart) {
  if (!blobPart || blobPart.size === 0) return;
  var baseOrig = window.API_ORIGIN || location.origin;
  var isFirst = (sroomRecState.chunkSeq === 0) ? '1' : '0';
  sroomRecState.chunkSeq++;
  var rId = sroomRecState.recId;
  var ext = sroomRecState.ext;

  sroomRecState.uploadChain = sroomRecState.uploadChain.then(async function () {
    for (var attempt = 1; attempt <= 4; attempt++) {
      try {
        var url = baseOrig + '/api/stream-rooms/save-rec-chunk?recId=' +
          encodeURIComponent(rId) + '&ext=' + encodeURIComponent(ext) + '&first=' + isFirst;
        var res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: blobPart
        });
        var data = await res.json();
        if (data && data.ok) {
          sroomRecState.uploadedBytes = data.totalBytes || (sroomRecState.uploadedBytes + blobPart.size);
          sroomRecState.lastServerUrl = data.url || '';
          return;
        }
      } catch (e) {}
      await new Promise(function (r) { setTimeout(r, 1500); });
    }
  });
}

window.toggleSroomScreenRecording = async function () {
  // Прямая запись 2+ часов сразу в память телефона (Download/*.mp4) в Android APK
  if (window.MsbNative && typeof window.MsbNative.startNativeStreamRecord === 'function') {
    var stBar = document.getElementById('msb-sroom-status-bar');
    var startBtn = document.getElementById('msb-sroom-rec-start-btn');
    var pill = document.getElementById('msb-sroom-rec-pill');

    if (sroomRecState.nativePhoneRecActive) {
      var savedPath = window.MsbNative.stopNativeStreamRecord();
      sroomRecState.nativePhoneRecActive = false;
      resetSroomRecordingUI();
      if (stBar) stBar.textContent = '✅ Видео сохранено в память телефона: ' + (savedPath || 'Download');
      alert('✅ Видеозапись сохранена в память телефона (папка Загрузки / Download):\n' + savedPath);
      return;
    }

    window.onNativeStreamRecordStarted = function (savedPath) {
      if (!savedPath) {
        sroomRecState.nativePhoneRecActive = false;
        resetSroomRecordingUI();
        if (stBar) stBar.textContent = '❌ Запись экрана отменена.';
        return;
      }
      sroomRecState.nativePhoneRecActive = true;
      sroomRecState.accMs = 0;
      sroomRecState.segStartTs = Date.now();
      if (pill) { pill.style.display = 'inline-flex'; pill.classList.remove('paused'); }
      if (startBtn) { startBtn.textContent = '⏹ Сохранить'; startBtn.style.borderColor = '#4ade80'; }
      if (sroomRecState.timer) clearInterval(sroomRecState.timer);
      sroomRecState.timer = setInterval(function () {
        var elapsed = Date.now() - sroomRecState.segStartTs;
        var tEl = document.getElementById('msb-sroom-rec-timer');
        if (tEl) tEl.textContent = 'REC В ПАМЯТЬ ' + formatSroomRecTime(elapsed);
      }, 500);
      if (stBar) stBar.textContent = '🔴 Идёт запись в папку Download (' + savedPath + ')...';
    };

    var recPath = window.MsbNative.startNativeStreamRecord();
    if (recPath === 'NEED_STREAM') {
      alert('⚠️ Сначала нажмите «🖥 Экран» для запуска трансляции, затем нажмите «⏺ Запись»!');
      return;
    }
    if (recPath === 'PENDING') {
      if (stBar) stBar.textContent = '⏳ Подтвердите запись экрана в системном окне Android...';
      return;
    }
    if (recPath) {
      window.onNativeStreamRecordStarted(recPath);
      return;
    }
  }

  if (sroomRecState.recorder && sroomRecState.recorder.state !== 'inactive') {
    var stBar = document.getElementById('msb-sroom-status-bar');
    if (stBar) stBar.textContent = '💾 Завершение 2-часовой записи, докачка последнего фрагмента...';
    try { sroomRecState.recorder.stop(); } catch (e) { resetSroomRecordingUI(); }
    return;
  }

  var player = document.getElementById('msb-sroom-player');
  var recordStream = null;

  if (msbStreamHub.localScreenStream && msbStreamHub.localScreenStream.getVideoTracks().length > 0) {
    recordStream = msbStreamHub.localScreenStream;
  } else if (msbLiveKitRoom && msbLiveKitRoom.localParticipant) {
    var lkTracks = [];
    msbLiveKitRoom.localParticipant.trackPublications.forEach(function (pub) {
      if (pub && pub.track && pub.track.mediaStreamTrack) {
        lkTracks.push(pub.track.mediaStreamTrack);
      }
    });
    if (lkTracks.length > 0) recordStream = new MediaStream(lkTracks);
  }

  if (!recordStream && player && player.srcObject && player.srcObject.getVideoTracks().length > 0) {
    recordStream = player.srcObject;
  } else if (!recordStream && player && typeof player.captureStream === 'function' && player.readyState >= 2) {
    try { recordStream = player.captureStream(); } catch (e) {}
  }

  // Если ведущий нажал «⏺ Запись» до запуска «🖥 Экран» или в APK — запрашиваем захват экрана и автоматически запускаем трансляцию!
  if (!recordStream && navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function') {
    try {
      recordStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always', width: { ideal: 1920, max: 1920 }, height: { ideal: 1080, max: 1080 }, frameRate: { ideal: 24, max: 30 } },
        audio: true
      });
      sroomRecState.ownCaptureStream = recordStream;
      if (msbStreamHub.currentRoom && !msbStreamHub.isBroadcaster) {
        var meHost = getActiveChatIdentity();
        if (meHost) activateLocalBroadcastStream(recordStream, meHost);
      }
    } catch (e) {
      return;
    }
  }

  if (!recordStream) {
    alert(msbStreamHub.isBroadcaster
      ? '⚠️ На этом устройстве запись экрана доступна через системный захват Android (проверьте обновление APK).'
      : '⚠️ Дождитесь появления картинки трансляции на экране, затем нажмите «⏺ Запись».');
    return;
  }

  var mime = '';
  if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) mime = 'video/webm;codecs=vp8,opus';
  else if (MediaRecorder.isTypeSupported('video/webm')) mime = 'video/webm';
  else if (MediaRecorder.isTypeSupported('video/mp4')) mime = 'video/mp4';

  var ext = mime.indexOf('mp4') !== -1 ? 'mp4' : 'webm';
  var opts = { videoBitsPerSecond: 900000, audioBitsPerSecond: 48000 };
  if (mime) opts.mimeType = mime;

  try {
    sroomRecState.recId = Date.now() + '_' + Math.random().toString(36).substring(2, 8);
    sroomRecState.ext = ext;
    sroomRecState.chunkSeq = 0;
    sroomRecState.uploadedBytes = 0;
    sroomRecState.lastServerUrl = '';
    sroomRecState.uploadChain = Promise.resolve();
    sroomRecState.accMs = 0;
    sroomRecState.segStartTs = Date.now();
    sroomRecState.paused = false;

    var rec = new MediaRecorder(recordStream, opts);
    sroomRecState.recorder = rec;

    // Каждые 10 секунд сливаем кусок на сервер и очищаем его из оперативной памяти телефона
    rec.ondataavailable = function (ev) {
      if (ev.data && ev.data.size > 0) {
        enqueueRecChunkToServer(ev.data);
      }
    };

    rec.onstop = async function () {
      var savedExt = sroomRecState.ext;
      resetSroomRecordingUI();

      var stBar = document.getElementById('msb-sroom-status-bar');
      if (stBar) stBar.textContent = '⏳ Финализация видеофайла на сервере...';

      await sroomRecState.uploadChain;

      if (!sroomRecState.lastServerUrl || sroomRecState.uploadedBytes < 1024) {
        if (stBar) stBar.textContent = '⚠️ Не удалось записать видео (0 КБ).';
        return;
      }

      var sizeMb = (sroomRecState.uploadedBytes / (1024 * 1024)).toFixed(1);
      var now = new Date();
      var stamp = now.getFullYear() + '-' +
        String(now.getMonth() + 1).padStart(2, '0') + '-' +
        String(now.getDate()).padStart(2, '0') + '_' +
        String(now.getHours()).padStart(2, '0') + '-' +
        String(now.getMinutes()).padStart(2, '0');
      var fileName = 'MSB55115_stream_' + stamp + '.' + savedExt;
      var baseOrig = window.API_ORIGIN || location.origin;
      var dlUrl = baseOrig + sroomRecState.lastServerUrl + '?dl=1&name=' + encodeURIComponent(fileName);

      if (window.MsbNative && typeof window.MsbNative.downloadFile === 'function') {
        window.MsbNative.downloadFile(dlUrl, fileName);
      } else {
        var a = document.createElement('a');
        a.href = dlUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }

      if (stBar) {
        stBar.innerHTML = '✅ Запись готова (' + sizeMb + ' МБ)! ' +
          '<a href="' + dlUrl + '" download="' + fileName + '" ' +
          'onclick="if(window.MsbNative&&window.MsbNative.downloadFile){event.preventDefault();window.MsbNative.downloadFile(\'' + dlUrl + '\',\'' + fileName + '\');}" ' +
          'style="color:#4ade80;text-decoration:underline;font-weight:900;">📥 Скачать в Загрузки</a>';
      }
      alert('✅ Видеозапись (' + sizeMb + ' МБ) сохранена в папку «Загрузки» (Download):\n' + fileName);
    };

    // Интервал 10000 мс (10 секунд) — память телефона остаётся свободной даже через 2-3 часа!
    rec.start(10000);

    var pill = document.getElementById('msb-sroom-rec-pill');
    var timerEl = document.getElementById('msb-sroom-rec-timer');
    var startBtn = document.getElementById('msb-sroom-rec-start-btn');
    var pauseBtn = document.getElementById('msb-sroom-rec-pause-btn');

    if (pill) {
      pill.style.display = 'inline-flex';
      pill.classList.remove('paused');
    }
    if (timerEl) timerEl.textContent = 'REC 00:00';
    if (startBtn) {
      startBtn.textContent = '⏹ Сохранить';
      startBtn.style.borderColor = '#4ade80';
    }
    if (pauseBtn) {
      pauseBtn.style.display = 'inline-block';
      pauseBtn.textContent = '⏸ Пауза';
    }

    if (sroomRecState.timer) clearInterval(sroomRecState.timer);
    sroomRecState.timer = setInterval(function () {
      if (sroomRecState.paused) return;
      var elapsed = sroomRecState.accMs + (Date.now() - sroomRecState.segStartTs);
      var mbNow = (sroomRecState.uploadedBytes / (1024 * 1024)).toFixed(1);
      var tEl = document.getElementById('msb-sroom-rec-timer');
      if (tEl) tEl.textContent = 'REC ' + formatSroomRecTime(elapsed) + ' (' + mbNow + ' МБ)';
    }, 500);
  } catch (e) {
    resetSroomRecordingUI();
    alert('❌ Не удалось запустить запись.');
  }
};

window.toggleSroomScreenRecPause = function () {
  var rec = sroomRecState.recorder;
  if (!rec || rec.state === 'inactive') return;

  var pill = document.getElementById('msb-sroom-rec-pill');
  var timerEl = document.getElementById('msb-sroom-rec-timer');
  var pauseBtn = document.getElementById('msb-sroom-rec-pause-btn');

  if (rec.state === 'recording') {
    try { rec.pause(); } catch (e) { return; }
    sroomRecState.accMs += (Date.now() - sroomRecState.segStartTs);
    sroomRecState.paused = true;
    if (pill) pill.classList.add('paused');
    if (timerEl) timerEl.textContent = 'ПАУЗА ' + formatSroomRecTime(sroomRecState.accMs);
    if (pauseBtn) pauseBtn.textContent = '▶️ Продолжить';
  } else if (rec.state === 'paused') {
    try { rec.resume(); } catch (e) { return; }
    sroomRecState.segStartTs = Date.now();
    sroomRecState.paused = false;
    if (pill) pill.classList.remove('paused');
    if (pauseBtn) pauseBtn.textContent = '⏸ Пауза';
  }
};

window.cycleMsbStreamZoom = function () {
  var wrap = document.getElementById('msb-sroom-video-wrap');
  var btn = document.getElementById('msb-sroom-zoom-btn');
  if (!wrap) return;
  msbStreamHub.zoomMode = (msbStreamHub.zoomMode + 1) % 3;
  wrap.classList.remove('zoom-cover', 'zoom-apk-land');
  if (msbStreamHub.zoomMode === 1) {
    wrap.classList.add('zoom-cover');
    if (btn) btn.textContent = '🔍 Масштаб: Заполнить';
  } else if (msbStreamHub.zoomMode === 2) {
    wrap.classList.add('zoom-apk-land');
    if (btn) btn.textContent = '🔍 Масштаб: Крупно (APK)';
  } else {
    if (btn) btn.textContent = '🔍 Масштаб: Авто';
  }
};

window.toggleMsbStreamFullscreen = function () {
  var wrap = document.getElementById('msb-sroom-video-wrap');
  var btn = document.getElementById('msb-sroom-fs-btn');
  if (!wrap) return;
  var goFull = !wrap.classList.contains('is-full');
  wrap.classList.toggle('is-full', goFull);
  if (btn) btn.textContent = goFull ? '✖ Выйти' : '⛶ На весь экран';
  try {
    if (goFull && wrap.requestFullscreen) wrap.requestFullscreen().catch(function () {});
    else if (!goFull && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
  } catch (e) {}
};

var STREAM_TIERS = [
  { maxBitrate: 1850000, minBitrate: 650000, scaleDown: 1.0,  maxFps: 24, deg: 'maintain-framerate', label: 'HD Плавный 24fps' },
  { maxBitrate: 1150000, minBitrate: 420000, scaleDown: 1.0,  maxFps: 22, deg: 'maintain-framerate', label: 'HD Стандарт 22fps' },
  { maxBitrate: 680000,  minBitrate: 260000, scaleDown: 1.25, maxFps: 18, deg: 'maintain-framerate', label: 'Оптимум 18fps' },
  { maxBitrate: 360000,  minBitrate: 140000, scaleDown: 1.6,  maxFps: 15, deg: 'maintain-framerate', label: 'Эконом 15fps' },
  { maxBitrate: 150000,  minBitrate: 65000,  scaleDown: 2.2,  maxFps: 10, deg: 'balanced',           label: 'Слабая сеть 10fps' }
];

function getInitialStreamTierIndex() {
  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return 1;
  var eff = String(conn.effectiveType || '').toLowerCase();
  var dl = Number(conn.downlink || 10);
  if (eff === 'slow-2g' || eff === '2g' || (dl > 0 && dl <= 0.35)) return 4;
  if (eff === '3g' || (dl > 0 && dl <= 1.5)) return 3;
  return 1;
}


function applyAdaptiveTier(pc, tierIdx) {
  var p = STREAM_TIERS[tierIdx] || STREAM_TIERS[1];
  try {
    pc.getSenders().forEach(function (sender) {
      if (sender.track && sender.track.kind === 'video') {
        if ('contentHint' in sender.track) sender.track.contentHint = 'detail';
        var params = sender.getParameters();
        if (!params.encodings || !params.encodings.length) params.encodings = [{}];
        params.encodings[0].maxBitrate = p.maxBitrate;
        if (p.minBitrate) params.encodings[0].minBitrate = p.minBitrate;
        params.encodings[0].maxFramerate = p.maxFps;
        params.encodings[0].scaleResolutionDownBy = p.scaleDown;
        params.encodings[0].networkPriority = 'high';
        params.encodings[0].priority = 'high';
        params.degradationPreference = p.deg || 'balanced';
        sender.setParameters(params).catch(function () {});
      }
    });
  } catch (e) {}
}

function startPeerStatsLoop(vKey) {
  var entry = msbStreamHub.peers[vKey];
  if (!entry || !entry.pc) return;
  if (entry.statsTimer) clearInterval(entry.statsTimer);
  if (typeof entry.tier !== 'number') entry.tier = getInitialStreamTierIndex();
  entry.goodStreak = 0;
  entry.prevSent = 0;
  entry.prevLost = 0;

  entry.statsTimer = setInterval(async function () {
    var pc = entry.pc;
    if (!pc || pc.connectionState === 'closed' || !msbStreamHub.isBroadcaster) {
      clearInterval(entry.statsTimer);
      return;
    }
    try {
      var stats = await pc.getStats();
      var rtt = 0, sent = 0, lost = 0, availOut = 0;
      stats.forEach(function (rep) {
        if (rep.type === 'outbound-rtp' && rep.kind === 'video') sent = rep.packetsSent || 0;
        if (rep.type === 'remote-inbound-rtp' && rep.kind === 'video') {
          lost = rep.packetsLost || 0;
          rtt = rep.roundTripTime || 0;
        }
        if (rep.type === 'candidate-pair' && rep.state === 'succeeded') {
          availOut = rep.availableOutgoingBitrate || 0;
          if (!rtt && rep.currentRoundTripTime) rtt = rep.currentRoundTripTime;
        }
      });

      var dSent = Math.max(0, sent - entry.prevSent);
      var dLost = Math.max(0, lost - entry.prevLost);
      entry.prevSent = sent;
      entry.prevLost = lost;

      var lossRate = (dSent + dLost) > 0 ? (dLost / (dSent + dLost)) : 0;
      var curMax = STREAM_TIERS[entry.tier].maxBitrate;
      var severeDrop = (lossRate > 0.08) || (rtt > 0.55);
      var badNet = (lossRate > 0.03) || (rtt > 0.28) || (availOut > 0 && availOut < curMax * 0.68);

      if (severeDrop && entry.tier < STREAM_TIERS.length - 1) {
        entry.tier = Math.min(STREAM_TIERS.length - 1, entry.tier + 2);
        entry.goodStreak = 0;
        applyAdaptiveTier(pc, entry.tier);
      } else if (badNet && entry.tier < STREAM_TIERS.length - 1) {
        entry.tier++;
        entry.goodStreak = 0;
        applyAdaptiveTier(pc, entry.tier);
      } else if (!badNet && entry.tier > 0) {
        entry.goodStreak++;
        if (entry.goodStreak >= 3) {
          entry.tier--;
          entry.goodStreak = 0;
          applyAdaptiveTier(pc, entry.tier);
        }
      } else {
        entry.goodStreak = 0;
      }

      var stBar = document.getElementById('msb-sroom-status-bar');
      if (stBar && msbStreamHub.isBroadcaster) {
        var lbl = STREAM_TIERS[entry.tier].label;
        var cnt = Object.keys(msbStreamHub.peers).length;
        stBar.textContent = '🟢 WebRTC эфир (' + lbl + ') • Зрителей: ' + cnt;
      }
    } catch (e) {}
  }, 1500);
}

function closeAllStreamRtcPeers() {
  Object.keys(msbStreamHub.peers).forEach(function (k) {
    try {
      if (msbStreamHub.peers[k].statsTimer) clearInterval(msbStreamHub.peers[k].statsTimer);
      if (msbStreamHub.peers[k].pc) msbStreamHub.peers[k].pc.close();
    } catch (e) {}
  });
  msbStreamHub.peers = {};
  if (msbStreamHub.viewerPc) {
    try { msbStreamHub.viewerPc.close(); } catch (e) {}
    msbStreamHub.viewerPc = null;
  }
  msbStreamHub._lastOfferTs = 0;
  msbStreamHub.viewerIceQueue = [];
}

async function createBroadcasterOfferForViewer(viewerName) {
  if (msbStreamHub.nativeCaptureActive) return;
  if (!msbStreamHub.isBroadcaster || !msbStreamHub.localScreenStream || !msbStreamHub.currentRoom) return;
  var me = getActiveChatIdentity();
  var vKey = String(viewerName || '').trim().toLowerCase();
  if (!vKey || vKey === String(me || '').trim().toLowerCase()) return;

  if (msbStreamHub.peers[vKey]) {
    if (msbStreamHub.peers[vKey].statsTimer) clearInterval(msbStreamHub.peers[vKey].statsTimer);
    try { if (msbStreamHub.peers[vKey].pc) msbStreamHub.peers[vKey].pc.close(); } catch (e) {}
  }

  var initTier = getInitialStreamTierIndex();
  var pc = new RTCPeerConnection(MSB_SROOM_RTC_CFG);
  msbStreamHub.peers[vKey] = { pc: pc, iceQueue: [], tier: initTier, statsTimer: null };

  msbStreamHub.localScreenStream.getTracks().forEach(function (track) {
    if (track.kind === 'video' && 'contentHint' in track) track.contentHint = 'detail';
    pc.addTrack(track, msbStreamHub.localScreenStream);
  });

  pc.onicecandidate = function (ev) {
    if (ev.candidate && msbStreamHub.currentRoom) {
      sendMsbStreamWS({
        type: 'sroom_webrtc_sig',
        roomId: msbStreamHub.currentRoom.id,
        from: me,
        to: viewerName,
        candidate: ev.candidate
      });
    }
  };

  pc.oniceconnectionstatechange = function () {
    if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
      applyAdaptiveTier(pc, initTier);
      startPeerStatsLoop(vKey);
    } else if (pc.iceConnectionState === 'failed') {
      try { pc.restartIce(); } catch (e) {}
    }
  };

  try {
    var offer = await pc.createOffer({
      offerToReceiveVideo: false,
      offerToReceiveAudio: false
    });
    await pc.setLocalDescription(offer);
    applyAdaptiveTier(pc, initTier);
    sendMsbStreamWS({
      type: 'sroom_webrtc_sig',
      roomId: msbStreamHub.currentRoom.id,
      from: me,
      to: viewerName,
      sdp: pc.localDescription
    });
  } catch (e) {}
}

async function handleViewerReceiveOffer(broadcasterName, remoteSdp) {
  if (!msbStreamHub.currentRoom) return;
  var me = getActiveChatIdentity();
  var stBar = document.getElementById('msb-sroom-status-bar');
  var nowTs = Date.now();
  var oldPc = msbStreamHub.viewerPc;

  if (oldPc && msbStreamHub._lastOfferTs && (nowTs - msbStreamHub._lastOfferTs) < 4000) {
    if (oldPc.iceConnectionState === 'connected' || oldPc.iceConnectionState === 'completed') {
      return;
    }
  }
  msbStreamHub._lastOfferTs = nowTs;

  if (oldPc) {
    try { oldPc.close(); } catch (e) {}
  }

  msbStreamHub.broadcasterName = broadcasterName;
  if (stBar) stBar.textContent = '📩 Получен Offer от ' + broadcasterName + '...';

  var pc = new RTCPeerConnection(MSB_SROOM_RTC_CFG);
  msbStreamHub.viewerPc = pc;

  pc.oniceconnectionstatechange = function () {
    var sb = document.getElementById('msb-sroom-status-bar');
    if (!sb) return;
    var st = pc.iceConnectionState;
    if (st === 'checking') sb.textContent = '🔄 Пробиваем канал (TURN 130.49.211.32)...';
    else if (st === 'connected' || st === 'completed') sb.textContent = '🟢 Канал WebRTC установлен, запуск HD видео...';
    else if (st === 'disconnected') {
      sb.textContent = '⏳ Перестроение канала под сеть...';
      setTimeout(function () {
        if (msbStreamHub.viewerPc === pc && pc.iceConnectionState === 'disconnected' && msbStreamHub.currentRoom) {
          msbStreamHub._lastOfferTs = 0;
          sendMsbStreamWS({ type: 'sroom_request_offer', roomId: msbStreamHub.currentRoom.id, user: me });
        }
      }, 3500);
    } else if (st === 'failed') {
      sb.textContent = '⚠️ Восстановление эфира...';
      msbStreamHub._lastOfferTs = 0;
      sendMsbStreamWS({ type: 'sroom_request_offer', roomId: msbStreamHub.currentRoom.id, user: me });
    }
  };

  pc.onicecandidate = function (ev) {
    if (ev.candidate && msbStreamHub.currentRoom) {
      sendMsbStreamWS({
        type: 'sroom_webrtc_sig',
        roomId: msbStreamHub.currentRoom.id,
        from: me,
        to: broadcasterName,
        candidate: ev.candidate
      });
    }
  };

  pc.ontrack = function (ev) {
    var player = document.getElementById('msb-sroom-player');
    var sb = document.getElementById('msb-sroom-status-bar');
    if (!player || !ev.track) return;
    if (ev.receiver && typeof ev.receiver.playoutDelayHint !== 'undefined') {
      ev.receiver.playoutDelayHint = 0.12;
    }

    if (ev.track.kind === 'audio') {
      var aStream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
      var audEl = document.getElementById('msb-sroom-remote-audio');
      if (!audEl) {
        audEl = document.createElement('audio');
        audEl.id = 'msb-sroom-remote-audio';
        audEl.autoplay = true;
        audEl.setAttribute('playsinline', '');
        document.body.appendChild(audEl);
      }
      audEl.srcObject = aStream;
      audEl.muted = false;
      audEl.play().catch(function () {});
    } else if (ev.track.kind === 'video') {
      var fastCvs = document.getElementById('msb-sroom-fast-canvas');
      if (fastCvs) fastCvs.remove();

      var vStream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
      player.style.display = 'block';
      player.style.opacity = '1';
      player.style.visibility = 'visible';
      player.muted = true;
      player.srcObject = vStream;

      if (sb) sb.textContent = '🎬 Получен видеотрек, запускаем плеер...';

      var forcePlay = function () {
        player.play().then(function () {
          if (sb) sb.textContent = '🟢 Эфир от ' + broadcasterName + ' (' + (player.videoWidth || 0) + 'x' + (player.videoHeight || 0) + ')';
        }).catch(function (err) {
          if (sb) sb.textContent = '⚠️ Плеер заблокирован: ' + (err && err.message ? err.message : 'play error');
          setTimeout(function () { player.play().catch(function () {}); }, 400);
        });
      };
      ev.track.onunmute = forcePlay;
      player.onloadedmetadata = forcePlay;
      player.onplaying = function () {
        if (sb) sb.textContent = '🟢 Прямой эфир от ' + broadcasterName + ' (' + player.videoWidth + 'x' + player.videoHeight + ')';
      };
      forcePlay();
    }
  };

  try {
    await pc.setRemoteDescription(new RTCSessionDescription(remoteSdp));
    while (msbStreamHub.viewerIceQueue.length > 0) {
      var c = msbStreamHub.viewerIceQueue.shift();
      try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch (e) {}
    }
    var answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    sendMsbStreamWS({
      type: 'sroom_webrtc_sig',
      roomId: msbStreamHub.currentRoom.id,
      from: me,
      to: broadcasterName,
      sdp: pc.localDescription
    });
    if (stBar) stBar.textContent = '📤 Answer отправлен, ждём соединение...';
  } catch (e) {
    if (stBar) stBar.textContent = '❌ Ошибка SDP: ' + (e && e.message ? e.message : String(e));
  }
}


var msbLiveKitRoom = null;

function ensureLiveKitScriptLoaded() {
  if (window.LivekitClient) return Promise.resolve(window.LivekitClient);
  return new Promise(function (resolve) {
    var urls = [
      '/livekit-client.min.js',
      (window.API_ORIGIN || location.origin) + '/livekit-client.min.js',
      'https://' + 'cdn.jsdelivr.net/npm/livekit-client@2/dist/livekit-client.umd.min.js',
      'https://' + ['unpkg.com', 'livekit-client@2', 'dist', 'livekit-client.umd.min.js'].join('/')
    ];

    function tryNext(idx) {
      if (window.LivekitClient) return resolve(window.LivekitClient);
      if (idx >= urls.length) return resolve(null);
      var sc = document.createElement('script');
      sc.src = urls[idx];
      sc.onload = function () {
        if (window.LivekitClient) resolve(window.LivekitClient);
        else tryNext(idx + 1);
      };
      sc.onerror = function () { tryNext(idx + 1); };
      document.head.appendChild(sc);
    }
    tryNext(0);
  });
}

async function connectToLiveKitSfu(roomId, me) {
  var stBar = document.getElementById('msb-sroom-status-bar');
  var LK = await ensureLiveKitScriptLoaded();
  if (!LK) {
    if (stBar) stBar.textContent = '❌ Не загрузился клиент LiveKit SFU';
    return null;
  }
  if (stBar) stBar.textContent = '🔑 Получение токена SFU...';
  var baseOrig = window.API_ORIGIN || location.origin;
  var res = await fetch(baseOrig + '/api/livekit/token?roomId=' + encodeURIComponent(roomId) + '&user=' + encodeURIComponent(me) + '&t=' + Date.now());
  var auth = await res.json();
  if (!auth || !auth.ok || !auth.token) {
    if (stBar) stBar.textContent = '❌ Ошибка токена SFU: ' + ((auth && auth.message) || 'нет доступа');
    return null;
  }
  if (stBar) stBar.textContent = '🔄 Подключение к серверу Selectel SFU...';

  if (msbLiveKitRoom) {
    try { await msbLiveKitRoom.disconnect(); } catch (e) {}
    msbLiveKitRoom = null;
  }

  var lkRoom = new LK.Room({
    adaptiveStream: true,
    dynacast: true,
    videoCaptureDefaults: { resolution: LK.VideoPresets.h1080.resolution },
    publishDefaults: {
      simulcast: true,
      degradationPreference: 'maintain-framerate'
    }
  });

  lkRoom.on(LK.RoomEvent.TrackSubscribed, function (track, pub, participant) {
    var stBar = document.getElementById('msb-sroom-status-bar');
    if (track.kind === 'video') {
      msbStreamHub.activeVideoPub = pub;
      var player = document.getElementById('msb-sroom-player');

      if (player) {
        track.attach(player);
        player.style.display = 'block';
        player.muted = true;
        player.play().catch(function () {});
      }
      if (stBar) stBar.textContent = '🟢 Эфир SFU (Selectel): ' + (participant.name || participant.identity);
    } else if (track.kind === 'audio') {
      var audEl = track.attach();
      audEl.className = 'msb-sroom-lk-audio';
      audEl.autoplay = true;
      audEl.setAttribute('playsinline', '');
      document.body.appendChild(audEl);
      audEl.play().catch(function () {});
    }
  });

  lkRoom.on(LK.RoomEvent.TrackUnsubscribed, function (track) {
    track.detach();
  });

  try {
    try {
      await lkRoom.connect(auth.url, auth.token);
    } catch (e1) {
      var directLkUrl = 'wss://' + [130, 49, 211, 32].join('-') + '.sslip.io/lk';
      await lkRoom.connect(directLkUrl, auth.token);
    }
    msbLiveKitRoom = lkRoom;
    if (stBar) stBar.textContent = '🟢 Подключено к SFU, ждём видео...';
    return lkRoom;
  } catch (err) {
    if (stBar) stBar.textContent = '❌ Ошибка SFU: ' + (err && err.message ? err.message : String(err));
    return null;
  }
}

window.joinMsbStreamRoom = function (roomId) {
  var me = getActiveChatIdentity();
  if (!me || !roomId) return;
  msbEnsureStreamStyles();
  ensureMsbStreamRoomModal();
  msbStreamHub.currentRoom = { id: roomId };
  acquireStreamWakeLock();
  sendMsbStreamWS({ type: 'sroom_join', roomId: roomId, user: me });
  connectToLiveKitSfu(roomId, me).catch(function () {});
};


window.rejoinMsbStreamRoomAfterReconnect = function () {
  if (!msbStreamHub.currentRoom) return;
  var me = getActiveChatIdentity();
  if (!me) return;
  sendMsbStreamWS({ type: 'sroom_join', roomId: msbStreamHub.currentRoom.id, user: me });
  // Если эфир ведёт нативная служба Android (MsbScreenShareService), WebView не должен перехватывать роль ведущего!
  if (msbStreamHub.isBroadcaster && !msbStreamHub.nativeCaptureActive) {
    sendMsbStreamWS({ type: 'sroom_start_broadcast', roomId: msbStreamHub.currentRoom.id, user: me });
  }
};


window.deleteMsbStreamRoom = function () {
  var me = getActiveChatIdentity();
  var rId = msbStreamHub.currentRoom ? msbStreamHub.currentRoom.id : '';
  try { stopStreamRoomScreenShare(true); } catch (e) {}
  if (rId && me) {
    fetch('/api/stream-rooms/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId: rId, user: me })
    }).catch(function () {});
  }
  leaveMsbStreamRoom();
};

window.leaveMsbStreamRoom = function () {
  var me = getActiveChatIdentity();
  var rId = msbStreamHub.currentRoom ? msbStreamHub.currentRoom.id : '';
  if (sroomRecState.nativePhoneRecActive && window.MsbNative && typeof window.MsbNative.stopNativeStreamRecord === 'function') {
    try {
      window.MsbNative.stopNativeStreamRecord();
      sroomRecState.nativePhoneRecActive = false;
      resetSroomRecordingUI();
    } catch (e) {}
  }
  if (sroomRecState.recorder && sroomRecState.recorder.state !== 'inactive') {
    try { sroomRecState.recorder.stop(); } catch (e) { resetSroomRecordingUI(); }
  }
  try { toggleSroomSideDrawer('chat', false); toggleSroomSideDrawer('users', false); } catch (e) {}
  try { releaseStreamWakeLock(); } catch (e) {}
  try { stopStreamRoomScreenShare(true); } catch (e) {}
  if (msbLiveKitRoom) {
    try { msbLiveKitRoom.disconnect(); } catch (e) {}
    msbLiveKitRoom = null;
  }
  if (msbStreamHub.retryOfferTimer) {
    clearInterval(msbStreamHub.retryOfferTimer);
    msbStreamHub.retryOfferTimer = null;
  }
  try { closeAllStreamRtcPeers(); } catch (e) {}
  try { closeAllVoicePeers(); } catch (e) {}
  var remAud = document.getElementById('msb-sroom-remote-audio');
  if (remAud) remAud.remove();
  var micBtn = document.getElementById('msb-sroom-mic-btn'); // [НОВЫЙ КОД] Сбрасываем кнопку микрофона в исходное состояние
  if (micBtn) {
    micBtn.textContent = '🔇 Микрофон';
    micBtn.style.borderColor = '#94a3b8';
    micBtn.style.background = 'rgba(15, 23, 42, 0.88)';
  }
  if (rId && me) {
    sendMsbStreamWS({ type: 'sroom_leave', roomId: rId, user: me });
  }
  msbStreamHub.currentRoom = null;
  var wrap = document.getElementById('msb-sroom-video-wrap');
  if (wrap) wrap.classList.remove('is-full', 'zoom-cover', 'zoom-apk-land');
  var fsBtn = document.getElementById('msb-sroom-fs-btn');
  if (fsBtn) fsBtn.textContent = '⛶ На весь экран';
  var m = document.getElementById('msb-sroom-active-modal');
  if (m) m.style.display = 'none';
};

function updateStreamRoomViewersUI(participants, broadcaster) {
  if (Array.isArray(participants)) {
    var seenNames = {};
    var uniqueList = [];
    participants.forEach(function (p) {
      var k = String(p || '').trim().toLowerCase();
      if (k && !seenNames[k]) {
        seenNames[k] = true;
        uniqueList.push(String(p).trim());
      }
    });
    msbStreamHub.participants = uniqueList;
  }
  var list = Array.isArray(msbStreamHub.participants) ? msbStreamHub.participants : [];
  var badge = document.getElementById('msb-sroom-fab-count');
  if (badge) badge.textContent = String(list.length);

  var usersBox = document.getElementById('msb-sroom-users-list');
  if (usersBox) {
    usersBox.innerHTML = '';
    var bLow = String(broadcaster || '').trim().toLowerCase();
    list.forEach(function (name) {
      var avData = (typeof getCachedUserAvatar === 'function') ? getCachedUserAvatar(name, '') : '';
      var avHtml = avData
        ? '<img src="' + avData + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">'
        : escapeEdgeHtml(String(name || '?').substring(0, 2).toUpperCase());
      var isCast = bLow && String(name || '').trim().toLowerCase() === bLow;
      var roleTag = isCast ? ' <span style="color:#f43f5e;font-size:11px;font-weight:800;">• 🔴 ЭФИР</span>' : '';
      var row = document.createElement('div');
      row.className = 'msb-sroom-member-row';
      row.innerHTML =
        '<div class="avatar" style="width:34px;height:34px;border-radius:50%;font-size:12px;">' +
          avHtml + '<span class="online-dot online"></span>' +
        '</div>' +
        '<div style="font-weight:700;font-size:13.5px;color:#f8fafc;min-width:0;flex:1;">' +
          escapeEdgeHtml(name) + roleTag +
        '</div>';
      usersBox.appendChild(row);
    });
  }

  var vBar = document.getElementById('msb-sroom-viewers-bar');
  var stBar = document.getElementById('msb-sroom-status-bar');
  if (vBar && Array.isArray(participants)) {
    vBar.textContent = '👥 В комнате (' + participants.length + '): ' + participants.join(', ');
  }
  if (stBar && !msbStreamHub.isBroadcaster) {
    var plCur = document.getElementById('msb-sroom-player');
    var alreadyPlaying = plCur && plCur.srcObject && plCur.srcObject.getVideoTracks().length > 0;
    if (!alreadyPlaying) {
      stBar.textContent = broadcaster
        ? ('🔄 Установка WebRTC с ' + broadcaster + '...')
        : 'Ожидание начала трансляции...';
    }
  }
}

var msbStreamWakeLock = null;
async function acquireStreamWakeLock() {
  try {
    if ('wakeLock' in navigator && !msbStreamWakeLock) {
      msbStreamWakeLock = await navigator.wakeLock.request('screen');
      msbStreamWakeLock.addEventListener('release', function () { msbStreamWakeLock = null; });
    }
  } catch (e) {}
}
function releaseStreamWakeLock() {
  if (msbStreamWakeLock) {
    try { msbStreamWakeLock.release(); } catch (e) {}
    msbStreamWakeLock = null;
  }
}

window.toggleStreamRoomScreenShare = async function () {
  if (msbStreamHub.localScreenStream || msbStreamHub.nativeCaptureActive) {
    stopStreamRoomScreenShare(true);
    return;
  }
  if (!msbStreamHub.currentRoom) return;
  var me = getActiveChatIdentity();
  var stBar = document.getElementById('msb-sroom-status-bar');

  if (window.MsbNative && typeof window.MsbNative.startScreenShare === 'function') {
    stBar.textContent = '⏳ Разрешите запись экрана в окне Android...';
    var targetOrigin = window.API_ORIGIN || location.origin;
    if (typeof window.MsbNative.setStreamRoomContext === 'function') {
      window.MsbNative.setStreamRoomContext(msbStreamHub.currentRoom.id, me, targetOrigin);
    }
    window.MsbNative.startScreenShare();
    return;
  }
  try {
    var stream = await navigator.mediaDevices.getDisplayMedia({
      video: { cursor: 'always', width: { ideal: 1920, max: 1920 }, height: { ideal: 1080, max: 1080 }, frameRate: { ideal: 30, max: 30 } },
      audio: true
    });
    activateLocalBroadcastStream(stream, me);
  } catch (err) {
    stBar.textContent = 'Трансляция отменена.';
  }
};

async function activateLocalBroadcastStream(stream, me) {
  var player = document.getElementById('msb-sroom-player');
  var stBar = document.getElementById('msb-sroom-status-bar');
  var btn = document.getElementById('msb-sroom-share-btn');

  stream.getAudioTracks().forEach(function (t) {
    t.enabled = !msbStreamHub.voiceMuted;
  });
  msbStreamHub.localScreenStream = stream;
  msbStreamHub.isBroadcaster = true;
  btn.textContent = '⏹ Стоп';
  stBar.textContent = '⏳ Подключение к серверу Selectel SFU...';
  player.srcObject = stream;
  player.muted = true;
  player.play().catch(function () {});

  try {
    var lkRoom = msbLiveKitRoom || await connectToLiveKitSfu(msbStreamHub.currentRoom.id, me);
    if (lkRoom && window.LivekitClient) {
      var vTrack = stream.getVideoTracks()[0];
      var aTrack = stream.getAudioTracks()[0];
      if (vTrack) {
        await lkRoom.localParticipant.publishTrack(vTrack, {
          name: 'screen_video',
          source: window.LivekitClient.Track.Source.ScreenShare,
          simulcast: true,
          videoEncoding: { maxBitrate: 2500000, maxFramerate: 30 }
        });
      }
      if (aTrack) {
        await lkRoom.localParticipant.publishTrack(aTrack, {
          name: 'screen_audio',
          source: window.LivekitClient.Track.Source.ScreenShareAudio
        });
      }
      stBar.textContent = '🟢 Эфир SFU активен (Selectel 1080p Simulcast)!';
    }
  } catch (pubErr) {
    stBar.textContent = '⚠️ Ошибка публикации SFU: ' + (pubErr && pubErr.message ? pubErr.message : String(pubErr));
  }

  sendMsbStreamWS({ type: 'sroom_start_broadcast', roomId: msbStreamHub.currentRoom.id, user: me });

  var vTrackEnd = stream.getVideoTracks()[0];
  if (vTrackEnd) {
    vTrackEnd.addEventListener('ended', function () { stopStreamRoomScreenShare(true); });
  }
}

function stopStreamRoomScreenShare(notifyServer) {
  var me = getActiveChatIdentity();
  if (msbStreamHub.nativeCaptureActive && window.MsbNative && typeof window.MsbNative.stopScreenShare === 'function') {
    try { window.MsbNative.stopScreenShare(); } catch (e) {}
  }
  msbStreamHub.nativeCaptureActive = false;
  if (msbLiveKitRoom) {
    try { msbLiveKitRoom.disconnect(); } catch (e) {}
    msbLiveKitRoom = null;
  }
  try { closeAllStreamRtcPeers(); } catch (e) {}
  if (msbStreamHub.localScreenStream) {
    msbStreamHub.localScreenStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
    msbStreamHub.localScreenStream = null;
  }
  if (msbStreamHub.isBroadcaster && notifyServer && msbStreamHub.currentRoom && me) {
    sendMsbStreamWS({ type: 'sroom_stop_broadcast', roomId: msbStreamHub.currentRoom.id, user: me });
  }
  msbStreamHub.isBroadcaster = false;
  var player = document.getElementById('msb-sroom-player');
  if (player) player.srcObject = null;
  var stBar = document.getElementById('msb-sroom-status-bar');
  if (stBar) stBar.textContent = 'Трансляция остановлена.';
  var btn = document.getElementById('msb-sroom-share-btn');
  if (btn) btn.textContent = '🖥 Экран';
}

window.handleMsbStreamRoomWS = async function (msg) {
  if (!msg || !msg.type) return;
  var me = getActiveChatIdentity();
  var meLow = String(me || '').trim().toLowerCase();

  if (msg.type === 'sroom_list_updated') {
    var pModal = document.getElementById('msb-sroom-planet-modal');
    if (pModal && pModal.style.display === 'flex') refreshStreamPlanetRoomsList();
    return;
  }
  if (msg.type === 'sroom_denied') { alert('🔒 Доступ закрыт.'); return; }
  if (msg.type === 'sroom_closed') {
    if (msbStreamHub.currentRoom && msbStreamHub.currentRoom.id === msg.roomId) {
      leaveMsbStreamRoom();
      if (typeof openSystemDirectoryModal === 'function') {
        openSystemDirectoryModal();
      }
    }
    return;
  }

  if (msg.type === 'sroom_broadcast_stopped' || msg.type === 'sroom_stop_broadcast') {
    if (msbStreamHub.currentRoom && msbStreamHub.currentRoom.id === msg.roomId) {
      var stBarStop = document.getElementById('msb-sroom-status-bar');
      if (stBarStop) stBarStop.textContent = '⏹ Трансляция остановлена. Комната открыта.';
      var plStop = document.getElementById('msb-sroom-player');
      if (plStop) plStop.srcObject = null;
      if (!msbStreamHub.isBroadcaster) {
        updateStreamRoomViewersUI(msbStreamHub.participants, '');
      }
    }
    return;
  }

  if (msg.type === 'sroom_joined') {
    msbStreamHub.currentRoom = { id: msg.roomId, name: msg.name, visibility: msg.visibility };
    var modal = ensureMsbStreamRoomModal();
    document.getElementById('msb-sroom-active-title').textContent = '🎥 ' + msg.name;
    var visTxt = msg.visibility === 'all' ? '🌍 Видно всем' : '🔒 Закрытая';
    document.getElementById('msb-sroom-active-sub').textContent = visTxt + ' • ' + msg.creator;
    var canCast = canCurrentUserBroadcastStream() &&
      ((String(msg.creator || '').trim().toLowerCase() === meLow) || (meLow === 'муравей'));
    document.getElementById('msb-sroom-share-btn').style.display = canCast ? 'inline-block' : 'none';
    document.getElementById('msb-sroom-close-all-btn').style.display = canCast ? 'inline-block' : 'none';
    modal.style.display = 'flex';
    var chatBox = document.getElementById('msb-sroom-chat-msgs');
    if (chatBox) {
      chatBox.innerHTML = '';
      if (Array.isArray(msg.messages)) {
        msg.messages.forEach(function (cm) { appendSroomChatMessage(cm, false); });
      }
    }
    updateStreamRoomViewersUI(msg.participants, msg.broadcaster);
    if (!msbLiveKitRoom) {
      connectToLiveKitSfu(msg.roomId, me).catch(function () {});
    }
    return;
  }

  if (msg.type === 'sroom_chat_msg' && msg.msg) {
    appendSroomChatMessage(msg.msg, true);
    return;
  }
  if (msg.type === 'sroom_viewer_ready' && msg.viewer && msbStreamHub.isBroadcaster) {
    if (!msbLiveKitRoom && !msbStreamHub.nativeCaptureActive) {
      createBroadcasterOfferForViewer(msg.viewer);
    }
    return;
  }
  if (msg.type === 'sroom_State' || msg.type === 'sroom_broadcaster_started') {
    updateStreamRoomViewersUI(msg.participants, msg.broadcaster);

    if (!msbLiveKitRoom && !msbStreamHub.nativeCaptureActive && msbStreamHub.localVoiceStream && Array.isArray(msg.participants)) {
      msg.participants.forEach(function (p) {
        var pk = String(p).trim().toLowerCase();
        if (pk && pk !== meLow && !msbStreamHub.voicePeers[pk]) {
          createVoicePeerConnection(p, true);
        }
      });
    }

    if (!msbLiveKitRoom && !msbStreamHub.nativeCaptureActive && msbStreamHub.currentRoom) {
      connectToLiveKitSfu(msbStreamHub.currentRoom.id, me).catch(function () {});
    }

    return;
  }

  // [НОВЫЙ КОД] Приём и установка голосового соединения от любого участника:
  if (msg.type === 'sroom_voice_sig' && msg.from) {
    var vFromLow = String(msg.from).trim().toLowerCase();
    var vEntry = msbStreamHub.voicePeers[vFromLow];
    if (msg.sdp) {
      if (msg.sdp.type === 'offer') {
        var vPc = createVoicePeerConnection(msg.from, false);
        await vPc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
        var vAns = await vPc.createAnswer();
        await vPc.setLocalDescription(vAns);
        sendMsbStreamWS({
          type: 'sroom_voice_sig',
          roomId: msbStreamHub.currentRoom.id,
          from: me,
          to: msg.from,
          sdp: vPc.localDescription
        });
      } else if (msg.sdp.type === 'answer' && vEntry && vEntry.pc) {
        await vEntry.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
        while (vEntry.iceQueue.length > 0) {
          var vCand = vEntry.iceQueue.shift();
          try { await vEntry.pc.addIceCandidate(new RTCIceCandidate(vCand)); } catch (e) {}
        }
      }
    } else if (msg.candidate && vEntry && vEntry.pc) {
      if (vEntry.pc.remoteDescription && vEntry.pc.remoteDescription.type) {
        try { await vEntry.pc.addIceCandidate(new RTCIceCandidate(msg.candidate)); } catch (e) {}
      } else {
        vEntry.iceQueue.push(msg.candidate);
      }
    }
    return;
  }

  if (msg.type === 'sroom_media_chunk' && msg.chunk && !msbStreamHub.isBroadcaster) {
    var player = document.getElementById('msb-sroom-player');
    var wrap = document.getElementById('msb-sroom-video-wrap');
    var stBar = document.getElementById('msb-sroom-status-bar');
    if (wrap) {
      var cvs = document.getElementById('msb-sroom-fast-canvas');
      if (!cvs) {
        cvs = document.createElement('canvas');
        cvs.id = 'msb-sroom-fast-canvas';
        cvs.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000;z-index:2;';
        wrap.insertBefore(cvs, wrap.firstChild);
        if (player) player.style.display = 'none';
      }
      var img = new Image();
      img.onload = function () {
        if (cvs.width !== img.width || cvs.height !== img.height) {
          cvs.width = img.width || 720;
          cvs.height = img.height || 1280;
        }
        cvs.getContext('2d').drawImage(img, 0, 0, cvs.width, cvs.height);
      };
      img.src = msg.chunk.indexOf('data:') === 0 ? msg.chunk : ('data:image/jpeg;base64,' + msg.chunk);
      if (stBar) stBar.textContent = '🟢 Эфир (поток кадров активен)';
    }
    return;
  }

  if (msg.type === 'sroom_webrtc_sig' && msg.from) {
    var fromLow = String(msg.from).trim().toLowerCase();
    if (msg.sdp) {
      if (msg.sdp.type === 'offer' && !msbStreamHub.isBroadcaster) {
        await handleViewerReceiveOffer(msg.from, msg.sdp);
      } else if (msg.sdp.type === 'answer' && msbStreamHub.isBroadcaster) {
        var entry = msbStreamHub.peers[fromLow];
        if (entry && entry.pc) {
          try {
            await entry.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            while (entry.iceQueue.length > 0) {
              var cand = entry.iceQueue.shift();
              try { await entry.pc.addIceCandidate(new RTCIceCandidate(cand)); } catch (e) {}
            }
          } catch (e) {}
        }
      }
    } else if (msg.candidate) {
      if (msbStreamHub.isBroadcaster) {
        var peerObj = msbStreamHub.peers[fromLow];
        if (peerObj && peerObj.pc) {
          if (peerObj.pc.remoteDescription && peerObj.pc.remoteDescription.type) {
            try { await peerObj.pc.addIceCandidate(new RTCIceCandidate(msg.candidate)); } catch (e) {}
          } else { peerObj.iceQueue.push(msg.candidate); }
        }
      } else if (msbStreamHub.viewerPc) {
        if (msbStreamHub.viewerPc.remoteDescription && msbStreamHub.viewerPc.remoteDescription.type) {
          try { await msbStreamHub.viewerPc.addIceCandidate(new RTCIceCandidate(msg.candidate)); } catch (e) {}
        } else { msbStreamHub.viewerIceQueue.push(msg.candidate); }
      }
    }
  }
};

window.toggleSroomVoiceMic = async function () {
  var btn = document.getElementById('msb-sroom-mic-btn');
  var me = getActiveChatIdentity();
  if (!msbStreamHub.currentRoom || !me) return;

  if (window.MsbNative && typeof window.MsbNative.ensureMicPermission === 'function') {
    try { window.MsbNative.ensureMicPermission(); } catch (e) {}
  }

  msbStreamHub.voiceMuted = !msbStreamHub.voiceMuted;

  if (!msbStreamHub.nativeCaptureActive && msbLiveKitRoom && msbLiveKitRoom.localParticipant) {
    try {
      await msbLiveKitRoom.localParticipant.setMicrophoneEnabled(!msbStreamHub.voiceMuted);
    } catch (e) {
      msbStreamHub.voiceMuted = true;
      alert('❌ Нет доступа к микрофону!');
      return;
    }
  } else if (!msbStreamHub.voiceMuted && !msbStreamHub.localVoiceStream && !msbStreamHub.nativeCaptureActive) {
    try {
      msbStreamHub.localVoiceStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      });
      var meLow = String(me).trim().toLowerCase();
      if (Array.isArray(msbStreamHub.participants)) {
        msbStreamHub.participants.forEach(function (p) {
          var pk = String(p || '').trim().toLowerCase();
          if (pk && pk !== meLow) createVoicePeerConnection(p, true);
        });
      }
    } catch (e) {
      msbStreamHub.voiceMuted = true;
      alert('❌ Нет доступа к микрофону!');
      return;
    }
  }


  if (window.MsbNative && typeof window.MsbNative.setStreamMicMuted === 'function') {
    try { window.MsbNative.setStreamMicMuted(Boolean(msbStreamHub.voiceMuted)); } catch (e) {}
  }
  if (msbStreamHub.localVoiceStream) {
    msbStreamHub.localVoiceStream.getAudioTracks().forEach(function (t) {
      t.enabled = !msbStreamHub.voiceMuted;
    });
  }
  if (msbStreamHub.localScreenStream) {
    msbStreamHub.localScreenStream.getAudioTracks().forEach(function (t) {
      t.enabled = !msbStreamHub.voiceMuted;
    });
  }


  if (btn) {
    if (msbStreamHub.voiceMuted) {
      btn.textContent = '🔇 Микрофон';
      btn.style.borderColor = '#94a3b8';
      btn.style.background = 'rgba(15, 23, 42, 0.88)';
    } else {
      btn.textContent = '🎙️ Микрофон';
      btn.style.borderColor = '#22c55e';
      btn.style.background = 'rgba(22, 101, 52, 0.9)';
    }
  }
};

function createVoicePeerConnection(peerName, isInitiator) {
  var me = getActiveChatIdentity();
  var pKey = String(peerName || '').trim().toLowerCase();
  if (!pKey || !me || pKey === me.toLowerCase() || !msbStreamHub.currentRoom) return;

  if (msbStreamHub.voicePeers[pKey]) {
    try { msbStreamHub.voicePeers[pKey].pc.close(); } catch (e) {}
  }

  var pc = new RTCPeerConnection(MSB_SROOM_RTC_CFG);
  msbStreamHub.voicePeers[pKey] = { pc: pc, iceQueue: [] };

  if (msbStreamHub.localVoiceStream) {
    msbStreamHub.localVoiceStream.getTracks().forEach(function (track) {
      pc.addTrack(track, msbStreamHub.localVoiceStream);
    });
  }

  pc.onicecandidate = function (ev) {
    if (ev.candidate && msbStreamHub.currentRoom) {
      sendMsbStreamWS({
        type: 'sroom_voice_sig',
        roomId: msbStreamHub.currentRoom.id,
        from: me,
        to: peerName,
        candidate: ev.candidate
      });
    }
  };

  pc.ontrack = function (ev) {
    var stream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
    var audId = 'msb-sroom-voice-aud-' + pKey.replace(/[^a-z0-9а-яё]/gi, '_');
    var audEl = document.getElementById(audId);
    if (!audEl) {
      audEl = document.createElement('audio');
      audEl.id = audId;
      audEl.autoplay = true;
      audEl.setAttribute('playsinline', '');
      document.body.appendChild(audEl);
    }
    audEl.srcObject = stream;
    audEl.muted = false;
    audEl.play().catch(function () {});
  };

  if (isInitiator) {
    pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: false })
      .then(function (offer) { return pc.setLocalDescription(offer); })
      .then(function () {
        sendMsbStreamWS({
          type: 'sroom_voice_sig',
          roomId: msbStreamHub.currentRoom.id,
          from: me,
          to: peerName,
          sdp: pc.localDescription
        });
      })
      .catch(function () {});
  }
  return pc;
}

function closeAllVoicePeers() {
  Object.keys(msbStreamHub.voicePeers).forEach(function (k) {
    try { if (msbStreamHub.voicePeers[k].pc) msbStreamHub.voicePeers[k].pc.close(); } catch (e) {}
  });
  msbStreamHub.voicePeers = {};
  if (msbStreamHub.localVoiceStream) {
    msbStreamHub.localVoiceStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
    msbStreamHub.localVoiceStream = null;
  }
  msbStreamHub.voiceMuted = true;
  document.querySelectorAll('[id^="msb-sroom-voice-aud-"]').forEach(function (el) { el.remove(); });
}
// [КОНЕЦ НОВОГО КОДА]

window.onNativeScreenShareReady = function (granted) {
  var stBar = document.getElementById('msb-sroom-status-bar');
  var btn = document.getElementById('msb-sroom-share-btn');
  if (!granted) {
    if (stBar) stBar.textContent = '❌ Запись экрана отклонена.';
    return;
  }
  if (msbLiveKitRoom) {
    try { msbLiveKitRoom.disconnect(); } catch (e) {}
    msbLiveKitRoom = null;
  }
  msbStreamHub.nativeCaptureActive = true;
  msbStreamHub.isBroadcaster = true;
  if (window.MsbNative && typeof window.MsbNative.setStreamMicMuted === 'function') {
    window.MsbNative.setStreamMicMuted(Boolean(msbStreamHub.voiceMuted));
  }
  if (btn) btn.textContent = '⏹ Стоп';
  if (stBar) stBar.textContent = '🟢 Захват экрана запущен (Selectel SFU)!';
  var recStartBtn = document.getElementById('msb-sroom-rec-start-btn');
  if (recStartBtn) recStartBtn.style.display = 'inline-block';
};

// Обратная совместимость со старыми версиями APK (покадровая передача Base64)
/* === МОДУЛЬ ОБНОВЛЕНИЙ МСБ-55115 (ЧАСТЬ 1/5: КАСТОМНЫЕ SVG-СМАЙЛЫ) === */
var MSB_COOL_SVG_EMOJIS = {
    'radar': {
        title: 'Радар МСБ',
        svg: '<svg viewBox="0 0 64 64" class="msb-custom-svg-sticker"><circle cx="32" cy="32" r="28" fill="#052e16" stroke="#22c55e" stroke-width="3"/><circle cx="32" cy="32" r="18" fill="none" stroke="#4ade80" stroke-width="1.5" stroke-dasharray="4 3"/><circle cx="32" cy="32" r="8" fill="none" stroke="#4ade80" stroke-width="1.5"/><path d="M32 32 L56 18 A28 28 0 0 1 60 32 Z" fill="rgba(74,222,128,0.45)"><animateTransform attributeName="transform" type="rotate" from="0 32 32" to="360 32 32" dur="2.4s" repeatCount="indefinite"/></path><circle cx="42" cy="22" r="3.5" fill="#facc15"><animate attributeName="opacity" values="1;0.2;1" dur="1.2s" repeatCount="indefinite"/></circle></svg>'
    },
    'drone': {
        title: 'БПЛА Дрон',
        svg: '<svg viewBox="0 0 64 64" class="msb-custom-svg-sticker"><line x1="16" y1="16" x2="48" y2="48" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/><line x1="48" y1="16" x2="16" y2="48" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/><rect x="24" y="24" width="16" height="16" rx="5" fill="#0284c7" stroke="#bae6fd" stroke-width="2"/><circle cx="32" cy="32" r="3.5" fill="#ef4444"><animate attributeName="r" values="2.5;4.5;2.5" dur="1s" repeatCount="indefinite"/></circle><circle cx="14" cy="14" r="8" fill="none" stroke="#4ade80" stroke-width="2.5" stroke-dasharray="6 4"><animateTransform attributeName="transform" type="rotate" from="0 14 14" to="360 14 14" dur="0.5s" repeatCount="indefinite"/></circle><circle cx="50" cy="14" r="8" fill="none" stroke="#4ade80" stroke-width="2.5" stroke-dasharray="6 4"><animateTransform attributeName="transform" type="rotate" from="0 50 14" to="360 50 14" dur="0.5s" repeatCount="indefinite"/></circle><circle cx="14" cy="50" r="8" fill="none" stroke="#4ade80" stroke-width="2.5" stroke-dasharray="6 4"><animateTransform attributeName="transform" type="rotate" from="0 14 50" to="360 14 50" dur="0.5s" repeatCount="indefinite"/></circle><circle cx="50" cy="50" r="8" fill="none" stroke="#4ade80" stroke-width="2.5" stroke-dasharray="6 4"><animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="0.5s" repeatCount="indefinite"/></circle></svg>'
    },
    'cool': {
        title: 'Крутой боец',
        svg: '<svg viewBox="0 0 64 64" class="msb-custom-svg-sticker"><defs><linearGradient id="gCool" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs><circle cx="32" cy="34" r="24" fill="url(#gCool)" stroke="#b45309" stroke-width="2"/><path d="M10 26 Q32 8 54 26 L50 14 Q32 4 14 14 Z" fill="#15803d" stroke="#4ade80" stroke-width="1.5"/><rect x="13" y="27" width="16" height="10" rx="3" fill="#0f172a"/><rect x="35" y="27" width="16" height="10" rx="3" fill="#0f172a"/><line x1="29" y1="31" x2="35" y2="31" stroke="#0f172a" stroke-width="3"/><path d="M22 45 Q32 52 43 44" fill="none" stroke="#78350f" stroke-width="3.2" stroke-linecap="round"/></svg>'
    },
    'fire': {
        title: 'Огонь!',
        svg: '<svg viewBox="0 0 64 64" class="msb-custom-svg-sticker"><path d="M32 6 C44 20 52 30 50 44 C48 54 40 60 32 60 C24 60 14 54 14 42 C14 33 20 26 24 22 C23 28 27 30 28 26 C28 18 28 12 32 6 Z" fill="#f97316" stroke="#fde047" stroke-width="2"><animateTransform attributeName="transform" type="scale" values="1 1;1.05 0.96;1 1" dur="0.9s" repeatCount="indefinite" additive="sum"/></path><path d="M32 26 C38 34 41 40 39 48 C38 53 35 56 32 56 C28 56 24 52 25 46 C26 40 30 35 32 26 Z" fill="#fde047"/></svg>'
    },
    'rocket': {
        title: 'Пуск ракеты',
        svg: '<svg viewBox="0 0 64 64" class="msb-custom-svg-sticker"><g><animateTransform attributeName="transform" type="translate" values="0,1; 1,-2; 0,1" dur="0.8s" repeatCount="indefinite"/><path d="M48 16 C36 16 24 26 20 38 L26 44 C38 40 48 28 48 16 Z" fill="#e2e8f0" stroke="#38bdf8" stroke-width="2.2"/><circle cx="36" cy="28" r="4.5" fill="#0ea5e9"/><path d="M20 38 L12 40 L16 48 L24 52 L26 44 Z" fill="#ef4444"/><path d="M15 47 L6 58 L17 49 Z" fill="#facc15" stroke="#f97316" stroke-width="2"/></g></svg>'
    },
    'heart': {
        title: 'Братское сердце',
        svg: '<svg viewBox="0 0 64 64" class="msb-custom-svg-sticker"><path d="M32 54 C32 54 10 40 10 23 C10 14 17 9 24 9 C28 9 31 12 32 15 C33 12 36 9 40 9 C47 9 54 14 54 23 C54 40 32 54 32 54 Z" fill="#ef4444" stroke="#fca5a5" stroke-width="2"><animateTransform attributeName="transform" type="scale" values="1;1.1;1" dur="1.1s" repeatCount="indefinite" additive="sum"/></path></svg>'
    },
    'shield': {
        title: 'Щит МСБ-55115',
        svg: '<svg viewBox="0 0 64 64" class="msb-custom-svg-sticker"><path d="M32 6 L54 14 V30 C54 45 44 54 32 59 C20 54 10 45 10 30 V14 Z" fill="#064e3b" stroke="#4ade80" stroke-width="3"/><polygon points="32,16 35,25 45,25 37,31 40,41 32,35 24,41 27,31 19,25 29,25" fill="#facc15"/></svg>'
    },
    'zap': {
        title: 'Молния связи',
        svg: '<svg viewBox="0 0 64 64" class="msb-custom-svg-sticker"><polygon points="36,4 14,36 30,36 26,60 50,26 34,26" fill="#facc15" stroke="#f97316" stroke-width="2.5"><animate attributeName="opacity" values="1;0.65;1" dur="0.9s" repeatCount="indefinite"/></polygon></svg>'
    }
};

var _origRenderMsgEmojis = window.renderMessageTextWithLiveEmojis || renderMessageTextWithLiveEmojis;
renderMessageTextWithLiveEmojis = function(rawText) {
    var str = String(rawText || '');
    var trimmed = str.trim();
    var isSoloSvg = /^\[svg:[a-z0-9_]+\]$/i.test(trimmed);
    var html = _origRenderMsgEmojis(str);
    html = html.replace(/\[svg:([a-z0-9_]+)\]/gi, function(full, key) {
        var item = MSB_COOL_SVG_EMOJIS[String(key).toLowerCase()];
        if (!item) return full;
        return isSoloSvg
            ? item.svg.replace('msb-custom-svg-sticker', 'msb-custom-svg-sticker solo-big')
            : item.svg;
    });
    return html;
};
window.renderMessageTextWithLiveEmojis = renderMessageTextWithLiveEmojis;

function injectCoolSvgEmojiSection() {
    var scrollArea = document.getElementById('tg-emoji-scroll-area');
    var tabsBar = document.querySelector('.tg-emoji-tabs-bar');
    if (!scrollArea || !tabsBar || document.getElementById('tg-ecat-svgpack')) return;

    var tabBtn = document.createElement('button');
    tabBtn.type = 'button';
    tabBtn.className = 'tg-emoji-tab';
    tabBtn.setAttribute('data-cat', 'svgpack');
    tabBtn.title = 'SVG Стикеры МСБ';
    tabBtn.innerHTML = '⚡';
    tabBtn.onclick = function() { scrollToEmojiCat('svgpack'); };
    tabsBar.insertBefore(tabBtn, tabsBar.firstChild);

    var titleDiv = document.createElement('div');
    titleDiv.className = 'tg-emoji-cat-title';
    titleDiv.id = 'tg-ecat-svgpack';
    titleDiv.textContent = '⚡ SVG-СМАЙЛЫ МСБ-55115';

    var gridDiv = document.createElement('div');
    gridDiv.className = 'tg-emoji-grid';
    gridDiv.style.gridTemplateColumns = 'repeat(4, 1fr)';

    Object.keys(MSB_COOL_SVG_EMOJIS).forEach(function(k) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tg-emoji-item';
        btn.style.height = '52px';
        btn.title = MSB_COOL_SVG_EMOJIS[k].title;
        btn.innerHTML = MSB_COOL_SVG_EMOJIS[k].svg;
        btn.onclick = function() {
            var inp = document.getElementById('text-input');
            if (inp && !inp.disabled && inp.value.trim().length > 0) {
                insertTgEmoji(' [svg:' + k + '] ');
            } else if (currentRoomId && getActiveChatIdentity()) {
                enqueueChatPayload({
                    sender: getActiveChatIdentity(), room: currentRoomId, type: 'text', text: '[svg:' + k + ']',
                    quoteId: quotedMessageId || null, quoteText: quotedMessageText || null, quoteSender: quotedMessageSender || null
                });
                cancelReply();
                toggleTgEmojiDrawer(false);
            }
        };
        gridDiv.appendChild(btn);
    });
    scrollArea.insertBefore(gridDiv, scrollArea.firstChild);
    scrollArea.insertBefore(titleDiv, gridDiv);
}
var _origToggleEmoji = window.toggleTgEmojiDrawer;
window.toggleTgEmojiDrawer = function(forceState) {
    _origToggleEmoji(forceState);
    injectCoolSvgEmojiSection();
};
/* === МОДУЛЬ ОБНОВЛЕНИЙ МСБ-55115 (ЧАСТЬ 2/5: КЛИК ПО ЦИТАТЕ И РЕАКЦИИ) === */
window.jumpToQuotedMessage = function(quoteMsgId) {
    if (!quoteMsgId) return;
    var mDiv = getMessagesDiv();
    if (!mDiv) return;
    var targetRow = mDiv.querySelector('.message-row[data-msg-id="' + quoteMsgId + '"]');
    if (targetRow) {
        targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetRow.classList.remove('msb-quote-jumped');
        void targetRow.offsetWidth;
        targetRow.classList.add('msb-quote-jumped');
        setTimeout(function() { targetRow.classList.remove('msb-quote-jumped'); }, 1900);
    }
};

document.addEventListener('click', function(e) {
    var qBlock = e.target && e.target.closest ? e.target.closest('.msg-quote-block') : null;
    if (qBlock) {
        var qId = qBlock.getAttribute('data-quote-id');
        if (qId) {
            e.stopPropagation();
            window.jumpToQuotedMessage(qId);
        }
    }
    var popup = document.getElementById('msb-active-react-popup');
    if (popup && (!e.target.closest || !e.target.closest('#msb-active-react-popup'))) {
        popup.remove();
    }
});

var MSB_QUICK_REACTIONS = ['👍', '🔥', '❤️', '😂', '🤝', '⚡', '💯'];

function renderReactionsBarOnRow(rowEl, msgId, reactionsObj) {
    if (!rowEl) return;
    var bubble = rowEl.querySelector('.bubble');
    if (!bubble) return;
    var oldBar = bubble.querySelector('.msb-msg-reactions-bar');
    if (oldBar) oldBar.remove();
    if (!reactionsObj || typeof reactionsObj !== 'object') return;

    var keys = Object.keys(reactionsObj).filter(function(em) {
        return Array.isArray(reactionsObj[em]) && reactionsObj[em].length > 0;
    });
    if (keys.length === 0) return;

    var meLow = String(getActiveChatIdentity() || '').trim().toLowerCase();
    var bar = document.createElement('div');
    bar.className = 'msb-msg-reactions-bar';
    keys.forEach(function(em) {
        var users = reactionsObj[em];
        var isMine = meLow && users.some(function(u) { return String(u).toLowerCase() === meLow; });
        var chip = document.createElement('span');
        chip.className = 'msb-reaction-chip' + (isMine ? ' mine' : '');
        chip.textContent = em + ' ' + users.length;
        chip.title = users.join(', ');
        chip.onclick = function(ev) {
            ev.stopPropagation();
            sendMessageReaction(msgId, em);
        };
        bar.appendChild(chip);
    });
    var timeEl = bubble.querySelector('.msg-time');
    if (timeEl) bubble.insertBefore(bar, timeEl);
    else bubble.appendChild(bar);
}

function sendMessageReaction(msgId, emoji) {
    var me = getActiveChatIdentity();
    if (!me || !currentRoomId || !msgId) return;
    var popup = document.getElementById('msb-active-react-popup');
    if (popup) popup.remove();
    var sheet = document.getElementById('msb-msg-action-sheet');
    if (sheet) sheet.style.display = 'none';

    fetch('/api/messages/react', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: currentRoomId, messageId: msgId, user: me, emoji: emoji })
    }).catch(function() {});
}
window.sendMessageReaction = sendMessageReaction;
/* === МОДУЛЬ ОБНОВЛЕНИЙ МСБ-55115 (ЧАСТЬ 3/5: ПЛАШКА РЕАКЦИЙ И БАЗА ТЕЛЕФОНА) === */
function showQuickReactionsUnderMessage(msgId) {
    var old = document.getElementById('msb-active-react-popup');
    if (old) old.remove();
    var row = document.querySelector('.message-row[data-msg-id="' + msgId + '"]');
    if (!row) return;
    var wrap = row.querySelector('.swipe-container') || row;
    wrap.style.flexDirection = 'column';
    wrap.style.alignItems = row.classList.contains('my-msg') ? 'flex-end' : 'flex-start';

    var pop = document.createElement('div');
    pop.id = 'msb-active-react-popup';
    pop.className = 'msb-inline-react-popup';
    MSB_QUICK_REACTIONS.forEach(function(em) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = em;
        b.onclick = function(ev) {
            ev.stopPropagation();
            sendMessageReaction(msgId, em);
        };
        pop.appendChild(b);
    });
    wrap.appendChild(pop);
}

var _origOpenMsgActionSheet = openMessageActionSheet;
openMessageActionSheet = function(msgId, text, msgType, isMy) {
    _origOpenMsgActionSheet(msgId, text, msgType, isMy);
    showQuickReactionsUnderMessage(msgId);
    var sheet = document.getElementById('msb-msg-action-sheet');
    if (sheet) {
        var box = sheet.querySelector('.login-box');
        if (box && !box.querySelector('.msb-sheet-react-row')) {
            var rRow = document.createElement('div');
            rRow.className = 'msb-sheet-react-row';
            rRow.style.cssText = 'display:flex;justify-content:space-around;gap:4px;padding:8px 4px;margin-bottom:10px;background:rgba(15,23,42,0.7);border-radius:14px;border:1px solid rgba(56,189,248,0.3);';
            MSB_QUICK_REACTIONS.forEach(function(em) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.style.cssText = 'background:transparent!important;border:none!important;box-shadow:none!important;width:auto!important;padding:4px!important;font-size:22px;cursor:pointer;';
                btn.textContent = em;
                btn.onclick = function() { sendMessageReaction(msgId, em); };
                rRow.appendChild(btn);
            });
            box.insertBefore(rRow, box.firstChild);
        }
    }
};

var _origRenderSingleRow = renderSingleRow;
renderSingleRow = function(parentContainer, msg, isMy, checkIcon) {
    _origRenderSingleRow(parentContainer, msg, isMy, checkIcon);
    var addedRow = parentContainer.lastElementChild;
    if (addedRow && msg) {
        if (msg.quoteId) {
            var qEl = addedRow.querySelector('.msg-quote-block');
            if (qEl) qEl.setAttribute('data-quote-id', String(msg.quoteId));
        }
        if (msg.reactions) {
            renderReactionsBarOnRow(addedRow, msg.id, msg.reactions);
        }
    }
};

var MSB_HISTORY_DB = 'msb55115_chat_history_v1';
var MSB_HISTORY_STORE = 'rooms';
var msbHistoryMemCache = {};

function openMsbChatHistoryIDB() {
    return new Promise(function(resolve) {
        if (!window.indexedDB) return resolve(null);
        try {
            var req = indexedDB.open(MSB_HISTORY_DB, 1);
            req.onupgradeneeded = function(e) {
                var db = e.target.result;
                if (!db.objectStoreNames.contains(MSB_HISTORY_STORE)) {
                    db.createObjectStore(MSB_HISTORY_STORE, { keyPath: 'room' });
                }
            };
            req.onsuccess = function(e) { resolve(e.target.result); };
            req.onerror = function() { resolve(null); };
        } catch (e) { resolve(null); }
    });
}
/* === МОДУЛЬ ОБНОВЛЕНИЙ МСБ-55115 (ЧАСТЬ 4/5: ЛОКАЛЬНАЯ ИСТОРИЯ И DELTA-ДОГРУЗКА) === */
function loadRoomMessagesFromPhone(roomKey) {
    var rk = String(roomKey || '').trim().toLowerCase();
    return new Promise(function(resolve) {
        if (Array.isArray(msbHistoryMemCache[rk]) && msbHistoryMemCache[rk].length > 0) {
            return resolve(msbHistoryMemCache[rk]);
        }
        openMsbChatHistoryIDB().then(function(db) {
            if (!db) {
                try {
                    var raw = localStorage.getItem('msb_cache_room_' + rk);
                    return resolve(raw ? JSON.parse(raw) : []);
                } catch (e) { return resolve([]); }
            }
            try {
                var tx = db.transaction(MSB_HISTORY_STORE, 'readonly');
                var g = tx.objectStore(MSB_HISTORY_STORE).get(rk);
                g.onsuccess = function() {
                    var msgs = (g.result && Array.isArray(g.result.messages)) ? g.result.messages : [];
                    if (msgs.length === 0) {
                        try {
                            var rawLs = localStorage.getItem('msb_cache_room_' + rk);
                            if (rawLs) msgs = JSON.parse(rawLs) || [];
                        } catch (e) {}
                    }
                    msbHistoryMemCache[rk] = msgs;
                    resolve(msgs);
                };
                g.onerror = function() { resolve([]); };
            } catch (e) { resolve([]); }
        });
    });
}

function saveRoomMessagesToPhone(roomKey, messagesList) {
    var rk = String(roomKey || '').trim().toLowerCase();
    if (!rk || !Array.isArray(messagesList)) return;
    var trimmed = messagesList.slice(-400);
    msbHistoryMemCache[rk] = trimmed;
    scheduleNonBlockingStorageSet('msb_cache_room_' + rk, trimmed.slice(-120));
    openMsbChatHistoryIDB().then(function(db) {
        if (!db) return;
        try {
            var tx = db.transaction(MSB_HISTORY_STORE, 'readwrite');
            tx.objectStore(MSB_HISTORY_STORE).put({ room: rk, messages: trimmed, updatedAt: Date.now() });
        } catch (e) {}
    });
}

fetchMessages = function() {
    chatUser = getActiveChatIdentity();
    var mDiv = getMessagesDiv();
    if (!chatUser || !currentRoomId || !mDiv) return;
    var requestedRoom = String(currentRoomId).trim().toLowerCase();
    var modal = document.getElementById('messenger-modal');
    var isModalOpen = modal && modal.style.display === 'flex';

    loadRoomMessagesFromPhone(requestedRoom).then(function(phoneMsgs) {
        if (String(currentRoomId || '').trim().toLowerCase() !== requestedRoom) return;
        var initialWithPending = injectPendingIntoMessagesList(requestedRoom, phoneMsgs);
        if (renderedMsgIds.size === 0) {
            applyMessagesToDOM(mDiv, initialWithPending, isModalOpen);
            renderPendingBubbles();
        }

        var lastTs = 0;
        phoneMsgs.forEach(function(m) {
            var t = Number(m && m.timestamp ? m.timestamp : 0);
            if (!m._isPendingRow && t > lastTs) lastTs = t;
        });

        if (isFetchingMessages && (Date.now() - (window._msbFetchStartedAt || 0) < 4000)) return;
        if (msgFetchAbortCtrl) { try { msgFetchAbortCtrl.abort(); } catch (e) {} }
        isFetchingMessages = true;
        window._msbFetchStartedAt = Date.now();
        msgFetchAbortCtrl = new AbortController();

        var url = '/api/messages?room=' + encodeURIComponent(requestedRoom) +
            '&user=' + encodeURIComponent(chatUser) +
            (lastTs > 0 ? ('&since=' + (lastTs - 1000)) : '') + '&t=' + Date.now();

        fetch(url, { signal: msgFetchAbortCtrl.signal })
            .then(function(r) { return r.json(); })
            .then(function(resp) {
                isFetchingMessages = false;
                if (String(currentRoomId || '').trim().toLowerCase() !== requestedRoom) return;
                var incoming = Array.isArray(resp) ? resp : (resp && Array.isArray(resp.messages) ? resp.messages : []);
                var totalServerCount = (resp && typeof resp.totalCount === 'number') ? resp.totalCount : incoming.length;

                // Не стираем локальную историю телефона, если резервный сервер вернул пустой список

                var byId = {};
                phoneMsgs.forEach(function(m) {
                    if (m && m.id && !m._isPendingRow && String(m.id).indexOf('c_') !== 0) byId[m.id] = m;
                });
                incoming.forEach(function(m) { if (m && m.id) byId[m.id] = m; });

                var merged = Object.values(byId).sort(function(a, b) {
                    return Number(a.timestamp || 0) - Number(b.timestamp || 0);
                });
                saveRoomMessagesToPhone(requestedRoom, merged);

                var partnerOnline = (resp && typeof resp.partnerOnline === 'boolean') ? resp.partnerOnline : false;
                if (resp && typeof resp.partnerLastSeen === 'string' && resp.partnerLastSeen) partnerLastSeenCache = resp.partnerLastSeen;
                var typingUsers = (resp && Array.isArray(resp.typingUsers)) ? resp.typingUsers : [];
                if (currentPartner) renderPartnerPresenceHeader(partnerOnline, partnerLastSeenCache, typingUsers);

                applyMessagesToDOM(mDiv, injectPendingIntoMessagesList(requestedRoom, merged), isModalOpen);
            })
            .catch(function() {
                isFetchingMessages = false;
                if (String(currentRoomId || '').trim().toLowerCase() === requestedRoom) {
                    var offlineMerged = injectPendingIntoMessagesList(requestedRoom, phoneMsgs);
                    applyMessagesToDOM(mDiv, offlineMerged, isModalOpen);
                    renderPendingBubbles();
                }
            });
    });
};
window.fetchMessages = fetchMessages;
/* === МОДУЛЬ ОБНОВЛЕНИЙ МСБ-55115 (ЧАСТЬ 5/5: WS-СИНХРОНИЗАЦИЯ И СВАЙП НАЗАД) === */
var _prevHandleIncomingWS = window.handleIncomingChatWS;
window.handleIncomingChatWS = function(packet) {
    if (packet && packet.type === 'chat_msg_reacted' && packet.room && packet.messageId) {
        var rKey = String(packet.room).trim().toLowerCase();
        loadRoomMessagesFromPhone(rKey).then(function(arr) {
            arr.forEach(function(m) { if (String(m.id) === String(packet.messageId)) m.reactions = packet.reactions; });
            saveRoomMessagesToPhone(rKey, arr);
        });
        if (currentRoomId && String(currentRoomId).trim().toLowerCase() === rKey) {
            var rowEl = document.querySelector('.message-row[data-msg-id="' + packet.messageId + '"]');
            if (rowEl) renderReactionsBarOnRow(rowEl, packet.messageId, packet.reactions);
        }
        return;
    }
    if (packet && packet.type === 'chat_new_msg' && packet.room && packet.msg) {
        var rkNew = String(packet.room).trim().toLowerCase();
        loadRoomMessagesFromPhone(rkNew).then(function(arr) {
            if (!arr.some(function(x) { return x && x.id === packet.msg.id; })) {
                arr.push(packet.msg);
                saveRoomMessagesToPhone(rkNew, arr);
            }
        });
    }
    if (packet && packet.type === 'chat_msg_deleted' && packet.room && packet.messageId) {
        var rkDel = String(packet.room).trim().toLowerCase();
        loadRoomMessagesFromPhone(rkDel).then(function(arr) {
            saveRoomMessagesToPhone(rkDel, arr.filter(function(x) { return x && x.id !== packet.messageId; }));
        });
    }
    if (packet && packet.type === 'chat_room_cleared' && packet.room) {
        var rkClr = String(packet.room).trim().toLowerCase();
        msbHistoryMemCache[rkClr] = [];
        openMsbChatHistoryIDB().then(function(db) {
            if (db) { try { db.transaction(MSB_HISTORY_STORE, 'readwrite').objectStore(MSB_HISTORY_STORE).delete(rkClr); } catch (e) {} }
        });
    }
    if (typeof _prevHandleIncomingWS === 'function') _prevHandleIncomingWS(packet);
};

window.handleMsbHardwareBack = function() {
    var overlays = [
        { id: 'msb-msg-action-sheet', fn: function(el) { el.style.display = 'none'; var p = document.getElementById('msb-active-react-popup'); if (p) p.remove(); } },
        { id: 'msb-wallpaper-sheet', fn: function(el) { el.style.display = 'none'; } },
        { id: 'msg-photo-viewer-modal', fn: function() { closeMsgPhotoViewer(); } },
        { id: 'photo-lightbox', fn: function() { if (typeof closePhotoLightbox === 'function') closePhotoLightbox(); } },
        { id: 'msb-video-round-backdrop', fn: function() { closeBigVideoRoundOverlay(); } },
        { id: 'forward-modal', fn: function() { closeForwardModal(); } },
        { id: 'group-modal', fn: function() { closeGroupModal(); } },
        { id: 'msb-share-contact-modal', fn: function(el) { el.style.display = 'none'; } },
        { id: 'msb-channels-modal', fn: function() { closeMsbChannelsModal(); } },
        { id: 'msb-dev-tab-modal', fn: function() { closeMsbDevTab(); } },
        { id: 'msb-user-profile-modal', fn: function() { closeUserProfileModal(); } },
        { id: 'msb-system-directory-modal', fn: function() { handleSpaceTopCloseBtn(); } },
        { id: 'msb-work-window-modal', fn: function() { closeWorkNewWindow(); } },
        { id: 'archive-page', fn: function() { if (typeof closeArchivePage === 'function') closeArchivePage(); } },
        { id: 'stream-page', fn: function() { if (typeof closeStreamPage === 'function') closeStreamPage(); } }
    ];
    for (var i = 0; i < overlays.length; i++) {
        var el = document.getElementById(overlays[i].id);
        if (el && el.style.display && el.style.display !== 'none') {
            overlays[i].fn(el);
            return true;
        }
    }
    var emDrawer = document.getElementById('tg-emoji-drawer');
    if (emDrawer && emDrawer.style.display === 'flex') { toggleTgEmojiDrawer(false); return true; }
    if (msbToolbarExpanded) { toggleMsbRadialToolbar(false); return true; }

    var callModal = document.getElementById('msb-audio-call-modal');
    if (callModal && callModal.style.display === 'flex' && typeof msbCall !== 'undefined' && msbCall.state === 'connected') {
        window.toggleMsbCallMinimize(true);
        return true;
    }
    var sb = document.getElementById('app-sidebar');
    if (currentRoomId || (sb && sb.classList.contains('hidden'))) {
        handleUnifiedMessengerBack();
        return true;
    }
    if (window.MsbNative && typeof window.MsbNative.minimizeApp === 'function') {
        try { window.MsbNative.minimizeApp(); } catch (e) {}
    }
    return false;
};

(function initEdgeSwipeRightBack() {
    var sx = 0, sy = 0, tracking = false;
    document.addEventListener('touchstart', function(e) {
        var t = e.touches && e.touches[0];
        if (!t) return;
        sx = t.clientX;
        sy = t.clientY;
        tracking = (sx <= 38) || (window.innerWidth - sx <= 38);
    }, { passive: true });
    document.addEventListener('touchend', function(e) {
        if (!tracking) return;
        tracking = false;
        var t = e.changedTouches && e.changedTouches[0];
        if (!t) return;
        if (Math.abs(t.clientX - sx) > 68 && Math.abs(t.clientY - sy) < 55) {
            window.handleMsbHardwareBack();
        }
    }, { passive: true });
})();
/* === ПЕРЕВОД ГОЛОСОВОГО СООБЩЕНИЯ В ТЕКСТ === */
var msbVoiceTranscriptCache = {};
try {
    msbVoiceTranscriptCache = JSON.parse(localStorage.getItem('msb_voice_txt_cache_v1') || '{}') || {};
} catch (e) { msbVoiceTranscriptCache = {}; }

window.transcribeMsbVoiceCard = async function(ev, btnEl) {
    if (ev) ev.stopPropagation();
    var card = btnEl && btnEl.closest('.msb-voice-card');
    if (!card) return;
    var rawUrl = card.getAttribute('data-audio-url') || '';
    var textBox = card.querySelector('.msb-voice-transcript-box');
    if (!rawUrl || !textBox) return;

    // Если текст уже открыт — сворачиваем/разворачиваем по клику
    if (textBox.getAttribute('data-loaded') === '1') {
        textBox.style.display = (textBox.style.display === 'none') ? 'block' : 'none';
        return;
    }

    if (msbVoiceTranscriptCache[rawUrl]) {
        textBox.textContent = msbVoiceTranscriptCache[rawUrl];
        textBox.style.display = 'block';
        textBox.setAttribute('data-loaded', '1');
        btnEl.classList.add('done');
        return;
    }

    btnEl.disabled = true;
    btnEl.textContent = '⏳...';
    textBox.style.display = 'block';
    textBox.textContent = '⏳ Переводим голос в текст...';

    try {
        var ctrl = new AbortController();
        var tmr = setTimeout(function() { ctrl.abort(); }, 50000);
        var apiRes = await fetch('/api/voice/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioUrl: rawUrl }),
            signal: ctrl.signal
        }).then(function(r) { clearTimeout(tmr); return r.json(); }).catch(function() { clearTimeout(tmr); return null; });


        if (apiRes && apiRes.ok && apiRes.text) {
            msbVoiceTranscriptCache[rawUrl] = apiRes.text;
            scheduleNonBlockingStorageSet('msb_voice_txt_cache_v1', msbVoiceTranscriptCache);
            textBox.textContent = apiRes.text;
            textBox.setAttribute('data-loaded', '1');
            btnEl.textContent = 'Текст';
            btnEl.classList.add('done');
            btnEl.disabled = false;
            return;
        }

        // 2. Встроенное распознавание речи устройства (Web Speech API) при проигрывании аудио
        textBox.textContent = 'Не удалось расшифровать (нет текста речи)';
        btnEl.textContent = 'Текст';
        btnEl.disabled = false;
    } catch (err) {
        textBox.textContent = '⚠️ Ошибка получения текста';
        btnEl.textContent = 'Текст';
        btnEl.disabled = false;
    }
};
window.onNativeChatIntent = function(senderName) {
    if (!senderName) return;
    var clean = String(senderName).trim();
    clearNativeChatShadeForPartner(clean);

    var openTargetChat = function(attempt) {
        var me = getActiveChatIdentity();
        if (!me) {
            if (attempt < 25) setTimeout(function() { openTargetChat(attempt + 1); }, 300);
            return;
        }
        var lockModal = document.getElementById('msb-pin-lock-modal');
        if (lockModal && lockModal.style.display === 'flex') {
            window._msbPendingChatAfterPin = clean;
            return;
        }
        if (typeof openMessengerWindow === 'function') {
            openMessengerWindow(clean);
        }
    };
    openTargetChat(0);
};




