# Calm Zone - AI Medical Voice Assistant Feature

A comprehensive mental wellness and relaxation feature designed for healthcare applications, providing users with tools for mood tracking, relaxation games, and sound therapy.

## 🌟 Features

### 📊 Mood Journal
- **Emoji-based mood selection** with visual highlighting
- **Optional text notes** for detailed mood tracking
- **LocalStorage persistence** (with optional Django backend)
- **Mood history display** in beautiful card format
- **Smooth animations** and calming color scheme

### 🎮 Relaxation Games
1. **Breathing Exercise** - Guided breathing with visual animations
2. **Bubble Pop** - Satisfying bubble popping game
3. **Memory Match** - Gentle memory card matching
4. **Color Therapy** - Calming color sequence game
5. **Tile Puzzle** - Simple sliding puzzle
6. **Meditation Timer** - Guided meditation sessions (5/10/15 min)

### 🎵 Sound Therapy
- **Nature Sounds**: Ocean waves, waterfall, birds, forest, rain, thunder
- **Music Categories**: Lo-fi beats, soft piano, Bollywood & Hollywood instrumentals
- **Ambient Sounds**: Cafe, fireplace, white noise
- **Audio Controls**: Play/pause, volume, loop functionality

### 🧠 Smart Features
- **Daily mood tracking graph** using Chart.js
- **Personalized suggestions** based on mood patterns
- **Motivational quotes** that rotate periodically
- **Quick stress relief** button for random calming activities
- **Daily mood prompts** to encourage regular tracking

## 🎨 Design Philosophy

- **Calming color palette**: Soft pastels (blue, lavender, green, pink)
- **Smooth animations**: Gentle transitions and micro-interactions
- **Card-based layout**: Modern, clean interface
- **Responsive design**: Works seamlessly on all devices
- **Accessibility**: Semantic HTML and keyboard navigation

## 🚀 Quick Start

### Frontend Only (LocalStorage)
1. Open `index.html` in your browser
2. All data is stored locally in your browser
3. No server setup required

### With Django Backend (Optional)
1. Install Django: `pip install django`
2. Run migrations: `python manage.py migrate`
3. Start server: `python manage.py runserver`
4. Open `http://localhost:8000` in your browser

## 📁 Project Structure

```
calm-zone/
├── index.html          # Main HTML structure
├── styles.css          # Calming CSS design
├── script.js           # All JavaScript functionality
├── README.md           # This file
├── manage.py           # Django management script
├── requirements.txt    # Python dependencies
└── calm_zone/         # Django app directory
    ├── __init__.py
    ├── settings.py     # Django settings
    ├── urls.py         # URL configuration
    ├── wsgi.py         # WSGI configuration
    └── views.py        # Django views
```

## 🛠️ Technology Stack

### Frontend
- **HTML5** - Semantic markup
- **CSS3** - Modern styling with animations
- **JavaScript (ES6+)** - Interactive functionality
- **Chart.js** - Mood tracking visualization
- **Font Awesome** - Beautiful icons

### Backend (Optional)
- **Django** - Python web framework
- **SQLite** - Default database
- **Django REST Framework** - API endpoints

## 🎯 Key Components

### Mood Tracking System
```javascript
// Save mood entry
function saveMoodEntry() {
    const entry = {
        mood: selectedMood,
        note: document.getElementById('moodNote').value,
        date: new Date().toISOString(),
        timestamp: Date.now()
    };
    // Store in localStorage or send to backend
}
```

### Game Engine
```javascript
// Initialize different games dynamically
function initializeGame(gameType) {
    switch(gameType) {
        case 'breathing': startBreathingExercise(); break;
        case 'bubble': initializeBubbleGame(); break;
        // ... other games
    }
}
```

### Sound Therapy
```javascript
// Play calming sounds with controls
function playSound(soundType) {
    currentAudio = new Audio(getSoundUrl(soundType));
    currentAudio.loop = isLooping;
    currentAudio.volume = volume / 100;
    currentAudio.play();
}
```

## 🌈 Customization

### Colors
Edit the CSS variables in `styles.css`:
```css
:root {
    --primary-blue: #a8d5e8;
    --primary-lavender: #c8b6db;
    --primary-green: #b8e6c8;
    /* ... more colors */
}
```

### Games
Add new games by extending the `getGameContent()` and `initializeGame()` functions in `script.js`.

### Sounds
Replace placeholder URLs in `getSoundUrl()` with actual audio files.

## 🔧 Configuration

### Audio Files
Replace the placeholder URLs in `script.js` with your actual audio files:
```javascript
function getSoundUrl(soundType) {
    return `/static/sounds/${soundType}.mp3`;
}
```

### Django Settings
Configure database and other settings in `calm_zone/settings.py`.

## 📱 Mobile Optimization

- Touch-friendly buttons and interactions
- Responsive grid layouts
- Optimized animations for mobile performance
- Proper viewport configuration

## 🌟 Special Features

### Smart Suggestions
The system analyzes mood patterns and provides personalized recommendations:
- **Anxious** → Breathing exercises, calming sounds
- **Sad** → Uplifting music, color therapy
- **Tired** → Meditation, gentle sounds
- **Happy** → Celebration games, positive journaling

### Daily Reminders
Automatic mood prompts encourage regular emotional check-ins.

### Quick Relief
One-click access to random calming activities for immediate stress relief.

## 🔒 Privacy & Security

- **LocalStorage**: Data stays on user's device
- **No tracking**: No analytics or third-party cookies
- **Secure backend**: Django provides robust security when using backend

## 🚀 Deployment

### Static Hosting
Deploy the frontend to any static hosting service:
- Netlify, Vercel, GitHub Pages
- No server configuration needed

### Django Deployment
For full backend functionality:
- Heroku, DigitalOcean, AWS
- Configure environment variables
- Set up proper database

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- Font Awesome for beautiful icons
- Chart.js for mood visualization
- Google Fonts for typography
- The healthcare community for inspiration

---

**Built with ❤️ for mental wellness and healthcare applications**
