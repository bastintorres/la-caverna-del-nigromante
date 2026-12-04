const auraBtn = document.getElementById('auraToggle');

if (auraBtn) {
    auraBtn.addEventListener('click', () => {
        const isOvercharge = document.body.classList.toggle('overcharge');
        auraBtn.textContent = isOvercharge ? 'Aura: Sobrecarga' : 'Aura: Normal';
    });
}

const STORAGE_CURRENT_USER = 'caverna_mc_profile';
const STORAGE_USED_AKAS = 'caverna_registered_akas';
const STORAGE_PROFILES_LIST = 'caverna_all_profiles';
const STORAGE_CARDS_LIST = 'caverna_custom_cards_v3';
const STORAGE_PODIUM_ROUND = 'caverna_podium_round_v1';
const STORAGE_DATES_HISTORY = 'caverna_dates_history_v1';
const STORAGE_NEXT_DATE_FLYER = 'caverna_next_date_flyer_v1';
const IDB_DB_NAME = 'LaCavernaDelNigromanteDB';
const IDB_STORE_NAME = 'cards_store';
const IDB_CARDS_KEY = 'all_cards_v3';
const TWENTY_DAYS_MS = 20 * 24 * 60 * 60 * 1000;
const PUBLIC_SITE_URL = 'https://bastintorres.github.io/la-caverna-del-nigromante/';

const ADMIN_CANONICAL_KEYS = ['RADIACTIVO_MC', 'RADIACTIVOMC', 'RADIACTIVO MC'];

function isAdminAka(akaValue) {
    const clean = (akaValue || '').trim().toUpperCase();
    const compact = clean.replace(/[\s_-]+/g, '');
    return (
        ADMIN_CANONICAL_KEYS.includes(clean) ||
        compact === 'RADIACTIVOMC'
    );
}

let memoryCardsFallback = null;
let memoryPodiumFallback = null;
let memoryDatesHistoryFallback = null;
let memoryFlyerFallback = null;

function safeGetItem(key) {
    try {
        return localStorage.getItem(key);
    } catch (err) {
        return null;
    }
}

function safeSetItem(key, value) {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch (err) {
        return false;
    }
}

function openCardsDb() {
    return new Promise((resolve) => {
        if (!('indexedDB' in window)) {
            resolve(null);
            return;
        }
        try {
            const req = indexedDB.open(IDB_DB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
                    db.createObjectStore(IDB_STORE_NAME);
                }
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror = () => resolve(null);
        } catch (err) {
            resolve(null);
        }
    });
}

async function readCardsFromIdb() {
    const db = await openCardsDb();
    if (!db) return null;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(IDB_STORE_NAME, 'readonly');
            const store = tx.objectStore(IDB_STORE_NAME);
            const req = store.get(IDB_CARDS_KEY);
            req.onsuccess = () => {
                const val = req.result;
                resolve(Array.isArray(val) && val.length > 0 ? val : null);
            };
            req.onerror = () => resolve(null);
        } catch (err) {
            resolve(null);
        }
    });
}

async function writeCardsToIdb(cards) {
    const db = await openCardsDb();
    if (!db) return;
    try {
        const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
        const store = tx.objectStore(IDB_STORE_NAME);
        store.put(cards, IDB_CARDS_KEY);
    } catch (err) {}
}

function getNextDateFlyer() {
    if (memoryFlyerFallback) return memoryFlyerFallback;
    const saved = safeGetItem(STORAGE_NEXT_DATE_FLYER);
    if (saved) {
        memoryFlyerFallback = saved;
        return saved;
    }
    return 'logo-banner.jpeg';
}

function saveNextDateFlyer(flyerUrl) {
    memoryFlyerFallback = flyerUrl || 'logo-banner.jpeg';
    safeSetItem(STORAGE_NEXT_DATE_FLYER, memoryFlyerFallback);
}

function getUsedAkas() {
    const raw = safeGetItem(STORAGE_USED_AKAS);
    return raw ? JSON.parse(raw) : [];
}

function saveUsedAkas(akasList) {
    safeSetItem(STORAGE_USED_AKAS, JSON.stringify(akasList));
}

function getAllProfiles() {
    const raw = safeGetItem(STORAGE_PROFILES_LIST);
    return raw ? JSON.parse(raw) : [];
}

function saveProfileToDirectory(profile) {
    const profiles = getAllProfiles();
    const index = profiles.findIndex((p) => p.aka.toLowerCase() === profile.aka.toLowerCase());

    if (index >= 0) {
        profiles[index] = profile;
    } else {
        profiles.push(profile);
    }

    safeSetItem(STORAGE_PROFILES_LIST, JSON.stringify(profiles));
}

const savedProfileRaw = safeGetItem(STORAGE_CURRENT_USER);
const savedProfile = savedProfileRaw ? JSON.parse(savedProfileRaw) : null;
const isRegistered = Boolean(savedProfile && savedProfile.aka && savedProfile.avatar);
const isDeveloper = Boolean(isRegistered && isAdminAka(savedProfile.aka));

const protectedPages = ['proxima-fecha.html', 'tabla.html', 'cartas.html'];
const adminOnlyPages = ['fechas.html'];
const currentPageName = window.location.pathname.split('/').pop() || 'index.html';

if (!isRegistered && (protectedPages.includes(currentPageName) || adminOnlyPages.includes(currentPageName))) {
    window.location.href = 'registro.html';
} else if (!isDeveloper && adminOnlyPages.includes(currentPageName)) {
    window.location.href = 'tabla.html';
}

