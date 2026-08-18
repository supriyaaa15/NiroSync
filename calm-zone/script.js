/* ===================================
   CALM ZONE - ENHANCED JAVASCRIPT
   Complete Implementation with All Fixes
   =================================== */

// ===== GLOBAL STATE =====
const app = {
    currentModule: null,
    isPlaying: false,
    isLooping: false,
    selectedMood: null,
    breathingTimer: null,
    gameState: {
        bubbleScore: 0,
        memoryMoves: 0,
        colorLevel: 1,
        colorSequence: [],
        colorPlayerSequence: []
    },
    moodEmojis: {
        happy: '😊',
        calm: '😌',
        anxious: '😰',
        sad: '😢',
        excited: '🤗',
        tired: '😴'
    },
    motivationalQuotes: [
        "Take a moment for yourself today. You deserve this peace.",
        "Every breath is a new beginning.",
        "You are stronger than you think.",
        "Peace begins with a mindful moment.",
        "Your mental health matters.",
        "Embrace the calm within you.",
        "Today is a gift, that's why it's called the present.",
        "You are capable of amazing things.",
        "Rest is not a luxury, it's a necessity.",
        "Your well-being is worth prioritizing.",
        "Be kind to yourself.",
        "Progress over perfection.",
        "You are doing your best.",
        "This moment is yours alone.",
        "Breathe in calm, breathe out stress."
    ]
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Update quote
    updateQuote();
    setInterval(updateQuote, 30000);

    // Load mood history
    loadMoodHistory();

    // Update current mood
    updateCurrentMood('happy');

    // Set up keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeModule();
        }
    });

    console.log('✅ Calm Zone initialized successfully');
}

// ===== UTILITY FUNCTIONS =====
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function updateQuote() {
    const quote = app.motivationalQuotes[Math.floor(Math.random() * app.motivationalQuotes.length)];
    const quoteEl = document.getElementById('motivationalQuote');
    if (quoteEl) {
        quoteEl.textContent = quote;
    }
}

function updateCurrentMood(mood) {
    const display = document.getElementById('currentMoodDisplay');
    if (display) {
        display.textContent = `${app.moodEmojis[mood]} ${mood.charAt(0).toUpperCase() + mood.slice(1)}`;
    }
}

