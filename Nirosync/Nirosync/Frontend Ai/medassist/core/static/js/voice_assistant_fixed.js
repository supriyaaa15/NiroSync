/**
 * NiroSync AI — Voice Assistant JS (Production-Ready v3)
 *
 * Features:
 *  1. TTS strips ALL emojis before speaking
 *  2. "NiroSync AI" pronounced correctly per language
 *  3. Emergency → "book appointment?" → YES → redirect /book-appointment
 *  4. Time-based greeting (Morning/Afternoon/Evening)
 *  5. Redirect handling from backend { redirect: "/book-appointment" }
 *  6. Full disease index (never reduced)
 *  7. Emotional context memory
 *  8. No "not in database" fallbacks
 */

document.addEventListener('DOMContentLoaded', () => {

    // ─────────────────────────────────────────────────────────────
    // STATE
    // ─────────────────────────────────────────────────────────────
    let currentLang       = 'en';
    let currentLangLabel  = 'English';
    let isListening       = false;
    let ttsEnabled        = true;
    let recognition       = null;
    let currentDisease    = null;
    let conversationMode  = 'normal'; // normal / emotional / emergency / awaiting_confirm
    let sessionId         = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

    // ─────────────────────────────────────────────────────────────
    // DOM REFERENCES
    // ─────────────────────────────────────────────────────────────
    const langScreen          = document.getElementById('language-screen');
    const chatScreen          = document.getElementById('chat-screen');
    const canvas              = document.getElementById('va-canvas');
    const langBadge           = document.getElementById('active-lang-badge');
    const micBtn              = document.getElementById('va-mic-btn');
    const textForm            = document.getElementById('va-text-form');
    const textInput           = document.getElementById('va-text-input');
    const errorBanner         = document.getElementById('va-error-banner');
    const errorMsgEl          = document.getElementById('va-error-msg');
    const resetBtn            = document.getElementById('va-reset-btn');
    const ttsToggle           = document.getElementById('va-tts-toggle');
    const diseaseIndexBtn     = document.getElementById('disease-index-btn');
    const diseaseIndexPanel   = document.getElementById('disease-index-panel');
    const diseaseIndexClose   = document.getElementById('disease-index-close');
    const diseaseIndexColumns = document.getElementById('disease-index-columns');
    const sxTabs              = document.querySelectorAll('.sx-tab');
    const sxPills             = document.getElementById('sx-pills');
    const csrfToken           = () => document.querySelector('#va-csrf-form input[name=csrfmiddlewaretoken]')
                                    || document.querySelector('#va-csrf-form-2 input[name=csrfmiddlewaretoken]')
                                    || document.querySelector('input[name=csrfmiddlewaretoken]') || { value: '' };
    const csrfVal             = () => csrfToken().value || '';

    // ─────────────────────────────────────────────────────────────
    // LANGUAGE CONFIG
    // ─────────────────────────────────────────────────────────────
    const LANG_MAP = {
        'en-IN': 'en', 'hi-IN': 'hi', 'mr-IN': 'mr',
        'en': 'en', 'hi': 'hi', 'mr': 'mr'
    };

    const VOICE_LANG = { en: 'en-US', hi: 'hi-IN', mr: 'mr-IN' };

    // ─────────────────────────────────────────────────────────────
    // TIME-BASED GREETING
    // ─────────────────────────────────────────────────────────────
    function getTimeGreeting() {
        const hour = new Date().getHours();
        if (hour < 12) {
            return { en: 'Good Morning', hi: 'सुप्रभात', mr: 'शुभ प्रभात' };
        } else if (hour < 17) {
            return { en: 'Good Afternoon', hi: 'नमस्कार', mr: 'नमस्कार' };
        } else {
            return { en: 'Good Evening', hi: 'शुभ संध्या', mr: 'शुभ संध्याकाळ' };
        }
    }

    const UI_TEXT = {
        en: {
            get welcome() {
                const g = getTimeGreeting().en;
                return `${g}! I'm NiroSync AI -- your intelligent medical assistant. Select a condition below or describe your symptoms.`;
            },
            placeholder: "Type your symptoms or press Mic...",
            analyzing:   "Analyzing...",
            listening:   "Listening...",
            voiceOn:     "Voice ON",
            voiceOff:    "Voice OFF",
            chips:       ["Tell me more", "Foods to avoid?", "When to see a doctor?", "Book appointment"],
            actionChips: ["Tell me more", "Foods to avoid?", "When to see a doctor?"],
        },
        hi: {
            get welcome() {
                const g = getTimeGreeting().hi;
                return `${g}! मैं NiroSync AI हूँ। नीचे कोई बीमारी चुनें या अपने लक्षण बताएं।`;
            },
            placeholder: "अपने लक्षण टाइप करें या माइक दबाएं...",
            analyzing:   "विश्लेषण हो रहा है...",
            listening:   "सुन रहा हूँ...",
            voiceOn:     "वॉयस चालू",
            voiceOff:    "वॉयस बंद",
            chips:       ["और बताएं", "क्या न खाएं?", "डॉक्टर कब मिलें?", "अपॉइंटमेंट बुक करें"],
            actionChips: ["और बताएं", "क्या न खाएं?", "डॉक्टर कब मिलें?"],
        },
        mr: {
            get welcome() {
                const g = getTimeGreeting().mr;
                return `${g}! मी NiroSync AI आहे. खाली आजार निवडा किंवा तुमची लक्षणे सांगा.`;
            },
            placeholder: "तुमची लक्षणे टाइप करा किंवा माइक दाबा...",
            analyzing:   "विश्लेषण होत आहे...",
            listening:   "ऐकत आहे...",
            voiceOn:     "व्हॉइस चालू",
            voiceOff:    "व्हॉइस बंद",
            chips:       ["अधिक सांगा", "काय खाऊ नये?", "डॉक्टरांकडे कधी जावे?", "अपॉइंटमेंट बुक करा"],
            actionChips: ["अधिक सांगा", "काय खाऊ नये?", "डॉक्टरांकडे कधी जावे?"],
        }
    };

    const CHIP_ACTION_MAP = {
        "tell me more": "more", "foods to avoid?": "avoid", "when to see a doctor?": "doctor",
        "और बताएं": "more", "क्या न खाएं?": "avoid", "डॉक्टर कब मिलें?": "doctor",
        "अधिक सांगा": "more", "काय खाऊ नये?": "avoid", "डॉक्टरांकडे कधी जावे?": "doctor",
        "foods to avoid": "avoid", "when to see a doctor": "doctor",
    };

    // ─────────────────────────────────────────────────────────────
    // FULL SYMPTOM PICKER DATA (never reduced)
    // ─────────────────────────────────────────────────────────────
    const SYMPTOMS_BY_LANG = {
        en: {
            common:    [['Fever','fever'],['Cold & Cough','cold'],['Headache','headache'],['Body Ache','body ache'],
                        ['Fatigue','fatigue'],['Sore Throat','sore throat'],['Nausea','nausea'],
                        ['Vomiting','vomiting'],['Diarrhea','diarrhea']],
            heart:     [['Chest Pain','chest pain'],['Asthma','asthma']],
            hormonal:  [['Diabetes','diabetes'],['Thyroid','thyroid'],['PCOS','pcos']],
            digestive: [['Nausea','nausea'],['Vomiting','vomiting'],['Diarrhea','diarrhea']],
            brain:     [['Migraine','migraine'],['Anxiety','anxiety'],['Depression','depression']],
            skin:      [['Acne','acne']],
            womens:    [['PCOS','pcos']],
            bones:     [],
            emergency: [['Chest Pain','chest pain'],['Stroke','stroke'],['Heart Attack','heart attack'],
                        ['Seizure','seizure'],['Heavy Bleeding','heavy bleeding'],['Anaphylaxis','anaphylaxis'],
                        ['Not Breathing','not breathing']],
        },
        hi: {
            common:    [['बुखार','fever'],['सर्दी और खांसी','cold'],['सिरदर्द','headache'],
                        ['शरीर दर्द','body ache'],['थकान','fatigue'],['गले में खराश','sore throat'],
                        ['मतली','nausea'],['उल्टी','vomiting'],['दस्त','diarrhea']],
            heart:     [['सीने में दर्द','chest pain'],['अस्थमा','asthma']],
            hormonal:  [['मधुमेह','diabetes'],['थायराइड','thyroid'],['पीसीओएस','pcos']],
            digestive: [['मतली','nausea'],['उल्टी','vomiting'],['दस्त','diarrhea']],
            brain:     [['माइग्रेन','migraine'],['चिंता','anxiety'],['अवसाद','depression']],
            skin:      [['मुंहासे','acne']],
            womens:    [['पीसीओएस','pcos']],
            bones:     [],
            emergency: [['सीने में दर्द','chest pain'],['स्ट्रोक','stroke'],['दिल का दौरा','heart attack'],
                        ['दौरा','seizure'],['भारी रक्तस्राव','heavy bleeding'],['एनाफिलैक्सिस','anaphylaxis'],
                        ['सांस नहीं','not breathing']],
        },
        mr: {
            common:    [['ताप','fever'],['सर्दी आणि खोकला','cold'],['डोकेदुखी','headache'],
                        ['अंगदुखी','body ache'],['थकवा','fatigue'],['घशात खवखव','sore throat'],
                        ['मळमळ','nausea'],['उलटी','vomiting'],['जुलाब','diarrhea']],
            heart:     [['छातीत दुखणे','chest pain'],['दमा','asthma']],
            hormonal:  [['मधुमेह','diabetes'],['थायरॉईड','thyroid'],['PCOS','pcos']],
            digestive: [['मळमळ','nausea'],['उलटी','vomiting'],['जुलाब','diarrhea']],
            brain:     [['मायग्रेन','migraine'],['चिंता','anxiety'],['नैराश्य','depression']],
            skin:      [['मुरुम','acne']],
            womens:    [['PCOS','pcos']],
            bones:     [],
            emergency: [['छातीत दुखणे','chest pain'],['स्ट्रोक','stroke'],['हृदयविकाराचा झटका','heart attack'],
                        ['झटका','seizure'],['खूप रक्तस्त्राव','heavy bleeding'],['ऍनाफिलॅक्सिस','anaphylaxis'],
                        ['श्वास नाही','not breathing']],
        }
    };

    // ─────────────────────────────────────────────────────────────
    // TTS — EMOJI-FREE + PRONUNCIATION FIX
    // ─────────────────────────────────────────────────────────────
    function cleanTextForSpeech(text) {
        let clean = text
            .replace(/[\u{1F600}-\u{1F64F}]/gu, '')
            .replace(/[\u{1F300}-\u{1F5FF}]/gu, '')
            .replace(/[\u{1F680}-\u{1F6FF}]/gu, '')
            .replace(/[\u{1F1E0}-\u{1F1FF}]/gu, '')
            .replace(/[\u{2600}-\u{26FF}]/gu, '')
            .replace(/[\u{2700}-\u{27BF}]/gu, '')
            .replace(/[\u{FE00}-\u{FE0F}]/gu, '')
            .replace(/[\u{1F900}-\u{1F9FF}]/gu, '')
            .replace(/[\u{1FA00}-\u{1FA6F}]/gu, '')
            .replace(/[\u{1FA70}-\u{1FAFF}]/gu, '')
            .replace(/[\u{200D}]/gu, '')
            .replace(/[⚠️⚕️🏥📌✅❌🍲💙🚨🎙️🔊🔇⏹️💬🩺🔒]/g, '')
            .replace(/[#*`_~]/g, '')
            .replace(/https?:\/\/\S+/g, '')
            .replace(/\s{2,}/g, ' ')
            .trim();

        // Pronunciation fix for NiroSync AI
        if (currentLang === 'hi') {
            clean = clean.replace(/NiroSync AI/gi, 'नायरो सिंक ए आई');
        } else if (currentLang === 'mr') {
            clean = clean.replace(/NiroSync AI/gi, 'नायरो सिंक ए आय');
        } else {
            clean = clean.replace(/NiroSync AI/gi, 'Nai-ro Sync A I');
        }

        return clean;
    }

    function speak(text, langOverride) {
        if (!ttsEnabled || !window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const clean = cleanTextForSpeech(text);
        if (!clean) return;
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang  = VOICE_LANG[langOverride || currentLang] || 'en-US';
        utter.rate  = 0.92;
        utter.pitch = 1.0;
        const voices   = window.speechSynthesis.getVoices();
        const langCode = utter.lang.split('-')[0].toLowerCase();
        const voice    = voices.find(v => v.lang.toLowerCase() === utter.lang.toLowerCase())
                      || voices.find(v => v.lang.toLowerCase().startsWith(langCode))
                      || (langCode === 'mr' && voices.find(v => v.lang.toLowerCase().startsWith('hi')));
        if (voice) utter.voice = voice;
        window.speechSynthesis.speak(utter);
    }

    if (window.speechSynthesis?.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => {};
    }

    // ─────────────────────────────────────────────────────────────
    // HELPERS
    // ─────────────────────────────────────────────────────────────
    function txt(key) { return (UI_TEXT[currentLang] || UI_TEXT.en)[key] || ''; }

    function showError(msg) {
        errorMsgEl.textContent = msg;
        errorBanner.style.display = 'flex';
        setTimeout(() => { errorBanner.style.display = 'none'; }, 5000);
    }

    function scrollToBottom() {
        setTimeout(() => { canvas.scrollTop = canvas.scrollHeight; }, 60);
    }

    function renderMarkdown(text) {
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/^- /gm, '&bull; ')
            .replace(/^• /gm, '&bull; ')
            .replace(/\n/g, '<br>');
    }

    function appendMessage(text, role) {
        const div = document.createElement('div');
        div.className = `va-msg va-msg-${role === 'user' ? 'user' : 'bot'}`;
        div.innerHTML = renderMarkdown(text);
        if (role !== 'user') {
            const speaker = document.createElement('span');
            speaker.textContent = ' 🔊';
            speaker.title = 'Replay';
            speaker.style.cssText = 'cursor:pointer;font-size:13px;opacity:0.6;margin-left:6px;vertical-align:middle;';
            speaker.addEventListener('click', () => speak(text));
            div.appendChild(speaker);
        }
        canvas.appendChild(div);
        scrollToBottom();
    }

    function showTyping(label) {
        const el = document.createElement('div');
        el.className = 'va-msg va-msg-bot';
        el.id = 'va-typing';
        el.style.cssText = 'opacity:0.55;font-style:italic;font-size:13px;';
        el.textContent = label || txt('analyzing');
        canvas.appendChild(el);
        scrollToBottom();
        return el;
    }

    function removeTyping() { document.getElementById('va-typing')?.remove(); }

    function hideOldChips() { canvas.querySelectorAll('.va-suggestion-chips').forEach(c => c.remove()); }

    // ─────────────────────────────────────────────────────────────
    // CHIP RENDERING
    // ─────────────────────────────────────────────────────────────
    function appendChips(labels, onClick) {
        hideOldChips();
        const wrap = document.createElement('div');
        wrap.className = 'va-suggestion-chips';
        labels.forEach(label => {
            const btn = document.createElement('button');
            btn.className = 'va-chip';
            btn.textContent = label;
            btn.addEventListener('click', () => { hideOldChips(); onClick(label); });
            wrap.appendChild(btn);
        });
        canvas.appendChild(wrap);
        scrollToBottom();
    }

    // Emergency confirm chips: Yes / No
    function appendConfirmChips() {
        const labels = {
            en: ['Yes, book appointment', 'No, thanks'],
            hi: ['हाँ, अपॉइंटमेंट बुक करें', 'नहीं, धन्यवाद'],
            mr: ['हो, अपॉइंटमेंट बुक करा', 'नाही, धन्यवाद'],
        };
        const opts = labels[currentLang] || labels.en;
        appendChips(opts, (label) => {
            const lower = label.toLowerCase();
            if (lower.includes('yes') || lower.includes('हाँ') || lower.includes('हो,')) {
                sendTextMessage(label);
            } else {
                appendMessage(label, 'user');
                const noResp = {
                    en: 'Alright. If you need help later, I\'m always here. Please take care!',
                    hi: 'ठीक है। अगर बाद में मदद चाहिए तो मैं यहाँ हूँ। अपना ख्याल रखें!',
                    mr: 'ठीक आहे. नंतर मदत हवी असल्यास मी इथे आहे. काळजी घ्या!'
                };
                const resp = noResp[currentLang] || noResp.en;
                appendMessage(resp, 'bot');
                if (ttsEnabled) speak(resp);
                conversationMode = 'normal';
                setTimeout(() => appendDefaultChips(), 900);
            }
        });
    }

    function appendActionChips(diseaseName) {
        appendChips(txt('actionChips'), (label) => {
            const action = CHIP_ACTION_MAP[label.toLowerCase()] || 'more';
            sendActionQuery(diseaseName, action);
        });
    }

    function appendDefaultChips() {
        appendChips(txt('chips'), (label) => {
            const lower = label.toLowerCase();
            if (lower.includes('book') || lower.includes('appointment') ||
                lower.includes('अपॉइंटमेंट') || lower.includes('बुक')) {
                window.location.href = '/book-appointment/';
                return;
            }
            const action = CHIP_ACTION_MAP[lower];
            if (action && currentDisease) {
                sendActionQuery(currentDisease, action);
            } else {
                sendTextMessage(label);
            }
        });
    }

    // ─────────────────────────────────────────────────────────────
    // API CALLS
    // ─────────────────────────────────────────────────────────────
    async function apiPost(payload) {
        const resp = await fetch('/api/chat/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfVal() },
            body: JSON.stringify({ ...payload, session_id: sessionId })
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        return resp.json();
    }

    // Handle redirect from backend
    function handleRedirect(data) {
        if (data.redirect) {
            setTimeout(() => { window.location.href = data.redirect; }, 1500);
            return true;
        }
        return false;
    }

    // Disease button click
    async function sendDiseaseQuery(diseaseName, displayLabel) {
        hideOldChips();
        appendMessage(displayLabel || diseaseName, 'user');
        const typing = showTyping();
        currentDisease = diseaseName.toLowerCase().trim();
        conversationMode = 'normal';

        try {
            const data = await apiPost({
                message: { type: 'disease_query', disease: currentDisease, language: currentLang },
                language: currentLang
            });
            removeTyping();
            if (data.error) { appendMessage(data.error, 'bot'); return; }

            appendMessage(data.response, 'bot');
            if (ttsEnabled) speak(data.response);
            if (data.disease) currentDisease = data.disease;

            if (handleRedirect(data)) return;

            // Emergency intent → show confirm chips
            if (data.intent === 'emergency') {
                conversationMode = 'awaiting_confirm';
                setTimeout(() => appendConfirmChips(), 800);
            } else {
                setTimeout(() => appendActionChips(currentDisease), 800);
            }
        } catch (err) {
            removeTyping();
            appendMessage(getConnError(), 'bot');
            console.error('Disease query error:', err);
        }
    }

    // Action button
    async function sendActionQuery(diseaseName, action) {
        const actionLabel = {
            food:   { en: 'Foods to eat',        hi: 'क्या खाएं',         mr: 'काय खावे' },
            avoid:  { en: 'What to avoid',        hi: 'क्या न करें',        mr: 'काय टाळावे' },
            doctor: { en: 'When to see a doctor', hi: 'डॉक्टर कब मिलें',    mr: 'डॉक्टरांकडे कधी जावे' },
            more:   { en: 'Tell me more',         hi: 'और बताएं',           mr: 'अधिक सांगा' }
        };
        const label = (actionLabel[action] || actionLabel.more)[currentLang] || action;
        appendMessage(label, 'user');
        const typing = showTyping();

        try {
            const data = await apiPost({
                message: { type: 'action_query', action, disease: diseaseName || currentDisease || 'fever', language: currentLang },
                language: currentLang
            });
            removeTyping();
            if (data.error) { appendMessage(data.error, 'bot'); return; }
            appendMessage(data.response, 'bot');
            if (ttsEnabled) speak(data.response);
            setTimeout(() => appendActionChips(diseaseName || currentDisease), 800);
        } catch (err) {
            removeTyping();
            appendMessage('Connection error. Please try again.', 'bot');
        }
    }

    // Free-text message
    async function sendTextMessage(text) {
        hideOldChips();
        appendMessage(text, 'user');
        const typing = showTyping();

        try {
            const data = await apiPost({ message: text, language: currentLang, is_voice: isListening });
            removeTyping();
            if (data.error) { appendMessage(data.error, 'bot'); return; }

            appendMessage(data.response, 'bot');
            if (ttsEnabled) speak(data.response);
            if (data.disease) currentDisease = data.disease;

            // Handle redirect from backend
            if (handleRedirect(data)) return;

            const intent = data.intent || 'medical';

            if (intent === 'emergency') {
                conversationMode = 'awaiting_confirm';
                setTimeout(() => appendConfirmChips(), 800);
            } else if (intent === 'crisis') {
                conversationMode = 'emotional';
            } else if (intent === 'emotional') {
                conversationMode = 'emotional';
            } else if (intent === 'booking' || intent === 'confirm') {
                // redirect handled above
            } else if (intent === 'greeting') {
                conversationMode = 'normal';
                setTimeout(() => appendDefaultChips(), 900);
            } else {
                conversationMode = 'normal';
                setTimeout(() => {
                    if (currentDisease) appendActionChips(currentDisease);
                    else appendDefaultChips();
                }, 900);
            }
        } catch (err) {
            removeTyping();
            appendMessage(getConnError(), 'bot');
            console.error('Text message error:', err);
        }
    }

    function getConnError() {
        const msgs = {
            en: 'Connection error. Please check your network and try again.',
            hi: 'कनेक्शन में समस्या. कृपया नेटवर्क जांचें.',
            mr: 'कनेक्शन समस्या. कृपया नेटवर्क तपासा.'
        };
        return msgs[currentLang] || msgs.en;
    }

    // ─────────────────────────────────────────────────────────────
    // LANGUAGE SELECTION → START CHAT
    // ─────────────────────────────────────────────────────────────
    function startChat(langCode, label) {
        currentLang      = LANG_MAP[langCode] || 'en';
        currentLangLabel = label;
        currentDisease   = null;
        conversationMode = 'normal';

        // Animate language screen OUT with new class names
        langScreen.classList.remove('s-active');
        langScreen.classList.add('s-hidden');

        // After fade-out, show chat screen
        setTimeout(() => {
            chatScreen.classList.remove('s-hidden');
            chatScreen.classList.add('s-active');
        }, 200);

        if (langBadge) langBadge.textContent = label;
        if (textInput) textInput.placeholder = txt('placeholder');
        if (ttsToggle) ttsToggle.textContent = ttsEnabled ? txt('voiceOn') : txt('voiceOff');
        if (diseaseIndexBtn) {
            diseaseIndexBtn.textContent = currentLang === 'hi' ? 'रोग सूची'
                                        : currentLang === 'mr' ? 'रोग सूची'
                                        : 'Disease Index';
        }

        document.querySelectorAll('.sx-tab').forEach(tab => {
            const cat = tab.dataset.cat;
            const catLabels = {
                en: { common:'Common', heart:'Heart & Lungs', hormonal:'Hormonal', digestive:'Digestive', brain:'Brain & Nerves', skin:'Skin & Eyes', womens:"Women's Health", bones:'Bones & Joints', emergency:'Emergency' },
                hi: { common:'सामान्य', heart:'दिल और फेफड़े', hormonal:'हार्मोनल', digestive:'पाचन', brain:'मस्तिष्क', skin:'त्वचा', womens:'स्त्री स्वास्थ्य', bones:'हड्डियाँ', emergency:'आपातकाल' },
                mr: { common:'सामान्य', heart:'हृदय', hormonal:'हार्मोनल', digestive:'पचन', brain:'मेंदू', skin:'त्वचा', womens:'स्त्री आरोग्य', bones:'हाड', emergency:'आपत्कालीन' }
            };
            tab.textContent = (catLabels[currentLang] || catLabels.en)[cat] || cat;
        });

        renderSymptomPills('common');
        canvas.innerHTML = '';
        const welcomeMsg = txt('welcome');
        appendMessage(welcomeMsg, 'bot');
        if (ttsEnabled) setTimeout(() => speak(welcomeMsg), 400);
        setTimeout(() => appendDefaultChips(), 900);
    }

    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', () => startChat(btn.dataset.lang, btn.dataset.label));
    });

    // ─────────────────────────────────────────────────────────────
    // SYMPTOM PICKER TABS & PILLS
    // ─────────────────────────────────────────────────────────────
    function renderSymptomPills(cat) {
        if (!sxPills) return;
        sxPills.innerHTML = '';
        const langData = SYMPTOMS_BY_LANG[currentLang] || SYMPTOMS_BY_LANG.en;
        const pills = langData[cat] || langData.common || [];
        pills.forEach(([displayName, diseaseName]) => {
            const btn = document.createElement('button');
            btn.className = 'sx-pill';
            btn.textContent = displayName;
            if (cat === 'emergency') btn.classList.add('emergency-pill');
            btn.addEventListener('click', () => {
                // Emergency items that aren't disease DB entries → send as text for intent detection
                if (cat === 'emergency') {
                    sendTextMessage(displayName);
                } else {
                    sendDiseaseQuery(diseaseName, displayName);
                }
            });
            sxPills.appendChild(btn);
        });
    }

    sxTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            sxTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            renderSymptomPills(tab.dataset.cat);
        });
    });

    // ─────────────────────────────────────────────────────────────
    // FULL DISEASE INDEX PANEL (never reduced)
    // ─────────────────────────────────────────────────────────────
    const DISEASE_INDEX = {
        en: {
            'Common Illnesses':   [['Fever','fever'],['Cold','cold'],['Cough','cough'],['Headache','headache'],['Body Ache','body ache'],['Fatigue','fatigue'],['Sore Throat','sore throat'],['Nausea','nausea'],['Vomiting','vomiting'],['Diarrhea','diarrhea']],
            'Chronic Conditions': [['Diabetes','diabetes'],['Thyroid','thyroid'],['Asthma','asthma']],
            'Heart & Lungs':      [['Chest Pain','chest pain']],
            'Hormonal / Women':   [['PCOS','pcos']],
            'Skin':               [['Acne','acne']],
            'Mental Health':      [['Depression','depression'],['Anxiety','anxiety'],['Migraine','migraine']],
        },
        hi: {
            'सामान्य बीमारियां': [['बुखार','fever'],['सर्दी','cold'],['खांसी','cough'],['सिरदर्द','headache'],['शरीर दर्द','body ache'],['थकान','fatigue'],['गले में खराश','sore throat'],['मतली','nausea'],['उल्टी','vomiting'],['दस्त','diarrhea']],
            'पुरानी बीमारियां':   [['मधुमेह','diabetes'],['थायराइड','thyroid'],['अस्थमा','asthma']],
            'हृदय और फेफड़े':     [['सीने में दर्द','chest pain']],
            'हार्मोनल / महिला':   [['पीसीओएस','pcos']],
            'त्वचा':              [['मुंहासे','acne']],
            'मानसिक स्वास्थ्य':   [['अवसाद','depression'],['चिंता','anxiety'],['माइग्रेन','migraine']],
        },
        mr: {
            'सामान्य आजार':    [['ताप','fever'],['सर्दी','cold'],['खोकला','cough'],['डोकेदुखी','headache'],['अंगदुखी','body ache'],['थकवा','fatigue'],['घशात खवखव','sore throat'],['मळमळ','nausea'],['उलटी','vomiting'],['जुलाब','diarrhea']],
            'जुनाट आजार':      [['मधुमेह','diabetes'],['थायरॉईड','thyroid'],['दमा','asthma']],
            'हृदय व फुफ्फुसे':  [['छातीत दुखणे','chest pain']],
            'हार्मोनल / महिला': [['PCOS','pcos']],
            'त्वचा':            [['मुरुम','acne']],
            'मानसिक आरोग्य':   [['नैराश्य','depression'],['चिंता','anxiety'],['मायग्रेन','migraine']],
        }
    };

    function populateDiseaseIndex() {
        if (!diseaseIndexColumns) return;
        diseaseIndexColumns.innerHTML = '';
        const categories = DISEASE_INDEX[currentLang] || DISEASE_INDEX.en;
        Object.entries(categories).forEach(([catName, items]) => {
            const col = document.createElement('div');
            col.className = 'disease-category';
            const h4 = document.createElement('h4');
            h4.textContent = catName;
            col.appendChild(h4);
            items.forEach(([displayName, diseaseName]) => {
                const span = document.createElement('span');
                span.className = 'disease-item';
                span.textContent = displayName;
                span.addEventListener('click', () => {
                    diseaseIndexPanel.classList.remove('active');
                    sendDiseaseQuery(diseaseName, displayName);
                });
                col.appendChild(span);
            });
            diseaseIndexColumns.appendChild(col);
        });
    }

    if (diseaseIndexBtn) {
        diseaseIndexBtn.addEventListener('click', () => { populateDiseaseIndex(); diseaseIndexPanel.classList.toggle('active'); });
    }
    if (diseaseIndexClose) {
        diseaseIndexClose.addEventListener('click', () => diseaseIndexPanel.classList.remove('active'));
    }

    // ─────────────────────────────────────────────────────────────
    // TEXT INPUT
    // ─────────────────────────────────────────────────────────────
    if (textForm) {
        textForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const msg = (textInput?.value || '').trim();
            if (!msg) return;
            textInput.value = '';
            sendTextMessage(msg);
        });
    }

    // ─────────────────────────────────────────────────────────────
    // VOICE RECOGNITION
    // ─────────────────────────────────────────────────────────────
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    function startListening() {
        if (!SpeechRecognition) { showError('Speech recognition not supported.'); return; }
        window.speechSynthesis.cancel();
        recognition = new SpeechRecognition();
        recognition.lang = VOICE_LANG[currentLang] || 'en-US';
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.onstart = () => {
            isListening = true;
            micBtn.classList.add('listening');
            micBtn.textContent = '⏹️';
            if (textInput) textInput.placeholder = txt('listening');
        };
        recognition.onresult = (e) => {
            const transcript = e.results[0][0].transcript.trim();
            if (textInput) textInput.value = transcript;
            stopListening();
            if (transcript) sendTextMessage(transcript);
        };
        recognition.onerror = (e) => { stopListening(); if (e.error !== 'no-speech') showError(`Mic error: ${e.error}`); };
        recognition.onend = () => stopListening();
        recognition.start();
    }

    function stopListening() {
        isListening = false;
        micBtn.classList.remove('listening');
        micBtn.textContent = '🎙️';
        if (textInput) textInput.placeholder = txt('placeholder');
        try { recognition?.stop(); } catch(_) {}
    }

    if (micBtn) {
        micBtn.addEventListener('click', () => { isListening ? stopListening() : startListening(); });
    }

    // ─────────────────────────────────────────────────────────────
    // TTS TOGGLE
    // ─────────────────────────────────────────────────────────────
    if (ttsToggle) {
        ttsToggle.addEventListener('click', () => {
            ttsEnabled = !ttsEnabled;
            ttsToggle.textContent = ttsEnabled ? txt('voiceOn') : txt('voiceOff');
            if (!ttsEnabled) window.speechSynthesis.cancel();
        });
    }

    // ─────────────────────────────────────────────────────────────
    // RESET
    // ─────────────────────────────────────────────────────────────
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            currentDisease = null;
            conversationMode = 'normal';
            window.speechSynthesis.cancel();

            chatScreen.classList.remove('s-active');
            chatScreen.classList.add('s-hidden');
            setTimeout(() => {
                langScreen.classList.remove('s-hidden');
                langScreen.classList.add('s-active');
                canvas.innerHTML = '';
            }, 300);

            sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        });
    }

    // ─────────────────────────────────────────────────────────────
    // CHATBOT WIDGET
    // ─────────────────────────────────────────────────────────────
    const chatbotToggle   = document.getElementById('chatbot-toggle');
    const chatbotWidget   = document.getElementById('medical-chatbot');
    const chatbotClose    = document.getElementById('chatbot-close');
    const chatbotMessages = document.getElementById('chatbot-messages');
    const chatbotInput    = document.getElementById('chatbot-input');
    const chatbotSend     = document.getElementById('chatbot-send');

    if (chatbotToggle && chatbotWidget) {
        chatbotToggle.addEventListener('click', () => {
            chatbotWidget.classList.toggle('active');
            chatbotToggle.style.display = chatbotWidget.classList.contains('active') ? 'none' : 'flex';
        });
        chatbotClose?.addEventListener('click', () => { chatbotWidget.classList.remove('active'); chatbotToggle.style.display = 'flex'; });

        async function sendChatbotMsg() {
            const msg = (chatbotInput?.value || '').trim();
            if (!msg) return;
            chatbotInput.value = '';
            const userDiv = document.createElement('div');
            userDiv.className = 'chatbot-msg chatbot-msg-user';
            userDiv.textContent = msg;
            chatbotMessages.appendChild(userDiv);
            chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
            try {
                const data = await apiPost({ message: msg, language: currentLang });
                const botDiv = document.createElement('div');
                botDiv.className = 'chatbot-msg chatbot-msg-bot';
                botDiv.innerHTML = renderMarkdown(data.response || 'I am here to help. Please tell me more.');
                chatbotMessages.appendChild(botDiv);
                chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
                if (data.redirect) setTimeout(() => { window.location.href = data.redirect; }, 1500);
            } catch (e) {
                const errDiv = document.createElement('div');
                errDiv.className = 'chatbot-msg chatbot-msg-bot';
                errDiv.textContent = 'Connection error. Please try again.';
                chatbotMessages.appendChild(errDiv);
            }
        }
        chatbotSend?.addEventListener('click', sendChatbotMsg);
        chatbotInput?.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendChatbotMsg(); });
    }

    // ─────────────────────────────────────────────────────────────
    // INIT
    // ─────────────────────────────────────────────────────────────
    localStorage.removeItem('nirosync_lang');
    localStorage.removeItem('nirosync_lang_label');
    // Ensure correct initial state
    langScreen.classList.add('s-active');
    langScreen.classList.remove('s-hidden');
    chatScreen.classList.add('s-hidden');
    chatScreen.classList.remove('s-active');

});