// Registro / Cuenta (registro.html)
const profileForm = document.getElementById('profileForm');
const avatarInput = document.getElementById('avatarInput');
const avatarPreview = document.getElementById('avatarPreview');
const avatarRing = document.getElementById('avatarRing');
const avatarErrorMsg = document.getElementById('avatarErrorMsg');
const akaInput = document.getElementById('akaInput');
const akaRequiredMsg = document.getElementById('akaRequiredMsg');
const akaErrorMsg = document.getElementById('akaErrorMsg');
const akaLockMsg = document.getElementById('akaLockMsg');
const crewInput = document.getElementById('crewInput');
const regionSelect = document.getElementById('regionSelect');
const regionErrorMsg = document.getElementById('regionErrorMsg');
const cityGroup = document.getElementById('cityGroup');
const cityInput = document.getElementById('cityInput');
const cityErrorMsg = document.getElementById('cityErrorMsg');
const submitProfileBtn = document.getElementById('submitProfileBtn');
const logoutBtn = document.getElementById('logoutBtn');
const formHeading = document.getElementById('formHeading');

const confirmModal = document.getElementById('confirmModal');
const modalSummary = document.getElementById('modalSummary');
const cancelConfirmBtn = document.getElementById('cancelConfirmBtn');
const finalConfirmBtn = document.getElementById('finalConfirmBtn');

let currentAvatarDataUrl = null;
let pendingProfileData = null;

if (savedProfile && profileForm) {
    formHeading.innerHTML = 'Edita tu <span>Cuenta MC</span>';
    submitProfileBtn.textContent = 'Guardar Cambios';
    logoutBtn.classList.remove('hidden');

    if (savedProfile.avatar) {
        currentAvatarDataUrl = savedProfile.avatar;
        avatarPreview.src = savedProfile.avatar;
    }
    if (savedProfile.aka) {
        akaInput.value = savedProfile.aka;
    }
    if (savedProfile.crew && savedProfile.crew !== 'Sin Crew') {
        crewInput.value = savedProfile.crew;
    }
    if (savedProfile.region) {
        regionSelect.value = savedProfile.region;
        cityGroup.classList.remove('hidden');
        cityInput.required = true;
    }
    if (savedProfile.city) {
        cityInput.value = savedProfile.city;
    }

    const lastChange = savedProfile.akaUpdatedAt || 0;
    const elapsed = Date.now() - lastChange;

    if (elapsed < TWENTY_DAYS_MS) {
        const remainingDays = Math.ceil((TWENTY_DAYS_MS - elapsed) / (1000 * 60 * 60 * 24));
        akaInput.disabled = true;
        akaLockMsg.textContent = `🔒 AKA bloqueado. Podrás cambiarlo en ${remainingDays} día(s).`;
        akaLockMsg.classList.remove('hidden');
    }
}

if (akaInput) {
    akaInput.addEventListener('input', () => {
        akaInput.classList.remove('input-error');
        akaRequiredMsg.classList.add('hidden');
        akaErrorMsg.classList.add('hidden');

        const typedAka = akaInput.value.trim();
        const isEditingOwnAdminProfile = savedProfile && isAdminAka(savedProfile.aka);
        if (!isEditingOwnAdminProfile && typedAka && isAdminAka(typedAka)) {
            akaErrorMsg.textContent = 'ESE AKA ES DE ADMINISTRADOR Y NO PUEDE SER USADO';
            akaErrorMsg.classList.remove('hidden');
            akaInput.classList.add('input-error');
        }
    });
}

if (cityInput) {
    cityInput.addEventListener('input', () => {
        cityInput.classList.remove('input-error');
        cityErrorMsg.classList.add('hidden');
    });
}

if (avatarInput) {
    avatarInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            currentAvatarDataUrl = e.target.result;
            avatarPreview.src = currentAvatarDataUrl;
            avatarRing.classList.remove('ring-error');
            avatarErrorMsg.classList.add('hidden');
        };
        reader.readAsDataURL(file);
    });
}

if (regionSelect) {
    regionSelect.addEventListener('change', () => {
        regionSelect.classList.remove('input-error');
        regionErrorMsg.classList.add('hidden');

        if (regionSelect.value) {
            cityGroup.classList.remove('hidden');
            cityInput.required = true;
            cityInput.focus();
        }
    });
}

if (profileForm) {
    profileForm.addEventListener('submit', (event) => {
        event.preventDefault();

        let hasValidationError = false;

        if (!currentAvatarDataUrl) {
            avatarRing.classList.add('ring-error');
            avatarErrorMsg.classList.remove('hidden');
            hasValidationError = true;
        }

        const enteredAka = akaInput.value.trim();
        if (!enteredAka) {
            akaInput.classList.add('input-error');
            akaRequiredMsg.classList.remove('hidden');
            hasValidationError = true;
        }

        const selectedRegion = regionSelect.value;
        if (!selectedRegion) {
            regionSelect.classList.add('input-error');
            regionErrorMsg.classList.remove('hidden');
            hasValidationError = true;
        }

        const enteredCity = cityInput.value.trim();
        if (!enteredCity) {
            cityGroup.classList.remove('hidden');
            cityInput.classList.add('input-error');
            cityErrorMsg.classList.remove('hidden');
            hasValidationError = true;
        }

        if (hasValidationError) {
            return;
        }

        const isEditingOwnAdminProfile = savedProfile && isAdminAka(savedProfile.aka);
        if (!isEditingOwnAdminProfile && isAdminAka(enteredAka)) {
            akaInput.classList.add('input-error');
            akaErrorMsg.textContent = 'ESE AKA ES DE ADMINISTRADOR Y NO PUEDE SER USADO';
            akaErrorMsg.classList.remove('hidden');
            akaInput.focus();
            return;
        }

        const normalizedEntered = enteredAka.toLowerCase();
        const previousAkaNormalized = savedProfile ? savedProfile.aka.toLowerCase() : null;
        const usedAkas = getUsedAkas();

        const isTakenBySomeoneElse = usedAkas.some(
            (item) => item.toLowerCase() === normalizedEntered && item.toLowerCase() !== previousAkaNormalized
        );

        if (isTakenBySomeoneElse) {
            akaInput.classList.add('input-error');
            akaErrorMsg.textContent = 'ESTE AKA YA ESTÁ EN USO, POR FAVOR INGRESA OTRO';
            akaErrorMsg.classList.remove('hidden');
            akaInput.focus();
            return;
        }

        const enteredCrew = crewInput.value.trim() || 'Sin Crew';
        const akaChanged = !savedProfile || normalizedEntered !== previousAkaNormalized;

        pendingProfileData = {
            avatar: currentAvatarDataUrl,
            aka: enteredAka,
            crew: enteredCrew,
            region: selectedRegion,
            city: enteredCity,
            akaUpdatedAt: akaChanged ? Date.now() : savedProfile.akaUpdatedAt,
            registeredAt: savedProfile && savedProfile.registeredAt ? savedProfile.registeredAt : Date.now()
        };

        modalSummary.innerHTML = `
            <div><strong>AKA:</strong> ${pendingProfileData.aka}</div>
            <div><strong>CREW:</strong> ${pendingProfileData.crew}</div>
            <div><strong>Zona:</strong> ${pendingProfileData.city}, ${pendingProfileData.region}</div>
        `;
        confirmModal.classList.remove('hidden');
    });
}