// ===== NAVIGATION FUNCTIONS =====
function openModule(module) {
    // Hide all views
    document.querySelectorAll('.view-container').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.module-view').forEach(m => m.classList.remove('active'));

    app.currentModule = module;

    // Show appropriate module
    switch(module) {
        case 'breathe':
            document.getElementById('breatheModule').classList.add('active');
            break;
        case 'games':
            document.getElementById('gamesModule').classList.add('active');
            break;
        case 'quotes':
            document.getElementById('quotesModule').classList.add('active');
            initQuotesModule();
            break;
        case 'journal':
            document.getElementById('journalModule').classList.add('active');
            break;
    }

    // Show footer back button
    const footerBtn = document.querySelector('.nav-footer-btn');
    if (footerBtn) {
        footerBtn.classList.add('show');
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeModule() {
    // Hide all modules
    document.querySelectorAll('.module-view').forEach(m => m.classList.remove('active'));

    // Show dashboard
    document.getElementById('dashboardView').classList.add('active');

    // Hide footer button
    const footerBtn = document.querySelector('.nav-footer-btn');
    if (footerBtn) {
        footerBtn.classList.remove('show');
    }

    app.currentModule = null;

    // Stop any ongoing animations
    stopBreathingExercise();

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function backToModule() {
    if (app.currentModule) {
        openModule(app.currentModule);
    } else {
        closeModule();
    }
}

function openRandomActivity() {
    const activities = ['breathe', 'games', 'quotes', 'journal'];
    const random = activities[Math.floor(Math.random() * activities.length)];
    openModule(random);
    showToast(`Starting ${random} activity...`);
}

// ===== MOOD PROMPT =====
function showMoodPrompt() {
    openModule('journal');
    showToast('Select your current mood');
}

// ===== BREATHING MODULE =====
function startBreathingExercise(type) {
    const area = document.getElementById('breathingExerciseArea');
    const optionsDiv = document.querySelector('.breathing-options');

    area.style.display = 'block';
    optionsDiv.style.display = 'none';

    const circle = document.getElementById('breathingCircle');
    const text = document.getElementById('breathingText');
    const counter = document.getElementById('breathingCounter');
    const progressFill = document.getElementById('breathingProgressFill');

    let phase = 0;
    let totalTime = 0;
    let elapsed = 0;

    let phases;

    if (type === '4-7-8') {
        phases = [
            { duration: 4000, text: 'Inhale', scale: 1.5, label: 'Inhale (4s)' },
            { duration: 7000, text: 'Hold', scale: 1.5, label: 'Hold (7s)' },
            { duration: 8000, text: 'Exhale', scale: 1, label: 'Exhale (8s)' }
        ];
    } else if (type === 'box') {
        phases = [
            { duration: 4000, text: 'Inhale', scale: 1.5, label: 'Inhale (4s)' },
            { duration: 4000, text: 'Hold', scale: 1.5, label: 'Hold (4s)' },
            { duration: 4000, text: 'Exhale', scale: 1, label: 'Exhale (4s)' },
            { duration: 4000, text: 'Hold', scale: 1, label: 'Hold (4s)' }
        ];
    } else if (type === 'alternate') {
        phases = [
            { duration: 4000, text: 'Left In', scale: 1.3, label: 'Inhale Left (4s)' },
            { duration: 4000, text: 'Hold', scale: 1.3, label: 'Hold (4s)' },
            { duration: 4000, text: 'Right Out', scale: 1, label: 'Exhale Right (4s)' },
            { duration: 4000, text: 'Switch', scale: 1, label: 'Transition (4s)' }
        ];
    }

    totalTime = phases.reduce((sum, p) => sum + p.duration, 0) * 3; // 3 cycles

    function runCycle(cycleCount) {
        if (cycleCount === 0) {
            stopBreathingExercise();
            showToast('🧘 Breathing exercise complete! Well done.');
            return;
        }

        phase = 0;

        function runPhase() {
            const currentPhase = phases[phase];
            const startTime = Date.now();

            const phaseInterval = setInterval(() => {
                const now = Date.now();
                const phaseElapsed = now - startTime;
                const progress = Math.min(phaseElapsed / currentPhase.duration, 1) * 100;

                // Update circle
                const scale = currentPhase.scale + (1 - currentPhase.scale) * (1 - progress / 100);
                circle.style.transform = `scale(${scale})`;

                // Update progress bar
                progressFill.style.width = progress + '%';

                // Update counter
                const totalElapsed = (cycleCount * totalTime - (cycleCount - 1) * phases.reduce((sum, p) => sum + p.duration, 0) + 
                    phases.slice(0, phase).reduce((sum, p) => sum + p.duration, 0) + phaseElapsed) / 1000;
                const minutes = Math.floor(totalElapsed / 60);
                const seconds = Math.floor(totalElapsed % 60);
                counter.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

                if (phaseElapsed >= currentPhase.duration) {
                    clearInterval(phaseInterval);
                    phase++;

                    if (phase < phases.length) {
                        text.textContent = phases[phase].label;
                        runPhase();
                    } else {
                        runCycle(cycleCount - 1);
                    }
                }
            }, 30);

            app.breathingTimer = phaseInterval;
            text.textContent = currentPhase.label;
        }

        runPhase();
    }

    runCycle(3);
}

function stopBreathingExercise() {
    if (app.breathingTimer) {
        clearInterval(app.breathingTimer);
    }

    const area = document.getElementById('breathingExerciseArea');
    const optionsDiv = document.querySelector('.breathing-options');

    if (area && optionsDiv) {
        area.style.display = 'none';
        optionsDiv.style.display = 'grid';

        // Reset
        const circle = document.getElementById('breathingCircle');
        const text = document.getElementById('breathingText');
        const counter = document.getElementById('breathingCounter');
        const progressFill = document.getElementById('breathingProgressFill');

        circle.style.transform = 'scale(1)';
        text.textContent = 'Click a technique to start';
        counter.textContent = '0:00';
        progressFill.style.width = '0%';
    }
}

// ===== GAMES MODULE =====
function launchGame(gameType) {
    const area = document.getElementById('gamePlayArea');
    const optionsDiv = document.querySelector('.games-grid');
    const title = document.getElementById('gameTitle');

    area.style.display = 'block';
    optionsDiv.style.display = 'none';

    const gameTitles = {
        bubble: '🫧 Bubble Pop',
        memory: '🧠 Memory Match',
        colors: '🎨 Color Therapy'
    };

    title.textContent = gameTitles[gameType];

    // Initialize game based on type
    switch(gameType) {
        case 'bubble':
            initBubbleGame();
            break;
        case 'memory':
            initMemoryGame();
            break;
        case 'colors':
            initColorGame();
            break;
    }
}

function exitGame() {
    const area = document.getElementById('gamePlayArea');
    const optionsDiv = document.querySelector('.games-grid');
    const content = document.getElementById('gameContent');

    area.style.display = 'none';
    optionsDiv.style.display = 'grid';
    content.innerHTML = '';

    // Stop any game intervals
    if (window.gameInterval) {
        clearInterval(window.gameInterval);
    }
}

// --- Bubble Pop Game ---
function initBubbleGame() {
    const content = document.getElementById('gameContent');
    app.gameState.bubbleScore = 0;

    content.innerHTML = `
        <div class="bubble-game" id="bubbleGame">
            <div class="game-info">
                <p>🫧 Click the bubbles to pop them!</p>
                <p>Score: <span id="bubbleScore">0</span></p>
            </div>
        </div>
    `;

    const gameContainer = document.getElementById('bubbleGame');

    function createBubble() {
        const bubble = document.createElement('div');
        bubble.className = 'bubble';
        bubble.style.left = Math.random() * 85 + 5 + '%';
        bubble.style.bottom = '-50px';

        const size = Math.random() * 35 + 25;
        bubble.style.width = size + 'px';
        bubble.style.height = size + 'px';

        const duration = Math.random() * 3 + 3;
        bubble.style.animationDuration = duration + 's';

        bubble.onclick = function(e) {
            e.stopPropagation();
            app.gameState.bubbleScore++;
            document.getElementById('bubbleScore').textContent = app.gameState.bubbleScore;
            bubble.remove();
        };

        gameContainer.appendChild(bubble);

        // Auto remove if not clicked
        setTimeout(() => {
            if (bubble.parentNode) {
                bubble.remove();
            }
        }, (duration + 0.5) * 1000);
    }

    // Create bubbles every 800ms
    window.gameInterval = setInterval(createBubble, 800);

    showToast('Pop the bubbles! 🫧');
}

// --- Memory Match Game ---
function initMemoryGame() {
    const content = document.getElementById('gameContent');
    app.gameState.memoryMoves = 0;

    const symbols = ['🌸', '🌺', '🌻', '🌷', '🌹', '🌼'];
    const cards = [...symbols, ...symbols];
    cards.sort(() => Math.random() - 0.5);

    let flippedCards = [];
    let matchedPairs = 0;

    content.innerHTML = `
        <div class="memory-game">
            <div class="game-info">
                <p>🧠 Match the pairs!</p>
                <p>Moves: <span id="memoryMoves">0</span></p>
            </div>
            <div class="memory-grid" id="memoryGrid"></div>
        </div>
    `;

    const grid = document.getElementById('memoryGrid');

    cards.forEach((symbol, index) => {
        const card = document.createElement('div');
        card.className = 'memory-card';
        card.dataset.symbol = symbol;
        card.dataset.index = index;
        card.textContent = '❓';
        card.style.background = 'linear-gradient(135deg, #c5a1e8, #e1bee7)';
        card.style.color = 'white';

        card.onclick = function() {
            if (flippedCards.length < 2 && !this.classList.contains('flipped')) {
                this.classList.add('flipped');
                this.textContent = symbol;
                flippedCards.push(this);

                if (flippedCards.length === 2) {
                    app.gameState.memoryMoves++;
                    document.getElementById('memoryMoves').textContent = app.gameState.memoryMoves;

                    setTimeout(() => {
                        if (flippedCards[0].dataset.symbol === flippedCards[1].dataset.symbol) {
                            flippedCards[0].style.opacity = '0.5';
                            flippedCards[1].style.opacity = '0.5';
                            matchedPairs++;

                            if (matchedPairs === symbols.length) {
                                showToast(`🎉 You won in ${app.gameState.memoryMoves} moves!`);
                            }
                        } else {
                            flippedCards[0].classList.remove('flipped');
                            flippedCards[1].classList.remove('flipped');
                            flippedCards[0].textContent = '❓';
                            flippedCards[1].textContent = '❓';
                        }

                        flippedCards = [];
                    }, 800);
                }
            }
        };

        grid.appendChild(card);
    });

    showToast('Match the pairs! 🧠');
}

// --- Color Therapy Game (FIXED Stroop Effect) ---
function initColorGame() {
    const content = document.getElementById('gameContent');
    app.gameState.colorLevel = 1;
    app.gameState.colorSequence = [];
    app.gameState.colorPlayerSequence = [];

    const colors = [
        { name: 'red', hex: '#e74c3c', label: 'Red' },
        { name: 'blue', hex: '#3498db', label: 'Blue' },
        { name: 'green', hex: '#2ecc71', label: 'Green' },
        { name: 'yellow', hex: '#f1c40f', label: 'Yellow' },
        { name: 'purple', hex: '#9b59b6', label: 'Purple' },
        { name: 'orange', hex: '#e67e22', label: 'Orange' }
    ];

    content.innerHTML = `
        <div class="color-game">
            <div class="game-info">
                <p>What COLOR is the text? (Not what the word says!)</p>
                <p>Level: <span id="colorLevel">1</span></p>
            </div>
            <div id="colorWordDisplay" style="font-size: 3rem; font-weight: bold; margin: 2rem 0; min-height: 100px; display: flex; align-items: center; justify-content: center;">
                Click Start to begin
            </div>
            <div id="colorButtons" style="display: flex; justify-content: center; flex-wrap: wrap; gap: 10px;"></div>
            <button onclick="startColorGame()" style="margin-top: 2rem; padding: 10px 20px; background: linear-gradient(135deg, #c5a1e8, #ffab91); border: none; border-radius: 12px; color: white; font-weight: bold; cursor: pointer;">Start Game</button>
        </div>
    `;

    const display = document.getElementById('colorWordDisplay');
    const buttonsDiv = document.getElementById('colorButtons');
    let isGameRunning = false;
    let correctAnswerIndex = -1;

    // Create color buttons
    const buttonElements = colors.map((color, index) => {
        const btn = document.createElement('button');
        btn.className = 'color-btn';
        btn.textContent = color.label;
        btn.style.background = color.hex;
        btn.onclick = () => {
            if (isGameRunning) {
                checkColorAnswer(index, correctAnswerIndex);
            }
        };
        buttonsDiv.appendChild(btn);
        return btn;
    });

    window.startColorGame = function() {
        isGameRunning = true;
        display.textContent = '';
        showNextColorChallenge();
    };

    function showNextColorChallenge() {
        // Pick a word color and a display color (MUST BE DIFFERENT for Stroop effect)
        let wordColorIdx = Math.floor(Math.random() * colors.length);
        let displayColorIdx = Math.floor(Math.random() * colors.length);

        // Ensure they're different
        while (displayColorIdx === wordColorIdx) {
            displayColorIdx = Math.floor(Math.random() * colors.length);
        }

        correctAnswerIndex = displayColorIdx;

        const wordColor = colors[wordColorIdx];
        const displayColor = colors[displayColorIdx];

        // Show the word in the WRONG color (Stroop effect)
        display.textContent = wordColor.label;
        display.style.color = displayColor.hex;

        // Shuffle button order
        const shuffled = [...Array(colors.length).keys()].sort(() => Math.random() - 0.5);
        shuffled.forEach(i => {
            buttonsDiv.appendChild(buttonElements[i]);
        });
    }

    window.checkColorAnswer = function(selectedIndex, correctIndex) {
        if (selectedIndex === correctIndex) {
            // CORRECT
            buttonElements[selectedIndex].style.background = '#2ecc71';
            showToast('✅ Correct!', 'success');

            setTimeout(() => {
                buttonElements[selectedIndex].style.background = colors[selectedIndex].hex;
                app.gameState.colorLevel++;
                document.getElementById('colorLevel').textContent = app.gameState.colorLevel;
                showNextColorChallenge();
            }, 500);
        } else {
            // WRONG
            buttonElements[selectedIndex].style.background = '#e74c3c';
            showToast('❌ Wrong! Try again.', 'error');

            setTimeout(() => {
                buttonElements[selectedIndex].style.background = colors[selectedIndex].hex;
            }, 500);
        }
    };

    showToast('Read the COLOR of the text, not the word itself! 🎨');
}

// ===== QUOTES MODULE =====
const quotesData = {
    emotional: [
        { text: "It's okay not to be okay. Healing takes time.", author: "Unknown" },
        { text: "Your feelings are valid. You don't need permission to feel.", author: "Unknown" },
        { text: "Sometimes the strongest people are the ones who cry behind closed doors.", author: "Unknown" },
        { text: "Healing doesn't mean the damage never existed. It means the damage no longer controls our lives.", author: "Akshay Dubey" },
        { text: "You are allowed to be both a masterpiece and a work in progress.", author: "Sophia Bush" },
        { text: "What you're feeling is not a burden; it's a part of your journey.", author: "Unknown" },
        { text: "Be proud of how you've been handling these past few months.", author: "Unknown" }
    ],
    motivational: [
        { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
        { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
        { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
        { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
        { text: "Your time is limited, don't waste it living someone else's life.", author: "Steve Jobs" },
        { text: "Hardships often prepare ordinary people for an extraordinary destiny.", author: "C.S. Lewis" },
        { text: "The future depends on what you do today.", author: "Mahatma Gandhi" }
    ],
    calm: [
        { text: "Breathe. Let go. And remind yourself that this very moment is the only one you know you have for sure.", author: "Oprah Winfrey" },
        { text: "Peace begins with a smile.", author: "Mother Teresa" },
        { text: "The present moment is filled with joy and happiness. If you are attentive, you will see it.", author: "Thich Nhat Hanh" },
        { text: "In the midst of movement and chaos, keep stillness inside of you.", author: "Deepak Chopra" },
        { text: "Calm mind brings inner strength and self-confidence.", author: "Dalai Lama" },
        { text: "To understand everything is to forgive everything.", author: "Gautama Buddha" },
        { text: "Nature does not hurry, yet everything is accomplished.", author: "Lao Tzu" }
    ],
    happiness: [
        { text: "Happiness is not something ready-made. It comes from your own actions.", author: "Dalai Lama" },
        { text: "The happiest people don't have the best of everything, they make the best of everything.", author: "Unknown" },
        { text: "Count your rainbows, not your thunderstorms.", author: "Alyssa Knight" },
        { text: "Joy is not in things; it is in us.", author: "Richard Wagner" },
        { text: "Happiness is when what you think, what you say, and what you do are in harmony.", author: "Mahatma Gandhi" },
        { text: "For every minute you are angry you lose sixty seconds of happiness.", author: "Ralph Waldo Emerson" },
        { text: "The most important thing is to enjoy your life—to be happy—it's all that matters.", author: "Audrey Hepburn" }
    ],
    focus: [
        { text: "Where focus goes, energy flows.", author: "Tony Robbins" },
        { text: "The successful warrior is the average man, with laser-like focus.", author: "Bruce Lee" },
        { text: "Starve your distractions, feed your focus.", author: "Unknown" },
        { text: "Concentrate all your thoughts upon the work at hand.", author: "Alexander Graham Bell" },
        { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
        { text: "Simplicity is the ultimate sophistication.", author: "Leonardo da Vinci" },
        { text: "One way to keep momentum going is to have constantly greater goals.", author: "Michael Korda" }
    ],
    sleep: [
        { text: "Sleep is the best meditation.", author: "Dalai Lama" },
        { text: "Let your worries slip away with each breath. Rest is coming.", author: "Unknown" },
        { text: "The night is here to calm your mind and heal your soul.", author: "Unknown" },
        { text: "Sleep is the golden chain that ties health and our bodies together.", author: "Thomas Dekker" },
        { text: "Rest when you're weary. Refresh and renew yourself.", author: "Ralph Marston" },
        { text: "Your future depends on your dreams, so go to sleep.", author: "Mesut Barazany" },
        { text: "A well-spent day brings happy sleep.", author: "Leonardo da Vinci" }
    ],
    selflove: [
        { text: "Love yourself first and everything else falls into line.", author: "Lucille Ball" },
        { text: "You yourself, as much as anybody in the entire universe, deserve your love and affection.", author: "Buddha" },
        { text: "Self-love is not selfish; you cannot truly love another until you know how to love yourself.", author: "Unknown" },
        { text: "Be gentle with yourself. You're doing the best you can.", author: "Unknown" },
        { text: "You are enough. You are so enough. It is unbelievable how enough you are.", author: "Sierra Boggess" },
        { text: "To love oneself is the beginning of a lifelong romance.", author: "Oscar Wilde" },
        { text: "Own who you are.", author: "Unknown" }
    ]
};

let currentQuoteCategory = 'emotional';
let currentQuoteIndex = 0;
let savedQuotes = JSON.parse(localStorage.getItem('savedQuotes')) || [];

function filterQuotes(category) {
    currentQuoteCategory = category;
    currentQuoteIndex = 0;
    
    // Update active button
    document.querySelectorAll('.quote-category-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.category === category) {
            btn.classList.add('active');
        }
    });
    
    // Display first quote from category
    displayQuote();
}

function displayQuote() {
    const quotes = quotesData[currentQuoteCategory];
    const quote = quotes[currentQuoteIndex];
    
    const quoteContent = document.querySelector('.quote-content');
    const quoteText = document.getElementById('quoteText');
    const quoteAuthor = document.getElementById('quoteAuthor');
    
    // Fade out
    quoteContent.style.opacity = '0';
    quoteContent.style.transform = 'translateY(10px)';
    
    setTimeout(() => {
        quoteText.textContent = quote.text;
        quoteAuthor.textContent = `— ${quote.author}`;
        
        // Fade in
        quoteContent.style.opacity = '1';
        quoteContent.style.transform = 'translateY(0)';
    }, 300);
}

function nextQuote() {
    const quotes = quotesData[currentQuoteCategory];
    currentQuoteIndex = (currentQuoteIndex + 1) % quotes.length;
    displayQuote();
}

function randomQuote() {
    const categories = Object.keys(quotesData);
    const randomCat = categories[Math.floor(Math.random() * categories.length)];
    const quotes = quotesData[randomCat];
    const randomIdx = Math.floor(Math.random() * quotes.length);
    
    currentQuoteCategory = randomCat;
    currentQuoteIndex = randomIdx;
    
    // Update active button
    document.querySelectorAll('.quote-category-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.category === randomCat) {
            btn.classList.add('active');
        }
    });
    
    displayQuote();
}

function copyQuote() {
    const quotes = quotesData[currentQuoteCategory];
    const quote = quotes[currentQuoteIndex];
    const text = `"${quote.text}" — ${quote.author}`;
    
    navigator.clipboard.writeText(text).then(() => {
        showToast('✓ Quote copied to clipboard!', 'success');
    }).catch(() => {
        showToast('⚠ Could not copy quote', 'error');
    });
}

function saveQuote() {
    const quotes = quotesData[currentQuoteCategory];
    const quote = quotes[currentQuoteIndex];
    
    // Check if already saved
    const exists = savedQuotes.some(q => q.text === quote.text);
    if (exists) {
        showToast('⚠ Quote already saved!', 'warning');
        return;
    }
    
    savedQuotes.push({
        ...quote,
        category: currentQuoteCategory,
        savedAt: new Date().toISOString()
    });
    
    localStorage.setItem('savedQuotes', JSON.stringify(savedQuotes));
    displaySavedQuotes();
    showToast('✓ Quote saved!', 'success');
}

function displaySavedQuotes() {
    const grid = document.getElementById('savedQuotesGrid');
    if (!grid) return;
    
    if (savedQuotes.length === 0) {
        grid.innerHTML = '<p class="no-saved">No saved quotes yet. Click the heart button to save your favorites!</p>';
        return;
    }
    
    grid.innerHTML = savedQuotes.map((quote, index) => `
        <div class="saved-quote-card">
            <p class="saved-quote-text">"${quote.text}"</p>
            <p class="saved-quote-author">— ${quote.author}</p>
            <div class="saved-quote-category">${quote.category}</div>
            <button class="delete-quote-btn" onclick="deleteSavedQuote(${index})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `).join('');
}

function deleteSavedQuote(index) {
    savedQuotes.splice(index, 1);
    localStorage.setItem('savedQuotes', JSON.stringify(savedQuotes));
    displaySavedQuotes();
    showToast('✓ Quote removed', 'success');
}

function initQuotesModule() {
    currentQuoteCategory = 'emotional';
    currentQuoteIndex = 0;
    displayQuote();
    displaySavedQuotes();
}

// ===== MOOD JOURNAL =====
function selectMood(mood) {
    // Remove previous selection
    document.querySelectorAll('.mood-emoji').forEach(e => e.classList.remove('selected'));

    // Add selection to clicked mood
    document.querySelector(`[data-mood="${mood}"]`).classList.add('selected');

    app.selectedMood = mood;
    updateCurrentMood(mood);
    showToast(`You're feeling ${mood} 👍`);
}

function saveMoodEntry() {
    if (!app.selectedMood) {
        showToast('⚠ Select a mood first', 'warning');
        return;
    }

    const note = document.getElementById('moodNote').value.trim();
    const entry = {
        mood: app.selectedMood,
        note: note,
        date: new Date().toISOString(),
        timestamp: Date.now()
    };

    // Get existing entries
    let entries = JSON.parse(localStorage.getItem('moodEntries') || '[]');
    entries.unshift(entry);

    // Keep only last 50 entries
    if (entries.length > 50) {
        entries = entries.slice(0, 50);
    }

    // Save to localStorage
    localStorage.setItem('moodEntries', JSON.stringify(entries));

    // Clear form
    document.getElementById('moodNote').value = '';
    document.querySelectorAll('.mood-emoji').forEach(e => e.classList.remove('selected'));
    app.selectedMood = null;

    // Update UI
    loadMoodHistory();
    updateCurrentMood('happy');

    showToast('✅ Mood entry saved! Keep up the tracking.');
}

function loadMoodHistory() {
    const entries = JSON.parse(localStorage.getItem('moodEntries') || '[]');
    const historyList = document.getElementById('moodHistoryList');

    if (!historyList) return;

    if (entries.length === 0) {
        historyList.innerHTML = '<p style="text-align: center; color: #718096; padding: 2rem;">No mood entries yet. Start tracking to see your history!</p>';
        return;
    }

    historyList.innerHTML = entries.slice(0, 10).map(entry => {
        const date = new Date(entry.date);
        const dateStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        return `
            <div class="mood-entry">
                <div class="mood-entry-header">
                    <span class="mood-entry-emoji">${app.moodEmojis[entry.mood]}</span>
                    <span class="mood-entry-date">${dateStr}</span>
                </div>
                ${entry.note ? `<div class="mood-entry-note">"${entry.note}"</div>` : ''}
            </div>
        `;
    }).join('');
}

console.log('✅ Calm Zone JS loaded successfully');
