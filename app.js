/* ==========================================================================
   SHIELDPASS APP CONTROLLER (JAVASCRIPT)
   ========================================================================== */

// --- DATA: WORDLISTS AND BLACKLIST ---

// A short list of the 50 most common/weak passwords for quick offline blacklist checking
const PASSWORD_BLACKLIST = new Set([
    '123456', 'password', '123456789', '12345678', '12345', '1234567', 'qwerty', 
    '1234567890', '111111', '123123', '1234567890', '123321', 'password123', 
    'monkey', 'football', 'admin', 'admin123', 'welcome', 'letmein123', 'letmein',
    'pass123', 'qwertyuiop', 'iloveyou', 'sunshine', 'princess', 'shadow', 'dragon',
    'computer', 'system', 'security', 'killer', 'superman', 'batman', 'matrix',
    'hunter2', 'charlie', 'jessica', 'michael', 'thomas', 'jordan', 'username',
    'secret', 'access', 'default', 'passcode', '12345678', 'password1', '1234'
]);

// 120 curated memorable, clean, distinct English words for generating passphrases
const PASSPHRASE_WORDS = [
    'swift', 'silver', 'mountain', 'river', 'forest', 'crimson', 'canyon', 'falcon',
    'shield', 'sentry', 'castle', 'desert', 'shadow', 'aurora', 'beacon', 'breeze',
    'cobalt', 'cosmos', 'cradle', 'crystal', 'deluge', 'dragon', 'dune', 'eagle',
    'emerald', 'ember', 'enclave', 'fable', 'fathom', 'flame', 'glacier', 'gleam',
    'granite', 'haven', 'helix', 'hollow', 'iceberg', 'indigo', 'island', 'ivory',
    'jaguar', 'jungle', 'lagoon', 'lantern', 'legacy', 'lunar', 'magnet', 'marble',
    'meadow', 'meteor', 'mirage', 'monarch', 'nebula', 'oasis', 'obsidian', 'ocean',
    'octopus', 'orchid', 'panther', 'pebble', 'phantom', 'pinnacle', 'glare', 'pulse',
    'pyramid', 'quarry', 'radar', 'rainbow', 'ravine', 'relic', 'ridge', 'ripple',
    'safari', 'sapphire', 'scarlet', 'shiver', 'siren', 'skyline', 'solace', 'summit',
    'tundra', 'valley', 'vortex', 'whisper', 'wildfire', 'zenith', 'blizzard', 'cinder',
    'comet', 'cyclone', 'geyser', 'horizon', 'journey', 'monsoon', 'nexus', 'oasis',
    'omega', 'orbit', 'origin', 'passage', 'portal', 'quasar', 'sanctuary', 'season',
    'serenade', 'spectrum', 'sphere', 'spire', 'storm', 'sunburst', 'tempest', 'tide',
    'timber', 'torrent', 'twilight', 'universe', 'velocity', 'volcano', 'voyage', 'wave'
];

// --- DOM ELEMENTS ---
const passwordInput = document.getElementById('passwordInput');
const toggleVisibility = document.getElementById('toggleVisibility');
const eyeOffIcon = toggleVisibility.querySelector('.eye-off-icon');
const eyeOnIcon = toggleVisibility.querySelector('.eye-on-icon');
const clearInput = document.getElementById('clearInput');

const gaugeSegments = [
    document.getElementById('seg-1'),
    document.getElementById('seg-2'),
    document.getElementById('seg-3'),
    document.getElementById('seg-4'),
    document.getElementById('seg-5')
];
const strengthVerdict = document.getElementById('strengthVerdict');
const strengthPercentage = document.getElementById('strengthPercentage');
const verdictTip = document.getElementById('verdictTip');

// Checklists
const critLength = document.getElementById('crit-length');
const critLower = document.getElementById('crit-lower');
const critUpper = document.getElementById('crit-upper');
const critNumber = document.getElementById('crit-number');
const critSymbol = document.getElementById('crit-symbol');
const critCommon = document.getElementById('crit-common');

// Insights
const entropyValue = document.getElementById('entropyValue');
const entropyLevel = document.getElementById('entropyLevel');
const breachBox = document.getElementById('breachBox');
const breachStatus = document.getElementById('breachStatus');
const breachFeedback = document.getElementById('breachFeedback');

const timeConsumer = document.getElementById('timeConsumer');
const timeBotnet = document.getElementById('timeBotnet');
const timeSupercomputer = document.getElementById('timeSupercomputer');