if (cancelConfirmBtn) {
    cancelConfirmBtn.addEventListener('click', () => {
        confirmModal.classList.add('hidden');
    });
}

if (finalConfirmBtn) {
    finalConfirmBtn.addEventListener('click', () => {
        if (!pendingProfileData) return;

        let usedAkas = getUsedAkas();

        if (savedProfile && savedProfile.aka.toLowerCase() !== pendingProfileData.aka.toLowerCase()) {
            usedAkas = usedAkas.filter((item) => item.toLowerCase() !== savedProfile.aka.toLowerCase());
        }

        const alreadyListed = usedAkas.some((item) => item.toLowerCase() === pendingProfileData.aka.toLowerCase());
        if (!alreadyListed) {
            usedAkas.push(pendingProfileData.aka);
        }

        saveUsedAkas(usedAkas);
        safeSetItem(STORAGE_CURRENT_USER, JSON.stringify(pendingProfileData));
        saveProfileToDirectory(pendingProfileData);

        window.location.href = 'index.html';
    });
}

if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        try {
            localStorage.removeItem(STORAGE_CURRENT_USER);
        } catch (err) {}
        window.location.reload();
    });
}

const homeLogoutBtn = document.getElementById('homeLogoutBtn');
if (homeLogoutBtn) {
    homeLogoutBtn.addEventListener('click', () => {
        try {
            localStorage.removeItem(STORAGE_CURRENT_USER);
        } catch (err) {}
        window.location.reload();
    });
}

// Copiar enlace del sitio en Inicio
const siteShareUrlInput = document.getElementById('siteShareUrlInput');
const copySiteLinkBtn = document.getElementById('copySiteLinkBtn');

if (copySiteLinkBtn && siteShareUrlInput) {
    siteShareUrlInput.value = PUBLIC_SITE_URL;

    copySiteLinkBtn.addEventListener('click', async () => {
        const shareUrl = siteShareUrlInput.value || PUBLIC_SITE_URL;
        siteShareUrlInput.select();
        siteShareUrlInput.setSelectionRange(0, shareUrl.length);

        let copied = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            try {
                await navigator.clipboard.writeText(shareUrl);
                copied = true;
            } catch (err) {}
        }

        if (!copied) {
            try {
                copied = document.execCommand('copy');
            } catch (err) {}
        }

        if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
            try {
                await navigator.share({
                    title: 'La Caverna del Nigromante',
                    url: shareUrl
                });
            } catch (err) {}
        }

        const prevLabel = copySiteLinkBtn.textContent;
        copySiteLinkBtn.textContent = copied ? '✓ Enlace copiado' : 'Listo para copiar';
        setTimeout(() => {
            copySiteLinkBtn.textContent = prevLabel;
        }, 1800);
    });
}

// Estado de navegación según registro y rol de administrador desde el primer render
const userProfileWidget = document.getElementById('userProfileWidget');
const headerAvatar = document.getElementById('headerAvatar');
const headerAkaTooltip = document.getElementById('headerAkaTooltip');
const navRegisterLink = document.getElementById('navRegisterLink');
const heroMainActionBtn = document.getElementById('heroMainActionBtn');
const heroCompetitorsBtn = document.getElementById('heroCompetitorsBtn');
const gatedNavLinks = document.querySelectorAll('.gated-nav');
const adminOnlyNavLinks = document.querySelectorAll('.admin-only-nav');

