// Calm Zone - Main JavaScript File

// Global Variables
let selectedMood = null;
let moodChart = null;
let useBackend = false; // Set to true if using Django backend

// Motivational Quotes
const motivationalQuotes = [
    "Take a moment for yourself today. You deserve this peace.",
    "Every breath is a new beginning.",
    "You are stronger than you think.",
    "Peace begins with a mindful moment.",
    "Your mental health matters.",
    "Embrace the calm within you.",
    "Today is a gift, that's why it's called the present.",
    "You are capable of amazing things.",
    "Rest is not a luxury, it's a necessity.",
    "Your well-being is worth prioritizing."
];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Check if we're using backend
    useBackend = window.location.pathname.includes('/api/') || window.location.hostname !== 'localhost';
    
    // Load saved mood entries
    loadMoodHistory();
    
    // Update motivational quote
    updateMotivationalQuote();
    
    // Initialize mood chart
    initializeMoodChart();
    
    // Update suggestions based on mood data
    updateSuggestions();
    
    // Set up periodic quote updates
    setInterval(updateMotivationalQuote, 30000); // Update every 30 seconds
    
    // Check for daily mood prompt
    checkDailyMoodPrompt();
}

// Mood Journal Functions
function selectMood(mood) {
    // Remove previous selection
    document.querySelectorAll('.mood-emoji').forEach(emoji => {
        emoji.classList.remove('selected');
    });
    
    // Add selection to clicked mood
    const selectedEmoji = document.querySelector(`[data-mood="${mood}"]`);
    selectedEmoji.classList.add('selected');
    
    selectedMood = mood;
    
    // Update current mood indicator
    updateCurrentMood(mood);
}

function updateCurrentMood(mood) {
    const moodIndicator = document.getElementById('currentMood');
    const moodEmojis = {
        happy: '😊',
        calm: '😌',
        anxious: '😰',
        sad: '😢',
        excited: '🤗',
        tired: '😴'
    };
    
    moodIndicator.textContent = `Current mood: ${moodEmojis[mood]} ${mood.charAt(0).toUpperCase() + mood.slice(1)}`;
}

async function saveMoodEntry() {
    if (!selectedMood) {
        showMessage('Please select a mood first', 'warning');
        return;
    }
    
    const note = document.getElementById('moodNote').value;
    const entry = {
        mood: selectedMood,
        note: note,
        date: new Date().toISOString(),
        timestamp: Date.now()
    };
    
    try {
        if (useBackend) {
            // Save to Django backend
            const response = await fetch('/api/mood-entries/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken')
                },
                body: JSON.stringify(entry)
            });
            
            if (!response.ok) throw new Error('Failed to save entry');
            const result = await response.json();
            entry.id = result.entry.id;
        } else {
            // Save to localStorage
            let entries = JSON.parse(localStorage.getItem('moodEntries') || '[]');
            entries.unshift(entry); // Add to beginning
            
            // Keep only last 30 entries
            if (entries.length > 30) {
                entries = entries.slice(0, 30);
            }
            
            localStorage.setItem('moodEntries', JSON.stringify(entries));
        }
        
        // Clear form
        document.getElementById('moodNote').value = '';
        document.querySelectorAll('.mood-emoji').forEach(emoji => {
            emoji.classList.remove('selected');
        });
        selectedMood = null;
        
        // Update UI
        loadMoodHistory();
        updateMoodChart();
        updateSuggestions();
        
        // Show success message
        showMessage('Mood entry saved successfully!', 'success');
        
    } catch (error) {
        console.error('Error saving mood entry:', error);
        showMessage('Failed to save entry. Please try again.', 'warning');
    }
}