// Generator
const modePasswordBtn = document.getElementById('modePassword');
const modePassphraseBtn = document.getElementById('modePassphrase');
const generatedOutput = document.getElementById('generatedOutput');
const regenBtn = document.getElementById('regenBtn');
const copyBtn = document.getElementById('copyBtn');
const lengthRange = document.getElementById('lengthRange');
const lengthLabel = document.getElementById('lengthLabel');
const passwordOptions = document.getElementById('passwordOptions');
const passphraseOptions = document.getElementById('passphraseOptions');

// Generator settings
const genUpper = document.getElementById('genUpper');
const genLower = document.getElementById('genLower');
const genNumber = document.getElementById('genNumber');
const genSymbol = document.getElementById('genSymbol');
const phraseSeparator = document.getElementById('phraseSeparator');
const genCapitalize = document.getElementById('genCapitalize');

// Theme toggle
const themeToggle = document.getElementById('themeToggle');

// Toast Container
const toastContainer = document.getElementById('toastContainer');

// State Variables
let currentGeneratorMode = 'password'; // 'password' or 'passphrase'
let breachDebounceTimeout = null;

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    // Set initial theme
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);

    // Initial generated password
    generateNewCredential();
    updateGeneratorControls();

    // Event listeners for input checker
    passwordInput.addEventListener('input', handlePasswordInput);
    toggleVisibility.addEventListener('click', togglePasswordVisibility);
    clearInput.addEventListener('click', handleClearInput);

    // Event listeners for generator
    modePasswordBtn.addEventListener('click', () => setGeneratorMode('password'));
    modePassphraseBtn.addEventListener('click', () => setGeneratorMode('passphrase'));
    lengthRange.addEventListener('input', handleLengthSliderInput);
    regenBtn.addEventListener('click', generateNewCredential);
    copyBtn.addEventListener('click', copyGeneratedCredential);

    // Regenerate password on options change
    [genUpper, genLower, genNumber, genSymbol, phraseSeparator, genCapitalize].forEach(el => {
        el.addEventListener('change', generateNewCredential);
    });

    // Theme toggle listener
    themeToggle.addEventListener('click', handleThemeToggle);

    // Sync input checker states
    handlePasswordInput();
});

// --- TOAST NOTIFICATIONS ---
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconSvg = '';
    if (type === 'success') {
        iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
    } else if (type === 'error') {
        iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
    } else {
        iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }

    toast.innerHTML = `${iconSvg}<span>${message}</span>`;
    toastContainer.appendChild(toast);

    // Remove toast after animation completes
    setTimeout(() => {
        toast.remove();
    }, 3300);
}

// --- THEME MANAGEMENT ---
function handleThemeToggle() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    showToast(`Switched to ${newTheme === 'dark' ? 'Dark' : 'Light'} Mode`, 'info');
}

// --- PASSWORD CHECKER LOGIC ---

function togglePasswordVisibility() {
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeOffIcon.classList.add('hidden');
        eyeOnIcon.classList.remove('hidden');
        toggleVisibility.title = "Hide password";
    } else {
        passwordInput.type = 'password';
        eyeOffIcon.classList.remove('hidden');
        eyeOnIcon.classList.add('hidden');
        toggleVisibility.title = "Show password";
    }
}

function handleClearInput() {
    passwordInput.value = '';
    handlePasswordInput();
    passwordInput.focus();
}