function applyNavigationRoleState() {
    if (isRegistered) {
        if (userProfileWidget) {
            headerAvatar.src = savedProfile.avatar;
            headerAkaTooltip.textContent = savedProfile.aka;
            userProfileWidget.classList.remove('hidden');
        }

        if (navRegisterLink) {
            navRegisterLink.textContent = 'Editar Perfil';
        }

        gatedNavLinks.forEach((link) => {
            link.classList.remove('locked-strike');
        });

        if (isDeveloper) {
            adminOnlyNavLinks.forEach((link) => {
                link.classList.remove('hidden');
                link.style.display = '';
            });
            if (homeLogoutBtn) {
                homeLogoutBtn.classList.add('hidden');
            }
        } else {
            adminOnlyNavLinks.forEach((link) => link.remove());
            if (homeLogoutBtn) {
                homeLogoutBtn.classList.remove('hidden');
            }
        }

        if (heroMainActionBtn) {
            heroMainActionBtn.textContent = 'Próxima Fecha Caverna';
            heroMainActionBtn.setAttribute('href', 'proxima-fecha.html');
        }

        if (heroCompetitorsBtn) {
            heroCompetitorsBtn.textContent = 'VER COMPETIDORES';
            heroCompetitorsBtn.classList.remove('locked-cta');
        }
    } else {
        adminOnlyNavLinks.forEach((link) => link.remove());

        if (navRegisterLink) {
            navRegisterLink.textContent = 'Crear Cuenta';
        }

        gatedNavLinks.forEach((link) => {
            if (link.id !== 'navRegisterLink') {
                link.classList.add('locked-strike');
            }
            link.addEventListener('click', (event) => {
                if (link.id !== 'navRegisterLink') {
                    event.preventDefault();
                    window.location.href = 'registro.html';
                }
            });
        });

        if (heroCompetitorsBtn) {
            heroCompetitorsBtn.textContent = '🔒 VER COMPETIDORES';
            heroCompetitorsBtn.classList.add('locked-cta');
            heroCompetitorsBtn.addEventListener('click', (event) => {
                event.preventDefault();
                window.location.href = 'registro.html';
            });
        }
    }
}

applyNavigationRoleState();

// Sincronizar flyer en Próxima Fecha
const nextDateFlyerImg = document.getElementById('nextDateFlyerImg');
if (nextDateFlyerImg) {
    nextDateFlyerImg.src = getNextDateFlyer();
}

// MCs, Crews y Zonas pre-cargados en JavaScript (todos en 0 PTS)
const defaultNewCards = [
    {
        id: 'card-notacore',
        aka: 'NOTACORE',
        crew: 'Valpo Under',
        city: 'Valparaíso',
        pts: 0,
        accent: '#00d856',
        image: 'logo.jpg'
    },
    {
        id: 'card-rojita',
        aka: 'ROJITA MC',
        crew: 'La Caverna',
        city: 'Valparaíso',
        pts: 0,
        accent: '#ff3b3b',
        image: 'logo.jpg'
    },
    {
        id: 'card-perro-pucho',
        aka: 'PERRO PUCHO',
        crew: 'La Vanguardia',
        city: 'San José del Carmen',
        pts: 0,
        accent: '#00a8ff',
        image: 'logo.jpg'
    },
    {
        id: 'card-g-meiker',
        aka: 'G MEIKER',
        crew: 'Under Chile',
        city: 'Santiago',
        pts: 0,
        accent: '#b84dff',
        image: 'logo.jpg'
    },
    {
        id: 'card-abadon',
        aka: 'ABADON',
        crew: 'DSK Crew',
        city: 'Valparaíso',
        pts: 0,
        accent: '#00f0d8',
        image: 'logo.jpg'
    }
];

const defaultPodiumRound = {
    roundName: 'Fecha 1',
    firstId: '',
    secondId: '',
    thirdId: ''
};

function getPodiumRoundData() {
    if (memoryPodiumFallback) {
        return { ...memoryPodiumFallback };
    }
    const raw = safeGetItem(STORAGE_PODIUM_ROUND);
    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                memoryPodiumFallback = { ...defaultPodiumRound, ...parsed };
                return { ...memoryPodiumFallback };
            }
        } catch (err) {}
    }
    memoryPodiumFallback = { ...defaultPodiumRound };
    return { ...defaultPodiumRound };
}

function savePodiumRoundData(roundObj) {
    memoryPodiumFallback = { ...defaultPodiumRound, ...roundObj };
    safeSetItem(STORAGE_PODIUM_ROUND, JSON.stringify(memoryPodiumFallback));
}

function getDatesHistoryData() {
    if (Array.isArray(memoryDatesHistoryFallback)) {
        return [...memoryDatesHistoryFallback];
    }
    const raw = safeGetItem(STORAGE_DATES_HISTORY);
    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                memoryDatesHistoryFallback = [...parsed];
                return [...parsed];
            }
        } catch (err) {}
    }
    memoryDatesHistoryFallback = [];
    return [];
}

function saveDatesHistoryData(list) {
    memoryDatesHistoryFallback = [...list];
    safeSetItem(STORAGE_DATES_HISTORY, JSON.stringify(list));
}