async function loadMoodHistory() {
    const historyList = document.getElementById('moodHistoryList');
    
    try {
        let entries = [];
        
        if (useBackend) {
            // Load from Django backend
            const response = await fetch('/api/mood-entries/');
            if (response.ok) {
                const data = await response.json();
                entries = data.entries || [];
            }
        } else {
            // Load from localStorage
            entries = JSON.parse(localStorage.getItem('moodEntries') || '[]');
        }
        
        if (entries.length === 0) {
            historyList.innerHTML = '<p style="text-align: center; color: var(--text-light);">No mood entries yet. Start tracking your mood!</p>';
            return;
        }
        
        const moodEmojis = {
            happy: '😊',
            calm: '😌',
            anxious: '😰',
            sad: '😢',
            excited: '🤗',
            tired: '😴'
        };
        
        historyList.innerHTML = entries.slice(0, 10).map(entry => {
            const date = new Date(entry.date);
            const dateStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            
            return `
                <div class="mood-entry">
                    <div class="mood-entry-header">
                        <span class="mood-entry-emoji">${moodEmojis[entry.mood]}</span>
                        <span class="mood-entry-date">${dateStr}</span>
                    </div>
                    ${entry.note ? `<div class="mood-entry-note">${entry.note}</div>` : ''}
                </div>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error loading mood history:', error);
        historyList.innerHTML = '<p style="text-align: center; color: var(--text-light);">Error loading mood history.</p>';
    }
}

// Relaxation Games Functions
function openGame(gameType) {
    const modal = document.getElementById('gameModal');
    const gameContainer = document.getElementById('gameContainer');
    const gameTitle = document.getElementById('gameTitle');
    
    // Set game title
    const gameTitles = {
        breathing: 'Breathing Exercise',
        bubble: 'Bubble Pop',
        memory: 'Memory Match',
        colors: 'Color Therapy',
        puzzle: 'Tile Puzzle',
        meditation: 'Meditation Timer'
    };
    
    gameTitle.textContent = gameTitles[gameType];
    
    // Load game content
    gameContainer.innerHTML = getGameContent(gameType);
    
    // Initialize game
    initializeGame(gameType);
    
    // Show modal
    modal.classList.add('show');
}

function closeGame() {
    const modal = document.getElementById('gameModal');
    modal.classList.remove('show');
    
    // Clean up any game intervals
    if (window.gameInterval) {
        clearInterval(window.gameInterval);
    }
}

function getGameContent(gameType) {
    const gameContents = {
        breathing: `
            <div class="breathing-game">
                <div class="breathing-circle" id="breathingCircle"></div>
                <div class="breathing-text" id="breathingText">Click to start breathing exercise</div>
                <button class="start-breathing-btn" onclick="startBreathingExercise()">Start Breathing</button>
            </div>
        `,
        bubble: `
            <div class="bubble-game" id="bubbleGame">
                <div class="game-info">
                    <p>Click the bubbles to pop them!</p>
                    <p>Score: <span id="bubbleScore">0</span></p>
                </div>
            </div>
        `,
        memory: `
            <div class="memory-game">
                <div class="game-info">
                    <p>Match the pairs!</p>
                    <p>Moves: <span id="memoryMoves">0</span></p>
                </div>
                <div class="memory-grid" id="memoryGrid"></div>
            </div>
        `,
        colors: `
            <div class="color-game">
                <div class="game-info">
                    <p>Click the colors in the order shown</p>
                    <p>Level: <span id="colorLevel">1</span></p>
                </div>
                <div class="color-sequence" id="colorSequence"></div>
                <div class="color-buttons" id="colorButtons"></div>
            </div>
        `,
        puzzle: `
            <div class="puzzle-game">
                <div class="game-info">
                    <p>Arrange the tiles in order</p>
                    <p>Moves: <span id="puzzleMoves">0</span></p>
                </div>
                <div class="puzzle-grid" id="puzzleGrid"></div>
            </div>
        `,
        meditation: `
            <div class="meditation-game">
                <div class="meditation-timer" id="meditationTimer">5:00</div>
                <div class="meditation-text">Find a comfortable position and focus on your breath</div>
                <div class="meditation-controls">
                    <button onclick="startMeditation(5)">5 min</button>
                    <button onclick="startMeditation(10)">10 min</button>
                    <button onclick="startMeditation(15)">15 min</button>
                </div>
            </div>
        `
    };
    
    return gameContents[gameType];
}

function initializeGame(gameType) {
    switch(gameType) {
        case 'bubble':
            initializeBubbleGame();
            break;
        case 'memory':
            initializeMemoryGame();
            break;
        case 'colors':
            initializeColorGame();
            break;
        case 'puzzle':
            initializePuzzleGame();
            break;
    }
}

// Breathing Exercise Game
function startBreathingExercise() {
    const circle = document.getElementById('breathingCircle');
    const text = document.getElementById('breathingText');
    let phase = 0;
    
    const phases = [
        { duration: 4000, text: 'Breathe In', scale: 1.5 },
        { duration: 7000, text: 'Hold', scale: 1.5 },
        { duration: 8000, text: 'Breathe Out', scale: 1 },
        { duration: 1000, text: 'Rest', scale: 1 }
    ];
    
    function runPhase() {
        const currentPhase = phases[phase];
        circle.style.transform = `scale(${currentPhase.scale})`;
        text.textContent = currentPhase.text;
        
        setTimeout(() => {
            phase = (phase + 1) % phases.length;
            runPhase();
        }, currentPhase.duration);
    }
    
    runPhase();
}

// Bubble Pop Game
function initializeBubbleGame() {
    const gameContainer = document.getElementById('bubbleGame');
    let score = 0;
    
    function createBubble() {
        const bubble = document.createElement('div');
        bubble.className = 'bubble';
        bubble.style.left = Math.random() * 80 + 10 + '%';
        bubble.style.animationDuration = (Math.random() * 3 + 2) + 's';
        bubble.style.width = bubble.style.height = (Math.random() * 40 + 30) + 'px';
        
        bubble.addEventListener('click', function() {
            score++;
            document.getElementById('bubbleScore').textContent = score;
            bubble.remove();
        });
        
        gameContainer.appendChild(bubble);
        
        // Remove bubble when animation ends
        setTimeout(() => {
            if (bubble.parentNode) {
                bubble.remove();
            }
        }, 5000);
    }
    
    // Create bubbles periodically
    window.gameInterval = setInterval(createBubble, 1000);
    
    // Add game-specific styles
    if (!document.getElementById('bubbleGameStyles')) {
        const style = document.createElement('style');
        style.id = 'bubbleGameStyles';
        style.textContent = `
            .bubble-game {
                position: relative;
                height: 400px;
                overflow: hidden;
            }
            .bubble {
                position: absolute;
                bottom: -50px;
                background: radial-gradient(circle, rgba(168, 213, 232, 0.6), rgba(200, 182, 219, 0.4));
                border-radius: 50%;
                cursor: pointer;
                animation: float-up linear;
                transition: transform 0.1s;
            }
            .bubble:hover {
                transform: scale(1.1);
            }
            .bubble:active {
                transform: scale(0.9);
            }
            @keyframes float-up {
                to {
                    transform: translateY(-450px);
                }
            }
            .game-info {
                text-align: center;
                margin-bottom: 1rem;
            }
        `;
        document.head.appendChild(style);
    }
}

// Memory Match Game
function initializeMemoryGame() {
    const grid = document.getElementById('memoryGrid');
    const symbols = ['🌸', '🌺', '🌻', '🌷', '🌹', '🌼', '🌵', '🌾'];
    const cards = [...symbols, ...symbols];
    let moves = 0;
    let flippedCards = [];
    let matchedPairs = 0;
    
    // Shuffle cards
    cards.sort(() => Math.random() - 0.5);
    
    // Create grid
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(4, 1fr)';
    grid.style.gap = '10px';
    
    cards.forEach((symbol, index) => {
        const card = document.createElement('div');
        card.className = 'memory-card';
        card.dataset.symbol = symbol;
        card.dataset.index = index;
        card.textContent = '?';
        card.style.cssText = `
            width: 80px;
            height: 80px;
            background: var(--gradient-soft);
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 2rem;
            cursor: pointer;
            transition: transform 0.3s;
        `;
        
        card.addEventListener('click', function() {
            if (flippedCards.length < 2 && !flippedCards.includes(this)) {
                this.textContent = symbol;
                this.style.transform = 'rotateY(180deg)';
                flippedCards.push(this);
                
                if (flippedCards.length === 2) {
                    moves++;
                    document.getElementById('memoryMoves').textContent = moves;
                    
                    setTimeout(() => {
                        if (flippedCards[0].dataset.symbol === flippedCards[1].dataset.symbol) {
                            flippedCards[0].style.visibility = 'hidden';
                            flippedCards[1].style.visibility = 'hidden';
                            matchedPairs++;
                            
                            if (matchedPairs === symbols.length) {
                                showMessage('Congratulations! You won!', 'success');
                            }
                        } else {
                            flippedCards[0].textContent = '?';
                            flippedCards[1].textContent = '?';
                            flippedCards[0].style.transform = '';
                            flippedCards[1].style.transform = '';
                        }
                        
                        flippedCards = [];
                    }, 1000);
                }
            }
        });
        
        grid.appendChild(card);
    });
}

// Color Therapy Game
function initializeColorGame() {
    const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
    const sequenceContainer = document.getElementById('colorSequence');
    const buttonsContainer = document.getElementById('colorButtons');
    let sequence = [];
    let playerSequence = [];
    let level = 1;
    
    // Create color buttons
    colors.forEach(color => {
        const button = document.createElement('button');
        button.className = 'color-btn';
        button.dataset.color = color;
        button.style.cssText = `
            width: 60px;
            height: 60px;
            background: ${color};
            border: none;
            border-radius: 10px;
            margin: 5px;
            cursor: pointer;
            transition: transform 0.2s;
        `;
        
        button.addEventListener('click', function() {
            const color = this.dataset.color;
            playerSequence.push(color);
            
            this.style.transform = 'scale(0.9)';
            setTimeout(() => {
                this.style.transform = '';
            }, 200);
            
            checkSequence();
        });
        
        buttonsContainer.appendChild(button);
    });
    
    function addToSequence() {
        const randomColor = colors[Math.floor(Math.random() * colors.length)];
        sequence.push(randomColor);
        playerSequence = [];
        showSequence();
    }
    
    function showSequence() {
        sequenceContainer.innerHTML = '';
        let index = 0;
        
        const interval = setInterval(() => {
            if (index < sequence.length) {
                const colorBox = document.createElement('div');
                colorBox.style.cssText = `
                    width: 40px;
                    height: 40px;
                    background: ${sequence[index]};
                    border-radius: 5px;
                    display: inline-block;
                    margin: 2px;
                `;
                sequenceContainer.appendChild(colorBox);
                index++;
            } else {
                clearInterval(interval);
            }
        }, 600);
    }
    
    function checkSequence() {
        const currentIndex = playerSequence.length - 1;
        
        if (playerSequence[currentIndex] !== sequence[currentIndex]) {
            showMessage('Wrong sequence! Try again.', 'warning');
            playerSequence = [];
            setTimeout(showSequence, 2000);
            return;
        }
        
        if (playerSequence.length === sequence.length) {
            level++;
            document.getElementById('colorLevel').textContent = level;
            showMessage('Level complete!', 'success');
            setTimeout(addToSequence, 1500);
        }
    }
    
    // Start game
    addToSequence();
}

// Tile Puzzle Game
function initializePuzzleGame() {
    const grid = document.getElementById('puzzleGrid');
    const size = 3;
    let tiles = [];
    let moves = 0;
    let emptyPos = size * size - 1;
    
    // Initialize tiles
    for (let i = 0; i < size * size - 1; i++) {
        tiles.push(i + 1);
    }
    tiles.push(null); // Empty tile
    
    // Shuffle tiles
    for (let i = 0; i < 100; i++) {
        const possibleMoves = getPossibleMoves(emptyPos, size);
        const randomMove = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
        
        // Swap tiles
        [tiles[emptyPos], tiles[randomMove]] = [tiles[randomMove], tiles[emptyPos]];
        emptyPos = randomMove;
    }
    
    function getPossibleMoves(pos, size) {
        const moves = [];
        const row = Math.floor(pos / size);
        const col = pos % size;
        
        if (row > 0) moves.push(pos - size); // Up
        if (row < size - 1) moves.push(pos + size); // Down
        if (col > 0) moves.push(pos - 1); // Left
        if (col < size - 1) moves.push(pos + 1); // Right
        
        return moves;
    }
    
    function renderPuzzle() {
        grid.innerHTML = '';
        grid.style.display = 'grid';
        grid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
        grid.style.gap = '5px';
        
        tiles.forEach((tile, index) => {
            const tileElement = document.createElement('div');
            tileElement.style.cssText = `
                width: 80px;
                height: 80px;
                background: ${tile ? 'var(--gradient-soft)' : 'transparent'};
                border-radius: 10px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1.5rem;
                font-weight: bold;
                cursor: ${tile ? 'pointer' : 'default'};
                color: ${tile ? 'white' : 'transparent'};
            `;
            
            if (tile) {
                tileElement.textContent = tile;
                tileElement.addEventListener('click', function() {
                    const possibleMoves = getPossibleMoves(emptyPos, size);
                    
                    if (possibleMoves.includes(index)) {
                        // Swap tiles
                        [tiles[emptyPos], tiles[index]] = [tiles[index], tiles[emptyPos]];
                        emptyPos = index;
                        moves++;
                        document.getElementById('puzzleMoves').textContent = moves;
                        renderPuzzle();
                        
                        // Check if puzzle is solved
                        if (checkWin()) {
                            showMessage('Puzzle solved! Great job!', 'success');
                        }
                    }
                });
            }
            
            grid.appendChild(tileElement);
        });
    }
    
    function checkWin() {
        for (let i = 0; i < tiles.length - 1; i++) {
            if (tiles[i] !== i + 1) return false;
        }
        return tiles[tiles.length - 1] === null;
    }
    
    renderPuzzle();
}

// Meditation Timer
function startMeditation(minutes) {
    let seconds = minutes * 60;
    const timerElement = document.getElementById('meditationTimer');
    
    if (window.gameInterval) {
        clearInterval(window.gameInterval);
    }
    
    window.gameInterval = setInterval(() => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        timerElement.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
        
        if (seconds === 0) {
            clearInterval(window.gameInterval);
            showMessage('Meditation session complete!', 'success');
            timerElement.textContent = 'Done!';
        }
        
        seconds--;
    }, 1000);
}

// Smart Features Functions
function updateMotivationalQuote() {
    const quoteElement = document.getElementById('motivationalQuote');
    const randomQuote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];
    quoteElement.textContent = randomQuote;
}

function showMoodPrompt() {
    // Scroll to mood journal
    document.querySelector('.mood-journal-section').scrollIntoView({ 
        behavior: 'smooth' 
    });
    
    // Highlight mood selector
    const moodSelector = document.querySelector('.mood-selector');
    moodSelector.style.animation = 'pulse 2s ease-in-out 3';
    
    setTimeout(() => {
        moodSelector.style.animation = '';
    }, 6000);
}

function checkDailyMoodPrompt() {
    const lastPrompt = localStorage.getItem('lastMoodPrompt');
    const today = new Date().toDateString();
    
    if (lastPrompt !== today) {
        setTimeout(() => {
            showMoodPrompt();
            localStorage.setItem('lastMoodPrompt', today);
        }, 3000);
    }
}

function openRandomActivity() {
    const activities = ['breathing', 'bubble', 'memory', 'colors', 'puzzle', 'meditation'];
    const randomActivity = activities[Math.floor(Math.random() * activities.length)];
    openGame(randomActivity);
}

async function initializeMoodChart() {
    const ctx = document.getElementById('moodChart').getContext('2d');
    
    try {
        let entries = [];
        
        if (useBackend) {
            // Load from backend
            const response = await fetch('/api/mood-analytics/');
            if (response.ok) {
                const data = await response.json();
                entries = data.daily_moods || [];
            }
        } else {
            // Load from localStorage
            entries = JSON.parse(localStorage.getItem('moodEntries') || '[]');
        }
        
        // Process data for chart
        const last7Days = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toDateString();
            last7Days.push(dateStr);
        }
        
        const chartData = last7Days.map(date => {
            if (useBackend) {
                const dayData = entries.find(entry => entry.date === date);
                return dayData ? dayData.score : 0;
            } else {
                const dayEntries = entries.filter(entry => 
                    new Date(entry.date).toDateString() === date
                );
                
                if (dayEntries.length === 0) return 0;
                
                // Calculate mood score (positive moods get higher scores)
                const moodScores = {
                    happy: 5,
                    excited: 4,
                    calm: 3,
                    tired: 2,
                    anxious: 1,
                    sad: 0
                };
                
                const avgScore = dayEntries.reduce((sum, entry) => 
                    sum + moodScores[entry.mood], 0
                ) / dayEntries.length;
                
                return avgScore;
            }
        });
        
        moodChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: last7Days.map(date => new Date(date).toLocaleDateString('en', { weekday: 'short' })),
                datasets: [{
                    label: 'Mood Trend',
                    data: chartData,
                    borderColor: 'rgb(168, 213, 232)',
                    backgroundColor: 'rgba(168, 213, 232, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 5,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });
        
    } catch (error) {
        console.error('Error initializing mood chart:', error);
    }
}

function updateMoodChart() {
    if (moodChart) {
        moodChart.destroy();
        initializeMoodChart();
    }
}

async function updateSuggestions() {
    const suggestionsList = document.getElementById('suggestionsList');
    
    try {
        let entries = [];
        
        if (useBackend) {
            const response = await fetch('/api/mood-entries/');
            if (response.ok) {
                const data = await response.json();
                entries = data.entries || [];
            }
        } else {
            entries = JSON.parse(localStorage.getItem('moodEntries') || '[]');
        }
        
        if (entries.length === 0) {
            suggestionsList.innerHTML = '<p>Start tracking your mood to get personalized suggestions!</p>';
            return;
        }
        
        // Analyze recent moods
        const recentEntries = entries.slice(0, 5);
        const moodCounts = {};
        
        recentEntries.forEach(entry => {
            moodCounts[entry.mood] = (moodCounts[entry.mood] || 0) + 1;
        });
        
        const dominantMood = Object.keys(moodCounts).reduce((a, b) => 
            moodCounts[a] > moodCounts[b] ? a : b
        );
        
        const suggestions = getSuggestionsForMood(dominantMood);
        
        suggestionsList.innerHTML = suggestions.map(suggestion => `
            <div class="suggestion-item">
                <i class="${suggestion.icon}"></i>
                <span>${suggestion.text}</span>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error updating suggestions:', error);
        suggestionsList.innerHTML = '<p>Unable to load suggestions.</p>';
    }
}

function getSuggestionsForMood(mood) {
    const suggestions = {
        anxious: [
            { icon: 'fas fa-wind', text: 'Try the breathing exercise to calm your mind' },
            { icon: 'fas fa-music', text: 'Listen to calming ocean sounds' },
            { icon: 'fas fa-gamepad', text: 'Play a gentle bubble pop game' }
        ],
        sad: [
            { icon: 'fas fa-music', text: 'Listen to uplifting lo-fi music' },
            { icon: 'fas fa-gamepad', text: 'Try the color therapy game' },
            { icon: 'fas fa-heart', text: 'Write about your feelings in the mood journal' }
        ],
        tired: [
            { icon: 'fas fa-coffee', text: 'Listen to cafe ambience sounds' },
            { icon: 'fas fa-om', text: 'Try a 5-minute meditation' },
            { icon: 'fas fa-wind', text: 'Do a gentle breathing exercise' }
        ],
        happy: [
            { icon: 'fas fa-gamepad', text: 'Celebrate with a fun memory game' },
            { icon: 'fas fa-music', text: 'Enjoy some cheerful Bollywood instrumentals' },
            { icon: 'fas fa-heart', text: 'Share your positive mood in your journal' }
        ],
        calm: [
            { icon: 'fas fa-om', text: 'Deepen your calm with meditation' },
            { icon: 'fas fa-music', text: 'Enhance peace with forest sounds' },
            { icon: 'fas fa-puzzle-piece', text: 'Try the tile puzzle for gentle focus' }
        ],
        excited: [
            { icon: 'fas fa-gamepad', text: 'Channel energy into the memory game' },
            { icon: 'fas fa-music', text: 'Match your mood with upbeat music' },
            { icon: 'fas fa-heart', text: 'Document your excitement in your journal' }
        ]
    };
    
    return suggestions[mood] || suggestions.calm;
}

// Utility Functions
function showMessage(message, type = 'success') {
    const messageElement = document.getElementById('successMessage');
    const messageText = document.getElementById('successText');
    
    messageText.textContent = message;
    
    // Set background color based on type
    if (type === 'warning') {
        messageElement.style.background = 'var(--soft-pink)';
    } else {
        messageElement.style.background = 'var(--primary-green)';
    }
    
    messageElement.classList.add('show');
    
    setTimeout(() => {
        messageElement.classList.remove('show');
    }, 3000);
}

function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

// Add game styles
if (!document.getElementById('gameStyles')) {
    const style = document.createElement('style');
    style.id = 'gameStyles';
    style.textContent = `
        @keyframes pulse {
            0%, 100% {
                transform: scale(1);
            }
            50% {
                transform: scale(1.05);
            }
        }
        
        .breathing-game {
            text-align: center;
            padding: 2rem;
        }
        
        .breathing-circle {
            width: 150px;
            height: 150px;
            background: var(--gradient-soft);
            border-radius: 50%;
            margin: 2rem auto;
            transition: transform 0.5s ease-in-out;
        }
        
        .breathing-text {
            font-size: 1.2rem;
            margin-bottom: 1rem;
            color: var(--text-dark);
        }
        
        .start-breathing-btn {
            background: var(--gradient-soft);
            border: none;
            padding: 1rem 2rem;
            border-radius: 25px;
            color: white;
            font-weight: 500;
            cursor: pointer;
            transition: transform 0.3s;
        }
        
        .start-breathing-btn:hover {
            transform: scale(1.05);
        }
        
        .meditation-game {
            text-align: center;
            padding: 2rem;
        }
        
        .meditation-timer {
            font-size: 3rem;
            font-weight: bold;
            color: var(--primary-lavender);
            margin-bottom: 1rem;
        }
        
        .meditation-text {
            font-size: 1.1rem;
            color: var(--text-light);
            margin-bottom: 2rem;
        }
        
        .meditation-controls button {
            background: var(--gradient-soft);
            border: none;
            padding: 1rem 2rem;
            margin: 0.5rem;
            border-radius: 25px;
            color: white;
            font-weight: 500;
            cursor: pointer;
            transition: transform 0.3s;
        }
        
        .meditation-controls button:hover {
            transform: scale(1.05);
        }
    `;
    document.head.appendChild(style);
}
