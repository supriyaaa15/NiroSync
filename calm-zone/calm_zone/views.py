from django.shortcuts import render
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.utils.decorators import method_decorator
from django.views import View
from django.core import serializers
import json
from datetime import datetime, timedelta
import random

# Mock database for demonstration (in production, use actual Django models)
MOOD_ENTRIES = []

@method_decorator(csrf_exempt, name='dispatch')
class MoodEntryView(View):
    def get(self, request):
        """Get all mood entries"""
        return JsonResponse({'entries': MOOD_ENTRIES})
    
    def post(self, request):
        """Create a new mood entry"""
        try:
            data = json.loads(request.body)
            entry = {
                'id': len(MOOD_ENTRIES) + 1,
                'mood': data.get('mood'),
                'note': data.get('note', ''),
                'date': data.get('date', datetime.now().isoformat()),
                'timestamp': datetime.now().timestamp()
            }
            MOOD_ENTRIES.append(entry)
            return JsonResponse({'success': True, 'entry': entry}, status=201)
        except json.JSONDecodeError:
            return JsonResponse({'error': 'Invalid JSON'}, status=400)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=500)

@method_decorator(csrf_exempt, name='dispatch')
class MoodEntryDetailView(View):
    def get(self, request, entry_id):
        """Get a specific mood entry"""
        entry = next((e for e in MOOD_ENTRIES if e['id'] == entry_id), None)
        if entry:
            return JsonResponse(entry)
        return JsonResponse({'error': 'Entry not found'}, status=404)
    
    def delete(self, request, entry_id):
        """Delete a mood entry"""
        global MOOD_ENTRIES
        MOOD_ENTRIES = [e for e in MOOD_ENTRIES if e['id'] != entry_id]
        return JsonResponse({'success': True})

def mood_analytics(request):
    """Get mood analytics data"""
    if request.method == 'GET':
        # Calculate mood statistics
        mood_counts = {}
        recent_entries = MOOD_ENTRIES[:30]  # Last 30 entries
        
        for entry in recent_entries:
            mood = entry.get('mood', 'unknown')
            mood_counts[mood] = mood_counts.get(mood, 0) + 1
        
        # Calculate daily mood averages for last 7 days
        daily_moods = []
        for i in range(7):
            date = (datetime.now() - timedelta(days=i)).date()
            day_entries = [e for e in MOOD_ENTRIES 
                          if datetime.fromisoformat(e['date']).date() == date]
            
            if day_entries:
                mood_scores = {
                    'happy': 5, 'excited': 4, 'calm': 3,
                    'tired': 2, 'anxious': 1, 'sad': 0
                }
                avg_score = sum(mood_scores.get(e.get('mood', 'calm'), 3) 
                              for e in day_entries) / len(day_entries)
            else:
                avg_score = 0
            
            daily_moods.append({
                'date': date.isoformat(),
                'score': avg_score
            })
        
        return JsonResponse({
            'mood_counts': mood_counts,
            'daily_moods': list(reversed(daily_moods)),
            'total_entries': len(MOOD_ENTRIES)
        })

def calm_zone_home(request):
    """Serve the main Calm Zone page"""
    return render(request, 'calm_zone/index.html')

# Function-based views for compatibility
def mood_entries(request):
    """Handle mood entries CRUD operations"""
    if request.method == 'GET':
        view = MoodEntryView.as_view()
        return view(request)
    elif request.method == 'POST':
        view = MoodEntryView.as_view()
        return view(request)
    return JsonResponse({'error': 'Method not allowed'}, status=405)

def mood_entry_detail(request, entry_id):
    """Handle individual mood entry operations"""
    view = MoodEntryDetailView.as_view()
    return view(request, entry_id)

def get_suggestions(mood):
    """Get personalized suggestions based on mood"""
    suggestions = {
        'anxious': [
            {'icon': 'fas fa-wind', 'text': 'Try the breathing exercise to calm your mind'},
            {'icon': 'fas fa-music', 'text': 'Listen to calming ocean sounds'},
            {'icon': 'fas fa-gamepad', 'text': 'Play a gentle bubble pop game'}
        ],
        'sad': [
            {'icon': 'fas fa-music', 'text': 'Listen to uplifting lo-fi music'},
            {'icon': 'fas fa-gamepad', 'text': 'Try the color therapy game'},
            {'icon': 'fas fa-heart', 'text': 'Write about your feelings in the mood journal'}
        ],
        'tired': [
            {'icon': 'fas fa-coffee', 'text': 'Listen to cafe ambience sounds'},
            {'icon': 'fas fa-om', 'text': 'Try a 5-minute meditation'},
            {'icon': 'fas fa-wind', 'text': 'Do a gentle breathing exercise'}
        ],
        'happy': [
            {'icon': 'fas fa-gamepad', 'text': 'Celebrate with a fun memory game'},
            {'icon': 'fas fa-music', 'text': 'Enjoy some cheerful Bollywood instrumentals'},
            {'icon': 'fas fa-heart', 'text': 'Share your positive mood in your journal'}
        ],
        'calm': [
            {'icon': 'fas fa-om', 'text': 'Deepen your calm with meditation'},
            {'icon': 'fas fa-music', 'text': 'Enhance peace with forest sounds'},
            {'icon': 'fas fa-puzzle-piece', 'text': 'Try the tile puzzle for gentle focus'}
        ],
        'excited': [
            {'icon': 'fas fa-gamepad', 'text': 'Channel energy into the memory game'},
            {'icon': 'fas fa-music', 'text': 'Match your mood with upbeat music'},
            {'icon': 'fas fa-heart', 'text': 'Document your excitement in your journal'}
        ]
    }
    
    return suggestions.get(mood, suggestions['calm'])

def get_motivational_quote():
    """Get a random motivational quote"""
    quotes = [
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
    ]
    return random.choice(quotes)