function upsertDateInHistory(roundObj, roster) {
    const roundName = (roundObj.roundName || 'Fecha 1').trim() || 'Fecha 1';
    const history = getDatesHistoryData();

    const entry = {
        id: `fecha-${roundName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        roundName,
        firstId: roundObj.firstId || '',
        secondId: roundObj.secondId || '',
        thirdId: roundObj.thirdId || '',
        firstMc: roster.find((m) => m.id === roundObj.firstId) || null,
        secondMc: roster.find((m) => m.id === roundObj.secondId) || null,
        thirdMc: roster.find((m) => m.id === roundObj.thirdId) || null,
        updatedAt: Date.now()
    };

    const existingIdx = history.findIndex(
        (item) => item.roundName.trim().toLowerCase() === roundName.toLowerCase()
    );

    if (existingIdx >= 0) {
        history[existingIdx] = entry;
    } else {
        history.push(entry);
    }

    saveDatesHistoryData(history);
}

function cleanFileNameToAka(fileName) {
    if (!fileName) return '';
    return fileName
        .replace(/\.[^/.]+$/, '')
        .replace(/^carta[\s_-]*/i, '')
        .replace(/[_-]+/g, ' ')
        .trim();
}

function extractAkaFromCard(card, index) {
    if (card.aka && card.aka.trim() && !/^mc\s*\d+$/i.test(card.aka.trim())) {
        return card.aka.trim();
    }
    if (card.fileName) {
        const cleaned = cleanFileNameToAka(card.fileName);
        if (cleaned) return cleaned;
    }
    if (card.aka && card.aka.trim()) {
        return card.aka.trim();
    }
    return `MC ${index + 1}`;
}

function enrichCardWithProfileData(card, index) {
    const profiles = getAllProfiles();
    const detectedAka = extractAkaFromCard(card, index);

    const matchedProfile = profiles.find((p) => {
        const pAka = (p.aka || '').trim().toLowerCase();
        const pCrew = (p.crew || '').trim().toLowerCase();
        const targetAka = detectedAka.toLowerCase();
        const targetCrew = (card.crew || '').trim().toLowerCase();
        return (pAka && pAka === targetAka) || (targetCrew && pCrew && pCrew === targetCrew);
    });

    const resolvedAka = (matchedProfile && matchedProfile.aka && /^mc\s*\d+$/i.test(detectedAka))
        ? matchedProfile.aka.trim()
        : detectedAka;

    const resolvedCrew = (card.crew && card.crew.trim() && card.crew.trim() !== 'Sin Crew')
        ? card.crew.trim()
        : ((matchedProfile && matchedProfile.crew) || 'Sin Crew');

    const resolvedCity = (card.city && card.city.trim())
        ? card.city.trim()
        : ((matchedProfile && matchedProfile.city) || 'Valparaíso');

    return {
        ...card,
        aka: resolvedAka,
        crew: resolvedCrew,
        city: resolvedCity,
        pts: typeof card.pts === 'number' ? card.pts : 0
    };
}

function getCardsDataSync() {
    if (Array.isArray(memoryCardsFallback) && memoryCardsFallback.length > 0) {
        return [...memoryCardsFallback];
    }
    const raw = safeGetItem(STORAGE_CARDS_LIST);
    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                memoryCardsFallback = [...parsed];
                return [...parsed];
            }
        } catch (err) {}
    }
    memoryCardsFallback = [...defaultNewCards];
    safeSetItem(STORAGE_CARDS_LIST, JSON.stringify(defaultNewCards));
    return [...defaultNewCards];
}

function saveCardsData(cards) {
    memoryCardsFallback = [...cards];
    writeCardsToIdb(cards);
    safeSetItem(STORAGE_CARDS_LIST, JSON.stringify(cards));
}

function compressImageFile(file, maxW, maxH, quality, callback) {
    const reader = new FileReader();
    reader.onload = (ev) => {
        const rawDataUrl = ev.target.result;
        const img = new Image();
        img.onload = () => {
            let width = img.width;
            let height = img.height;

            if (width > maxW || height > maxH) {
                const ratio = Math.min(maxW / width, maxH / height);
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            const compressedJpeg = canvas.toDataURL('image/jpeg', quality);
            callback(compressedJpeg || rawDataUrl);
        };
        img.onerror = () => callback(rawDataUrl);
        img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
}

// Podio y Tabla (tabla.html)
const podiumGrid = document.getElementById('podiumGrid');
const podiumHeadingTitle = document.getElementById('podiumHeadingTitle');
const standingsTableBody = document.getElementById('standingsTableBody');

function renderStandingsView(sourceCards) {
    const enrichedRoster = sourceCards
        .map((mc, idx) => enrichCardWithProfileData(mc, idx))
        .sort((a, b) => (b.pts || 0) - (a.pts || 0));

    const podiumConfig = getPodiumRoundData();
    const roundLabel = (podiumConfig.roundName || 'Fecha 1').trim() || 'Fecha 1';

    if (podiumHeadingTitle) {
        podiumHeadingTitle.textContent = `PODIO DE LA CAVERNA · ${roundLabel.toUpperCase()}`;
    }

    if (podiumGrid) {
        const medals = ['🥇 1° LUGAR', '🥈 2° LUGAR', '🥉 3° LUGAR'];
        const chosenIds = [
            podiumConfig.firstId || '',
            podiumConfig.secondId || '',
            podiumConfig.thirdId || ''
        ];

        podiumGrid.innerHTML = medals.map((medalLabel, i) => {
            const selectedMc = chosenIds[i]
                ? enrichedRoster.find((item) => item.id === chosenIds[i])
                : null;

            if (!selectedMc) {
                return `
                    <div class="podium-card rank-${i + 1}">
                        <span class="podium-place">${medalLabel}</span>
                        <div class="podium-tbd-badge">?</div>
                        <div class="podium-graffiti-tbd">PRÓXIMAMENTE</div>
                        <div class="podium-pts">${roundLabel} · Por definir</div>
                    </div>
                `;
            }

            return `
                <div class="podium-card rank-${i + 1}">
                    <span class="podium-place">${medalLabel}</span>
                    <img src="${selectedMc.image || 'logo.jpg'}" alt="${selectedMc.aka}" class="podium-avatar">
                    <div class="podium-aka">${selectedMc.aka}</div>
                    <div class="podium-pts">${roundLabel} · ${selectedMc.crew} · ${selectedMc.city}</div>
                </div>
            `;
        }).join('');
    }

    if (standingsTableBody) {
        standingsTableBody.innerHTML = enrichedRoster.map((mc) => `
            <tr>
                <td>
                    <div class="card-fragment-box" style="--card-accent: ${mc.accent || '#8cff00'};">
                        <img src="${mc.image || 'logo.jpg'}" alt="Fragmento de ${mc.aka}">
                    </div>
                </td>
                <td><strong>${mc.aka}</strong></td>
                <td>${mc.crew}</td>
                <td>${mc.city}</td>
                <td><strong style="color: var(--neon-green);">${mc.pts}</strong></td>
            </tr>
        `).join('');
    }
}

// Apartado Administrador (fechas.html#admin-panel)
const devFlyerStudio = document.getElementById('devFlyerStudio');
const devFlyerForm = document.getElementById('devFlyerForm');
const devFlyerImageInput = document.getElementById('devFlyerImageInput');
const devFlyerImgPreview = document.getElementById('devFlyerImgPreview');

const devCardStudio = document.getElementById('devCardStudio');
const devCardForm = document.getElementById('devCardForm');
const devCardId = document.getElementById('devCardId');
const devCardImageInput = document.getElementById('devCardImageInput');
const devCardColor = document.getElementById('devCardColor');
const devCardImgPreview = document.getElementById('devCardImgPreview');
const devPreviewFrame = document.getElementById('devPreviewFrame');
const saveDevCardBtn = document.getElementById('saveDevCardBtn');
const resetDevFormBtn = document.getElementById('resetDevFormBtn');
const deleteDevCardBtn = document.getElementById('deleteDevCardBtn');

const devTableStudio = document.getElementById('devTableStudio');
const devPointsEditorList = document.getElementById('devPointsEditorList');
const podiumRoundInput = document.getElementById('podiumRoundInput');
const podiumFirstSelect = document.getElementById('podiumFirstSelect');
const podiumSecondSelect = document.getElementById('podiumSecondSelect');
const podiumThirdSelect = document.getElementById('podiumThirdSelect');
const savePodiumRoundBtn = document.getElementById('savePodiumRoundBtn');
const resetPodiumRoundBtn = document.getElementById('resetPodiumRoundBtn');

let uploadedFlyerImage = null;
let uploadedDevCardImage = null;
let uploadedDevCardFileName = '';
let currentEditingImage = 'logo.jpg';

function syncPreviewColor() {
    if (!devPreviewFrame || !devCardColor) return;
    const chosen = devCardColor.value || '#00d856';
    devPreviewFrame.style.borderColor = chosen;
    devPreviewFrame.style.boxShadow = `0 0 18px ${chosen}66`;
}

function clearDevCardForm() {
    if (!devCardForm) return;
    devCardId.value = '';
    devCardColor.value = '#00d856';
    uploadedDevCardImage = null;
    uploadedDevCardFileName = '';
    currentEditingImage = 'logo.jpg';
    devCardImgPreview.src = 'logo.jpg';
    if (devCardImageInput) devCardImageInput.value = '';
    syncPreviewColor();
    deleteDevCardBtn.classList.add('hidden');
}

function renderAdminEditor(sourceCards) {
    if (!isDeveloper) {
        if (devFlyerStudio) devFlyerStudio.remove();
        if (devCardStudio) devCardStudio.remove();
        if (devTableStudio) devTableStudio.remove();
        return;
    }

    if (devFlyerStudio) {
        devFlyerStudio.classList.remove('hidden');
        if (devFlyerImgPreview) {
            devFlyerImgPreview.src = uploadedFlyerImage || getNextDateFlyer();
        }
    }
    if (devCardStudio) devCardStudio.classList.remove('hidden');
    if (devTableStudio) devTableStudio.classList.remove('hidden');

    const enrichedRoster = sourceCards
        .map((mc, idx) => enrichCardWithProfileData(mc, idx))
        .sort((a, b) => (b.pts || 0) - (a.pts || 0));

    const podiumConfig = getPodiumRoundData();
    const roundLabel = (podiumConfig.roundName || 'Fecha 1').trim() || 'Fecha 1';

    if (podiumRoundInput) {
        podiumRoundInput.value = roundLabel;
    }

    const optionsHtml = `<option value="">-- Próximamente (?) --</option>` + enrichedRoster
        .map((mc) => `<option value="${mc.id}">${mc.aka} (${mc.crew})</option>`)
        .join('');

    if (podiumFirstSelect) {
        podiumFirstSelect.innerHTML = optionsHtml;
        podiumFirstSelect.value = podiumConfig.firstId || '';
    }
    if (podiumSecondSelect) {
        podiumSecondSelect.innerHTML = optionsHtml;
        podiumSecondSelect.value = podiumConfig.secondId || '';
    }
    if (podiumThirdSelect) {
        podiumThirdSelect.innerHTML = optionsHtml;
        podiumThirdSelect.value = podiumConfig.thirdId || '';
    }

    if (devPointsEditorList) {
        devPointsEditorList.innerHTML = enrichedRoster.map((mc) => `
            <div class="dev-point-item">
                <div class="dev-point-header">
                    <div class="card-fragment-box mini" style="--card-accent: ${mc.accent || '#8cff00'};">
                        <img src="${mc.image || 'logo.jpg'}" alt="${mc.aka}">
                    </div>
                    <span>${mc.aka}</span>
                </div>
                <div class="dev-point-fields">
                    <input type="text" id="aka-${mc.id}" value="${mc.aka}" placeholder="MC / AKA">
                    <input type="text" id="crew-${mc.id}" value="${mc.crew}" placeholder="Crew">
                    <input type="text" id="city-${mc.id}" value="${mc.city}" placeholder="Zona">
                    <input type="number" id="pts-${mc.id}" min="0" value="${mc.pts}" placeholder="PTS">
                </div>
                <div class="dev-point-controls">
                    <button type="button" class="btn-secondary btn-mini" data-save-row-id="${mc.id}">Guardar Fila</button>
                    <button type="button" class="btn-logout" data-edit-card-id="${mc.id}">Editar Carta</button>
                </div>
            </div>
        `).join('');

        devPointsEditorList.querySelectorAll('[data-save-row-id]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetId = btn.dataset.saveRowId;
                const akaEl = document.getElementById(`aka-${targetId}`);
                const crewEl = document.getElementById(`crew-${targetId}`);
                const cityEl = document.getElementById(`city-${targetId}`);
                const ptsEl = document.getElementById(`pts-${targetId}`);
                if (!akaEl || !crewEl || !cityEl || !ptsEl) return;

                const newAka = akaEl.value.trim() || 'MC';
                const newCrew = crewEl.value.trim() || 'Sin Crew';
                const newCity = cityEl.value.trim() || 'Valparaíso';
                const newPts = Math.max(0, Number(ptsEl.value) || 0);

                const allCurrent = getCardsDataSync();
                const updatedCards = allCurrent.map((item) =>
                    item.id === targetId
                        ? { ...item, aka: newAka, crew: newCrew, city: newCity, pts: newPts }
                        : item
                );
                saveCardsData(updatedCards);
                renderAdminEditor(updatedCards);
            });
        });

        devPointsEditorList.querySelectorAll('[data-edit-card-id]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const allCurrent = getCardsDataSync();
                const target = allCurrent.find((c) => c.id === btn.dataset.editCardId);
                if (!target || !devCardStudio) return;

                devCardId.value = target.id;
                devCardColor.value = target.accent || '#00d856';
                uploadedDevCardImage = null;
                uploadedDevCardFileName = target.fileName || '';
                currentEditingImage = target.image || 'logo.jpg';
                devCardImgPreview.src = currentEditingImage;
                if (devCardImageInput) devCardImageInput.value = '';
                syncPreviewColor();
                deleteDevCardBtn.classList.remove('hidden');
                devCardStudio.scrollIntoView({ behavior: 'smooth' });
            });
        });
    }
}

if (devFlyerForm && isDeveloper) {
    if (devFlyerImageInput) {
        devFlyerImageInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            compressImageFile(file, 1200, 800, 0.85, (processedUrl) => {
                uploadedFlyerImage = processedUrl;
                if (devFlyerImgPreview) {
                    devFlyerImgPreview.src = uploadedFlyerImage;
                }
            });
        });
    }

    devFlyerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const chosenFlyer = uploadedFlyerImage || getNextDateFlyer();
        saveNextDateFlyer(chosenFlyer);
        window.location.href = 'proxima-fecha.html';
    });
}

if (savePodiumRoundBtn && isDeveloper) {
    savePodiumRoundBtn.addEventListener('click', () => {
        const roster = getCardsDataSync().map((mc, idx) => enrichCardWithProfileData(mc, idx));
        const updatedRound = {
            roundName: (podiumRoundInput && podiumRoundInput.value.trim()) || 'Fecha 1',
            firstId: (podiumFirstSelect && podiumFirstSelect.value) || '',
            secondId: (podiumSecondSelect && podiumSecondSelect.value) || '',
            thirdId: (podiumThirdSelect && podiumThirdSelect.value) || ''
        };
        savePodiumRoundData(updatedRound);
        upsertDateInHistory(updatedRound, roster);
        renderAdminEditor(getCardsDataSync());
        renderDatesHistorySection();
        renderStandingsView(getCardsDataSync());
    });
}

if (resetPodiumRoundBtn && isDeveloper) {
    resetPodiumRoundBtn.addEventListener('click', () => {
        const roster = getCardsDataSync().map((mc, idx) => enrichCardWithProfileData(mc, idx));
        const currentRoundName = (podiumRoundInput && podiumRoundInput.value.trim()) || 'Fecha 1';
        const resetRound = {
            roundName: currentRoundName,
            firstId: '',
            secondId: '',
            thirdId: ''
        };
        savePodiumRoundData(resetRound);
        upsertDateInHistory(resetRound, roster);
        renderAdminEditor(getCardsDataSync());
        renderDatesHistorySection();
        renderStandingsView(getCardsDataSync());
    });
}

if (devCardForm && isDeveloper) {
    syncPreviewColor();

    if (devCardColor) {
        devCardColor.addEventListener('change', syncPreviewColor);
    }

    if (devCardImageInput) {
        devCardImageInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            uploadedDevCardFileName = file.name || '';
            compressImageFile(file, 820, 1100, 0.84, (processedUrl) => {
                uploadedDevCardImage = processedUrl;
                devCardImgPreview.src = uploadedDevCardImage;
            });
        });
    }

    if (resetDevFormBtn) {
        resetDevFormBtn.addEventListener('click', clearDevCardForm);
    }

    if (deleteDevCardBtn) {
        deleteDevCardBtn.addEventListener('click', () => {
            const idToDelete = devCardId.value;
            if (!idToDelete) return;
            const updated = getCardsDataSync().filter((c) => c.id !== idToDelete);
            saveCardsData(updated);
            clearDevCardForm();
            renderAdminEditor(updated);
        });
    }

    devCardForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const cards = getCardsDataSync();
        const existingId = devCardId.value;
        const finalImage = uploadedDevCardImage || currentEditingImage || 'logo.jpg';
        const existingCard = existingId ? cards.find((c) => c.id === existingId) : null;
        const cardNumber = existingId
            ? cards.findIndex((c) => c.id === existingId) + 1
            : cards.length + 1;

        const derivedFromFile = cleanFileNameToAka(uploadedDevCardFileName);
        const finalAka = derivedFromFile || existingCard?.aka || `MC ${cardNumber}`;

        const cardObj = {
            id: existingId || `card-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            aka: finalAka,
            crew: existingCard?.crew || 'Sin Crew',
            city: existingCard?.city || 'Valparaíso',
            pts: typeof existingCard?.pts === 'number' ? existingCard.pts : 0,
            accent: devCardColor.value || '#00d856',
            image: finalImage,
            fileName: uploadedDevCardFileName || existingCard?.fileName || ''
        };

        if (existingId) {
            const idx = cards.findIndex((c) => c.id === existingId);
            if (idx >= 0) {
                cards[idx] = cardObj;
            } else {
                cards.push(cardObj);
            }
        } else {
            cards.push(cardObj);
        }

        saveCardsData(cards);
        renderAdminEditor(cards);
        clearDevCardForm();

        if (saveDevCardBtn) {
            const originalText = saveDevCardBtn.textContent;
            saveDevCardBtn.textContent = '✓ Guardado';
            setTimeout(() => {
                saveDevCardBtn.textContent = originalText;
            }, 1200);
        }
    });
}