function handlePasswordInput() {
    const value = passwordInput.value;

    // Show/hide clear button
    if (value.length > 0) {
        clearInput.classList.remove('hidden');
    } else {
        clearInput.classList.add('hidden');
    }

    // Evaluate Criteria
    const hasLower = /[a-z]/.test(value);
    const hasUpper = /[A-Z]/.test(value);
    const hasNumber = /[0-9]/.test(value);
    const hasSymbol = /[^a-zA-Z0-9]/.test(value);
    const hasMinLength = value.length >= 12;
    const isCommon = PASSWORD_BLACKLIST.has(value.toLowerCase());

    // Update criteria UI classes
    updateCriterionUI(critLength, hasMinLength && value.length > 0, value.length > 0);
    updateCriterionUI(critLower, hasLower, value.length > 0);
    updateCriterionUI(critUpper, hasUpper, value.length > 0);
    updateCriterionUI(critNumber, hasNumber, value.length > 0);
    updateCriterionUI(critSymbol, hasSymbol, value.length > 0);
    
    // For common blacklist, it's a pass if the input is NOT common
    // Only show failure if there's actually a value typed
    const blacklistFailed = isCommon && value.length > 0;
    updateCriterionUI(critCommon, !blacklistFailed, value.length > 0);

    // Calculate score (0-5 scale)
    let score = 0;
    if (value.length > 0) {
        if (value.length >= 8) score += 1;
        if (value.length >= 12) score += 1;
        if (hasLower && hasUpper) score += 1;
        if (hasNumber) score += 1;
        if (hasSymbol) score += 1;

        // Severe penalty for weak/common passwords
        if (isCommon || value.length < 6) {
            score = Math.min(score, 1);
        }
    }

    // Update gauge segment UI
    updateGaugeUI(score, value.length > 0);

    // Perform HIBP check (debounced)
    if (value.length > 0) {
        breachStatus.textContent = 'Searching...';
        breachStatus.className = 'insight-value text-normal';
        breachFeedback.textContent = 'Contacting HIBP databases...';
        breachBox.className = 'insight-box';

        clearTimeout(breachDebounceTimeout);
        breachDebounceTimeout = setTimeout(() => {
            checkPasswordBreaches(value);
        }, 600);
    } else {
        clearTimeout(breachDebounceTimeout);
        breachStatus.textContent = 'Idle';
        breachStatus.className = 'insight-value text-normal';
        breachFeedback.textContent = 'Type to test security breaches';
        breachBox.className = 'insight-box';
    }

    // Calculate Entropy & Crack times
    calculateMetrics(value, hasLower, hasUpper, hasNumber, hasSymbol);
}

function updateCriterionUI(element, isPassed, hasValue) {
    if (!hasValue) {
        element.className = 'checklist-item';
    } else if (isPassed) {
        element.className = 'checklist-item pass';
    } else {
        element.className = 'checklist-item fail';
    }
}

function updateGaugeUI(score, hasValue) {
    // Reset all segments
    gaugeSegments.forEach(seg => {
        seg.style.backgroundColor = 'var(--color-empty)';
    });

    if (!hasValue) {
        strengthVerdict.textContent = 'Empty';
        strengthVerdict.style.color = 'var(--text-muted)';
        strengthPercentage.textContent = '0%';
        verdictTip.textContent = 'Enter a password to receive custom cryptographic feedback.';
        return;
    }

    const percentage = score * 20;
    strengthPercentage.textContent = `${percentage}%`;

    let activeColor = '';
    let verdictStr = '';
    let tipStr = '';

    switch (score) {
        case 1:
            activeColor = 'var(--color-weak)';
            verdictStr = 'Very Weak';
            tipStr = 'Extremely unsafe password. It can be cracked almost instantly with basic brute-forcing.';
            break;
        case 2:
            activeColor = 'var(--color-fair)';
            verdictStr = 'Weak';
            tipStr = 'Inadequate strength. Add symbols, numbers, and increase length to improve security.';
            break;
        case 3:
            activeColor = 'var(--color-good)';
            verdictStr = 'Fair';
            tipStr = 'Decent complexity. However, it lacks ideal length or character diversity for long-term safety.';
            break;
        case 4:
            activeColor = 'var(--color-strong)';
            verdictStr = 'Strong';
            tipStr = 'Great security! Highly complex. Suitable for personal accounts and general security needs.';
            break;
        case 5:
            activeColor = 'var(--color-secure)';
            verdictStr = 'Extremely Secure';
            tipStr = 'Cryptographically robust! Meets top-tier standards. Ideal for vaults and admin systems.';
            break;
        default:
            activeColor = 'var(--color-weak)';
            verdictStr = 'Very Weak';
            tipStr = 'Too short to offer any meaningful defense against cryptanalysis.';
            break;
    }

    strengthVerdict.textContent = verdictStr;
    strengthVerdict.style.color = activeColor;

    // Fill segments up to score
    for (let i = 0; i < score; i++) {
        gaugeSegments[i].style.backgroundColor = activeColor;
    }

    verdictTip.textContent = tipStr;
}

// --- HAVE I BEEN PWNED API CHECKER (k-Anonymity) ---