// Apartado de Fechas (fechas.html)
const datesHistoryList = document.getElementById('datesHistoryList');

function renderDatesHistorySection() {
    if (!datesHistoryList || !isDeveloper) return;

    const history = getDatesHistoryData();

    if (!history.length) {
        datesHistoryList.innerHTML = `
            <div class="fecha-empty-msg">
                Aún no has guardado fechas en el historial. Elige la jornada (Fecha 1, Fecha 2, etc.) en el panel de abajo y haz clic en <strong>Guardar Podio Jornada</strong>.
            </div>
        `;
        return;
    }

    const medals = ['🥇 1° LUGAR', '🥈 2° LUGAR', '🥉 3° LUGAR'];

    datesHistoryList.innerHTML = history.map((entry, hIdx) => {
        const slots = [entry.firstMc, entry.secondMc, entry.thirdMc];
        const slotsHtml = medals.map((label, sIdx) => {
            const mc = slots[sIdx];
            if (!mc) {
                return `
                    <div class="podium-card rank-${sIdx + 1}">
                        <span class="podium-place">${label}</span>
                        <div class="podium-tbd-badge">?</div>
                        <div class="podium-graffiti-tbd">PRÓXIMAMENTE</div>
                        <div class="podium-pts">${entry.roundName}</div>
                    </div>
                `;
            }
            return `
                <div class="podium-card rank-${sIdx + 1}">
                    <span class="podium-place">${label}</span>
                    <img src="${mc.image || 'logo.jpg'}" alt="${mc.aka}" class="podium-avatar">
                    <div class="podium-aka">${mc.aka}</div>
                    <div class="podium-pts">${mc.crew || 'Sin Crew'} · ${mc.city || 'Valparaíso'}</div>
                </div>
            `;
        }).join('');

        return `
            <article class="fecha-history-card">
                <div class="fecha-history-header">
                    <h2 class="fecha-history-title">${entry.roundName.toUpperCase()}</h2>
                    <div class="fecha-history-actions">
                        <button type="button" class="btn-secondary btn-mini" data-load-fecha="${hIdx}">Mostrar en Podio</button>
                        <button type="button" class="btn-logout" data-del-fecha="${hIdx}">Eliminar</button>
                    </div>
                </div>
                <div class="podium-grid">${slotsHtml}</div>
            </article>
        `;
    }).join('');

    datesHistoryList.querySelectorAll('[data-load-fecha]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const item = history[Number(btn.dataset.loadFecha)];
            if (!item) return;
            savePodiumRoundData({
                roundName: item.roundName,
                firstId: item.firstId || '',
                secondId: item.secondId || '',
                thirdId: item.thirdId || ''
            });
            window.location.href = 'tabla.html';
        });
    });

    datesHistoryList.querySelectorAll('[data-del-fecha]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.delFecha);
            const updated = history.filter((_, i) => i !== idx);
            saveDatesHistoryData(updated);
            renderDatesHistorySection();
        });
    });
}

// Sección de Cartas (cartas.html)
const cardsGrid = document.getElementById('cardsGrid');
const cardZoomModal = document.getElementById('cardZoomModal');
const zoomModalBox = document.getElementById('zoomModalBox');
const zoomModalImage = document.getElementById('zoomModalImage');
const closeZoomModalBtn = document.getElementById('closeZoomModalBtn');

function openZoomModal(imageSrc, accentColor) {
    if (!cardZoomModal || !zoomModalImage) return;
    zoomModalImage.src = imageSrc || 'logo.jpg';
    if (zoomModalBox) {
        zoomModalBox.style.setProperty('--card-accent', accentColor || '#8cff00');
    }
    cardZoomModal.classList.remove('hidden');
}

function closeZoomModal() {
    if (!cardZoomModal) return;
    cardZoomModal.classList.add('hidden');
}

if (closeZoomModalBtn) {
    closeZoomModalBtn.addEventListener('click', closeZoomModal);
}

if (cardZoomModal) {
    cardZoomModal.addEventListener('click', (e) => {
        if (e.target === cardZoomModal) {
            closeZoomModal();
        }
    });
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeZoomModal();
    }
});

function renderCardsGridFromArray(cards) {
    if (!cardsGrid) return;

    cardsGrid.innerHTML = cards.map((mc, idx) => {
        const accent = mc.accent || '#00d856';
        const imgSrc = mc.image || 'logo.jpg';
        const labelAka = extractAkaFromCard(mc, idx);
        return `
            <div class="mc-card-tile">
                <button type="button" class="mc-card-art-only" style="--card-accent: ${accent};" data-zoom-index="${idx}" title="Ver carta en grande">
                    <img src="${imgSrc}" alt="${labelAka}">
                </button>
            </div>
        `;
    }).join('');

    cardsGrid.querySelectorAll('.mc-card-art-only').forEach((btn) => {
        btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.zoomIndex);
            const selected = cards[idx];
            if (selected) {
                openZoomModal(selected.image || 'logo.jpg', selected.accent || '#8cff00');
            }
        });
    });
}

async function initPage() {
    const idbCards = await readCardsFromIdb();
    const initialCards = idbCards || getCardsDataSync();
    memoryCardsFallback = [...initialCards];
    if (idbCards) {
        safeSetItem(STORAGE_CARDS_LIST, JSON.stringify(initialCards));
    }

    if (podiumGrid || standingsTableBody) {
        renderStandingsView(initialCards);
    }

    if (devFlyerStudio || devCardStudio || devTableStudio) {
        renderAdminEditor(initialCards);
    }

    if (datesHistoryList) {
        renderDatesHistorySection();
    }

    if (cardsGrid) {
        renderCardsGridFromArray(initialCards);
    }
}

initPage();