// Custom helper to hash string to SHA-1 using Web Crypto API
async function sha1Hex(str) {
    const buffer = new TextEncoder().encode(str);
    const hashBuffer = await window.crypto.subtle.digest('SHA-1', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

async function checkPasswordBreaches(password) {
    try {
        const fullHash = await sha1Hex(password);
        const prefix = fullHash.substring(0, 5);
        const suffix = fullHash.substring(5);

        // Fetch using k-anonymity (we only send 5 characters)
        const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
        
        if (!response.ok) {
            throw new Error('Could not connect to the HIBP API.');
        }

        const data = await response.text();
        const lines = data.split('\n');
        
        let matchCount = 0;
        for (let line of lines) {
            const [hashSuffix, count] = line.trim().split(':');
            if (hashSuffix === suffix) {
                matchCount = parseInt(count, 10);
                break;
            }
        }

        if (matchCount > 0) {
            breachStatus.textContent = 'Compromised';
            breachStatus.className = 'insight-value text-normal text-weak';
            breachFeedback.textContent = `Found ${matchCount.toLocaleString()} times in public data leaks. Do NOT use!`;
            breachBox.className = 'insight-box danger';
            
            // Add a red alert style class or variable
            breachStatus.style.color = 'var(--color-weak)';
        } else {
            breachStatus.textContent = 'Safe / Clean';
            breachStatus.className = 'insight-value text-normal text-secure';
            breachFeedback.textContent = 'Zero record matches in known databases.';
            breachBox.className = 'insight-box secure';
            
            breachStatus.style.color = 'var(--color-secure)';
        }
    } catch (error) {
        console.error('Breach checking error:', error);
        breachStatus.textContent = 'Error';
        breachStatus.className = 'insight-value text-normal';
        breachFeedback.textContent = 'Offline or blocked by browser.';
        breachBox.className = 'insight-box';
    }
}

// --- SHANNON ENTROPY & CRACK TIME CALCULATOR ---

function calculateMetrics(value, hasLower, hasUpper, hasNumber, hasSymbol) {
    if (!value) {
        entropyValue.textContent = '0';
        entropyLevel.textContent = 'N/A';
        timeConsumer.textContent = 'Instant';
        timeConsumer.className = 'crack-duration weak';
        timeBotnet.textContent = 'Instant';
        timeBotnet.className = 'crack-duration weak';
        timeSupercomputer.textContent = 'Instant';
        timeSupercomputer.className = 'crack-duration weak';
        return;
    }

    // Determine Pool Size (N)
    let poolSize = 0;
    if (hasLower) poolSize += 26;
    if (hasUpper) poolSize += 26;
    if (hasNumber) poolSize += 10;
    if (hasSymbol) poolSize += 33; // Standard symbols pool size

    if (poolSize === 0) poolSize = 1; // Fallback

    // Calculate Entropy: E = L * log2(N)
    const length = value.length;
    const entropy = length * Math.log2(poolSize);
    
    entropyValue.textContent = Math.round(entropy);

    // Update entropy level label
    if (entropy < 28) {
        entropyLevel.textContent = 'Extremely Low';
        entropyLevel.style.color = 'var(--color-weak)';
    } else if (entropy < 50) {
        entropyLevel.textContent = 'Low Strength';
        entropyLevel.style.color = 'var(--color-fair)';
    } else if (entropy < 70) {
        entropyLevel.textContent = 'Moderate Safety';
        entropyLevel.style.color = 'var(--color-good)';
    } else if (entropy < 100) {
        entropyLevel.textContent = 'Strong Entropy';
        entropyLevel.style.color = 'var(--color-strong)';
    } else {
        entropyLevel.textContent = 'Cryptographic Safe';
        entropyLevel.style.color = 'var(--color-secure)';
    }

    // Crack times: Total combinations = N^L = 2^Entropy
    const combinations = Math.pow(2, entropy);

    // Compute seconds to crack
    const speedConsumer = 1e10; // 10 Billion guesses/sec
    const speedBotnet = 1e13;   // 10 Trillion guesses/sec
    const speedSuper = 1e17;    // 100,000 Trillion guesses/sec

    const secConsumer = combinations / speedConsumer;
    const secBotnet = combinations / speedBotnet;
    const secSuper = combinations / speedSuper;

    timeConsumer.textContent = formatCrackTime(secConsumer);
    timeConsumer.className = `crack-duration ${secConsumer > 31536000 ? 'strong' : 'weak'}`;
    
    timeBotnet.textContent = formatCrackTime(secBotnet);
    timeBotnet.className = `crack-duration ${secBotnet > 31536000 ? 'strong' : 'weak'}`;
    
    timeSupercomputer.textContent = formatCrackTime(secSuper);
    timeSupercomputer.className = `crack-duration ${secSuper > 31536000 ? 'strong' : 'weak'}`;
}

function formatCrackTime(seconds) {
    if (seconds < 0.01) return 'Instant';
    if (seconds < 1) return '< 1 second';
    if (seconds < 60) return `${Math.round(seconds)} seconds`;
    
    const minutes = seconds / 60;
    if (minutes < 60) return `${Math.round(minutes)} minutes`;
    
    const hours = minutes / 60;
    if (hours < 24) return `${Math.round(hours)} hours`;
    
    const days = hours / 24;
    if (days < 30) return `${Math.round(days)} days`;
    
    const months = days / 30.437; // average month length
    if (months < 12) return `${Math.round(months)} months`;
    
    const years = months / 12;
    if (years < 1000) return `${Math.round(years).toLocaleString()} years`;
    
    const centuries = years / 100;
    if (centuries < 10000) return `${Math.round(centuries).toLocaleString()} centuries`;
    
    return 'Infinity / Universe Lifetime';
}

// --- SECURE GENERATOR LOGIC ---

function setGeneratorMode(mode) {
    currentGeneratorMode = mode;
    
    if (mode === 'password') {
        modePasswordBtn.classList.add('active');
        modePassphraseBtn.classList.remove('active');
        
        passwordOptions.classList.remove('hidden');
        passphraseOptions.classList.add('hidden');
        
        // Update slider ranges for password
        lengthRange.min = 8;
        lengthRange.max = 64;
        lengthRange.value = 16;
    } else {
        modePasswordBtn.classList.remove('active');
        modePassphraseBtn.classList.add('active');
        
        passwordOptions.classList.add('hidden');
        passphraseOptions.classList.remove('hidden');
        
        // Update slider ranges for passphrase (measured in words)
        lengthRange.min = 3;
        lengthRange.max = 10;
        lengthRange.value = 5;
    }
    
    updateGeneratorControls();
    generateNewCredential();
}

function handleLengthSliderInput() {
    updateGeneratorControls();
    generateNewCredential();
}

function updateGeneratorControls() {
    const val = lengthRange.value;
    if (currentGeneratorMode === 'password') {
        lengthLabel.textContent = `Length: ${val} characters`;
    } else {
        lengthLabel.textContent = `Words: ${val} items`;
    }
}

function generateNewCredential() {
    let credential = '';
    const length = parseInt(lengthRange.value, 10);

    if (currentGeneratorMode === 'password') {
        // Collect active character sets
        let charPool = '';
        if (genLower.checked) charPool += 'abcdefghijklmnopqrstuvwxyz';
        if (genUpper.checked) charPool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (genNumber.checked) charPool += '0123456789';
        if (genSymbol.checked) charPool += '!@#$%^&*()_+-=[]{}|;:\',./<>?';

        if (!charPool) {
            generatedOutput.textContent = 'Select at least one set';
            generatedOutput.style.color = 'var(--text-muted)';
            return;
        }

        // Cryptographically secure generation
        const array = new Uint32Array(length);
        window.crypto.getRandomValues(array);
        
        for (let i = 0; i < length; i++) {
            const index = array[i] % charPool.length;
            credential += charPool.charAt(index);
        }
    } else {
        // Passphrase mode
        const array = new Uint32Array(length);
        window.crypto.getRandomValues(array);

        const separator = phraseSeparator.value;
        const shouldCapitalize = genCapitalize.checked;

        const words = [];
        for (let i = 0; i < length; i++) {
            const index = array[i] % PASSPHRASE_WORDS.length;
            let word = PASSPHRASE_WORDS[index];
            if (shouldCapitalize) {
                word = word.charAt(0).toUpperCase() + word.slice(1);
            }
            words.push(word);
        }
        credential = words.join(separator);
    }

    generatedOutput.textContent = credential;
    generatedOutput.style.color = 'var(--text-primary)';
}

function copyGeneratedCredential() {
    const text = generatedOutput.textContent;
    if (text === 'Select at least one set' || text === 'Click Generate') {
        return;
    }

    navigator.clipboard.writeText(text).then(() => {
        showToast('Password copied to clipboard!', 'success');
    }).catch(err => {
        console.error('Failed to copy: ', err);
        showToast('Failed to copy password.', 'error');
    });
}
