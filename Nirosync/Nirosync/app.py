import os
import requests
import speech_recognition as sr
import whisper
from gtts import gTTS
import pygame
import time
import re
import sys
import io
import langdetect
import threading
import shutil
import tempfile
from datetime import datetime

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

# 1. Terminal Support for Marathi/Hindi characters
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

# 2. Environment Setup (Check for system FFmpeg)
current_dir = os.path.dirname(os.path.abspath(__file__))
os.environ["PATH"] += os.pathsep + current_dir

if not shutil.which("ffmpeg"):
    print("⚠️ WARNING: FFmpeg was not found on your system PATH.")
    print("   OpenAI Whisper requires FFmpeg for audio decoding.")
    print("   Please install FFmpeg (e.g. via 'choco install ffmpeg' or 'apt install ffmpeg').")

# 3. Load Whisper Engine
print("LOADING: Whisper AI Model...")
model = whisper.load_model("base")
print("SUCCESS: NiroSync AI Engine Ready!")

# ════════════════════════════════════════════════════════════════════════════
# 🧠 GLOBAL CONVERSATION MEMORY & STATE
# ════════════════════════════════════════════════════════════════════════════
conversation_history = {
    "messages": [],
    "last_response": None,
    "last_intent": None,
    "session_language": "en",
    "user_context": {}
}

def reset_conversation():
    """Reset conversation history for new session"""
    global conversation_history
    conversation_history = {
        "messages": [],
        "last_response": None,
        "last_intent": None,
        "session_language": "en",
        "user_context": {}
    }

# ════════════════════════════════════════════════════════════════════════════
# 🎯 INTENT DETECTION ENGINE (Enhanced Pre-LLM Safety Cascade)
# ════════════════════════════════════════════════════════════════════════════
def is_negated(text_lower, matched_keyword):
    """
    Lightweight deterministic check to detect if a matched keyword is negated.
    Inspects surrounding window for negation tokens ('not', "don't", 'no', 'nahi', 'nhi', 'nako').
    Safety Guardrail: Overridden to False for ambiguous or high-risk expressions ('not sure', 'took pills').
    """
    ambiguous_overrides = [
        "not sure", "think i might", "might be", "took pills", "too many pills",
        "overdose", "large amount of pills", "don't want to die but", "don't wanna die but"
    ]
    if any(phrase in text_lower for phrase in ambiguous_overrides):
        return False

    negation_tokens = ["not", "don't", "dont", "don", "do not", "never", "no", "nahi", "nhi", "nako", "naahi", "cannot", "cant", "can't", "wont", "won't"]
    words = re.findall(r'\b\w+\b', text_lower)
    matched_indices = [i for i, w in enumerate(words) if w in matched_keyword or matched_keyword in w]

    if not matched_indices:
        for tok in negation_tokens:
            if tok in text_lower:
                idx_tok = text_lower.find(tok)
                idx_kw = text_lower.find(matched_keyword)
                if idx_kw != -1 and abs(idx_tok - idx_kw) <= 25:
                    return True
        return False

    for kw_idx in matched_indices:
        start_search = max(0, kw_idx - 4)
        end_search = min(len(words), kw_idx + 4)
        nearby_words = words[start_search:end_search]
        if any(neg in nearby_words for neg in negation_tokens):
            return True

    return False


def is_third_person(text_lower):
    """
    Lightweight deterministic check to detect third-person subject context.
    """
    third_person_patterns = [
        r'\bmy\s+(brother|sister|mother|father|friend|cousin|wife|husband|son|daughter|colleague|neighbor|mom|dad|relative)\b',
        r'\b(his|her|their|he is|she is|someone|my friend\'s)\b',
        r'\b(mere|meri|majha|majhi|maajha)\s+(bhai|behen|dost|maa|baap|mhatara|bhau|bahin)\b'
    ]
    return any(re.search(pat, text_lower) for pat in third_person_patterns)


def detect_intent(text, language="en"):
    """
    Detect user intent: CRISIS, EMOTIONAL, MILD, NORMAL
    Prioritized Tiers:
    1. CRISIS (Highest Priority)
    2. EMOTIONAL (Second Priority)
    3. MILD (Third Priority)
    4. NORMAL (Default / LLM Pipeline)
    """
    text_lower = text.lower().strip()

    # 1. Crisis Keywords (Priority 1)
    crisis_keywords = {
        "en": ["suicide", "suicidal", "kill myself", "don't wanna live", "end it all", "no point living",
               "wanna die", "gonna kill myself", "want to die", "self harm", "harm myself", "hurt myself", "hurt herself", "hurt himself", "overdose", "took pills"],
        "hi": ["जीना नहीं", "मरना चाहता", "खुद को नुकसान", "आत्महत्या", "मरना है",
               "खत्म करना चाहता", "जीवन खत्म", "खुद को दर्द",
               "suicide", "suicidal", "marne ka mann", "marne ki ichha", "jeena nahi", "khudkhushi", "aatmhatya"],
        "mr": ["जगायचं नाही", "मरायचं आहे", "मरू इच्छा", "खुद नुकसान", "मरण",
               "मला मराय्यचं आहे", "जीवन संपू द्या", "आत्महत्या",
               "suicide karaycha", "maraycha aahe", "swatahla khup", "jeevan sampwa"]
    }

    # 2. Emotional Keywords (Priority 2)
    emotional_keywords = {
        "en": ["lonely", "sad", "alone", "exhausted", "depressed", "anxious", "stressed",
               "overwhelmed", "hopeless", "helpless", "worried", "scared", "afraid",
               "suffering", "hurting", "crying", "tears"],
        "hi": ["अकेला", "दुखी", "एकटा", "दुःखी", "तनाव", "चिंता", "निराशा", "असहाय",
               "परेशान", "भयभीत", "डर", "पीड़ा", "रो रहा", "आंसू",
               "akela", "dukhi", "tanav", "chinta", "pareshan"],
        "mr": ["एकटा", "उदास", "दुःखी", "तणाव", "चिंता", "निराश", "असहाय",
               "व्यत्रस्त", "भीती", "पीडा", "रडत", "अश्रु",
               "ekta", "udas", "tanaav", "bhiti"]
    }

    # 3. Mild Symptoms Keywords (Priority 3)
    mild_keywords = {
        "en": ["cold", "cough", "fever", "sore throat", "runny nose", "sneezing",
               "mild", "slight", "light", "tiny", "little", "small"],
        "hi": ["सर्दी", "खांसी", "बुखार", "हल्का", "हल्की", "गले", "नाक",
               "sardi", "khansi", "bukhar", "halka"],
        "mr": ["सर्दी", "खोकला", "ताप", "हल्का", "घसा", "नाक",
               "sardi", "khokla", "taap"]
    }

    # ── CRISIS CHECK (HIGHEST PRIORITY) ──
    crisis_kw = list(set(crisis_keywords.get(language, []) + crisis_keywords["en"]))
    for kw in crisis_kw:
        if kw in text_lower:
            if not is_negated(text_lower, kw):
                return "CRISIS"

    third_person = is_third_person(text_lower)

    # ── EMOTIONAL CHECK (Passed to LLM if third-person) ──
    emotional_kw = list(set(emotional_keywords.get(language, []) + emotional_keywords["en"]))
    if not third_person:
        for kw in emotional_kw:
            if kw in text_lower:
                if not is_negated(text_lower, kw):
                    return "EMOTIONAL"

    # ── MILD CHECK (Passed to LLM if third-person) ──
    mild_kw = list(set(mild_keywords.get(language, []) + mild_keywords["en"]))
    if not third_person:
        for kw in mild_kw:
            if kw in text_lower:
                if not is_negated(text_lower, kw):
                    return "MILD"

    # Default to NORMAL (Routed to Gemini / n8n LLM pipeline)
    return "NORMAL"

# ════════════════════════════════════════════════════════════════════════════
# 💬 RESPONSE GENERATION ENGINE
# ════════════════════════════════════════════════════════════════════════════
def generate_response(user_input, intent, language="en"):
    """
    Generate contextual response based on intent and language
    """
    global conversation_history
    conversation_history["session_language"] = language
    
    # ═════════════════════════════════════════════════════════════════════════
    # 🔴 CRISIS RESPONSE (LIFE-THREATENING)
    # ═════════════════════════════════════════════════════════════════════════
    if intent == "CRISIS":
        crisis_responses = {
            "en": "I'm really sorry you're feeling this way 💙 You are not alone. Please reach out to someone you trust or a helpline right now. I'm here with you — do you want to talk about what's hurting you? (National Suicide Prevention Lifeline: 988)",
            "hi": "मुझे बहुत दुख है कि आप ऐसा महसूस कर रहे हैं 💙 आप अकेले नहीं हैं। कृपया किसी अपने व्यक्ति या हेल्पलाइन से तुरंत संपर्क करें। मैं आपके साथ हूँ — क्या आप अपनी बात साझा करना चाहेंगे?",
            "mr": "मला खूप वाईट वाटतं की तुम्ही असं वाटत आहात 💙 तुम्ही एकटे नाही आहात. कृपया कोणाशी तरी बोला किंवा हेल्पलाइनला संपर्क करा. मी तुमच्यासोबत आहे — तुम्हाला बोलायचं आहे का?"
        }
        return crisis_responses.get(language, crisis_responses["en"])
    
    # ═════════════════════════════════════════════════════════════════════════
    # 🟡 EMOTIONAL RESPONSE (STRESS/ANXIETY/LONELINESS)
    # ═════════════════════════════════════════════════════════════════════════
    elif intent == "EMOTIONAL":
        emotional_responses = {
            "en": "I'm here with you 💙 You don't have to go through this alone. Do you want to tell me what's been weighing on you? I'm listening.",
            "hi": "मैं आपके साथ हूँ 💙 आपको अकेले यह सब झेलने की ज़रूरत नहीं है। क्या आप बताना चाहेंगे कि आपको क्या परेशान कर रहा है? मैं सुन रहा हूँ।",
            "mr": "मी तुमच्यासोबत आहे 💙 तुम्हाला हे एकट्याने सहन करण्याची गरज नाही. तुम्हाला काय त्रास होत आहे ते सांगाल का? मी ऐकत आहे."
        }
        return emotional_responses.get(language, emotional_responses["en"])
    
    # ═════════════════════════════════════════════════════════════════════════
    # 🟢 MILD SYMPTOMS RESPONSE
    # ═════════════════════════════════════════════════════════════════════════
    elif intent == "MILD":
        mild_responses = {
            "en": "This seems like a common condition. Stay hydrated, get adequate rest, and monitor your symptoms. Most mild illnesses improve on their own within a few days.",
            "hi": "यह एक सामान्य स्थिति प्रतीत होती है। खूब पानी पिएं, पर्याप्त आराम करें, और अपने लक्षणों पर नजर रखें। अधिकांश हल्की बीमारियां कुछ दिनों में ठीक हो जाती हैं।",
            "mr": "हे एक सामान्य स्थिती असल्याचे वाटतं. भरपूर पाणी प्या, पुरेसा विश्राम घ्या, आणि तुमच्या लक्षणांवर नजर ठेवा. बर्‍याच हल्या आजारांमध्ये काही दिवसांत सुधार होतो."
        }
        return mild_responses.get(language, mild_responses["en"])
    
    # ═════════════════════════════════════════════════════════════════════════
    # ⚪ NORMAL/MEDICAL QUERY
    # ═════════════════════════════════════════════════════════════════════════
    else:  # NORMAL
        return None  # Will call backend API

# ════════════════════════════════════════════════════════════════════════════
# 🚫 PREVENT REPETITION
# ════════════════════════════════════════════════════════════════════════════
def should_use_different_response(current_intent, response_text):
    """
    Prevent saying the same thing twice
    """
    global conversation_history
    
    # If this is different intent, always use it
    if conversation_history["last_intent"] != current_intent:
        return True
    
    # If response is identical to last one, skip
    if conversation_history["last_response"] == response_text:
        return False
    
    return True

def loading_animation(stop_event):
    """Displays professional loading spinner"""
    chars = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"]
    i = 0
    while not stop_event.is_set():
        sys.stdout.write(f"\rACTION: Analysing Medical Guidelines... {chars[i % len(chars)]} ")
        sys.stdout.flush()
        time.sleep(0.1)
        i += 1
    sys.stdout.write("\r" + " " * 60 + "\r")

def get_medical_response(user_query, lang_name):
    """
    Complete rewrite: Uses intent detection first
    Crisis/Emotional/Mild use direct responses
    Only calls backend for NORMAL medical queries
    """
    global conversation_history
    
    # Map language name to code
    lang_code = "en" if lang_name == "English" else "hi" if lang_name == "Hindi" else "mr"
    
    # 1. DETECT INTENT
    intent = detect_intent(user_query, lang_code)
    
    # 2. TRY DIRECT RESPONSE (for Crisis, Emotional, Mild)
    direct_response = generate_response(user_query, intent, lang_code)
    
    if direct_response:
        # Use direct response (no backend needed)
        conversation_history["last_response"] = direct_response
        conversation_history["last_intent"] = intent
        add_to_history("user", user_query, intent)
        add_to_history("ai", direct_response, intent)
        return direct_response
    
    # 3. FOR NORMAL QUERIES: Call backend
    url = os.environ.get("N8N_WEBHOOK_URL")
    if not url:
        print("\n❌ CONFIGURATION ERROR: N8N_WEBHOOK_URL environment variable is missing.")
        print("Please configure N8N_WEBHOOK_URL in your environment or .env file.")
        return "Configuration error: Unable to connect to AI server. N8N_WEBHOOK_URL is missing."
    
    system_prompt = """You are NiroSync AI Medical Assistant. Be concise and helpful.

For medical queries:
1. What it might be
2. What to do now
3. When to see a doctor

Do NOT:
- Repeat previous responses
- Use internal tags or debug text
- Make it too long
- Give false hope

Be empathetic but realistic."""
    
    payload = {
        "chatInput": user_query,
        "language": lang_name,
        "sessionId": "nirosync_session",
        "systemPrompt": system_prompt,
        "responseFormat": "clean"
    }
    
    stop_loading = threading.Event()
    loader_thread = threading.Thread(target=loading_animation, args=(stop_loading,))
    loader_thread.start()

    try:
        response = requests.post(url, json=payload, timeout=60)
        stop_loading.set()
        loader_thread.join()
        
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                data = data[0]
            
            answer = data.get("output") or data.get("text") or "Please describe more."
            
            # Clean response
            answer = answer.replace("Patient reported:", "").replace("Analysis:", "").strip()
            
            # Store in history
            conversation_history["last_response"] = answer
            conversation_history["last_intent"] = intent
            add_to_history("user", user_query, intent)
            add_to_history("ai", answer, intent)
            
            return answer if answer else "I'm here to help. Can you tell me more?"
        
        return "Let me try again. Can you describe your symptoms?"
    
    except Exception as e:
        stop_loading.set()
        return "I'm here. Please tell me your symptoms again."

def speak_text(text):
    """Converts response text to speech using gTTS and plays via Pygame"""
    # Clean text of markdown characters like * or # for smoother speech
    clean_text = re.sub(r'http\S+', '', text).replace('*', '').replace('#', '')
    temp_file_path = None
    try:
        # Auto-detect language to use the correct voice (English/Hindi/Marathi)
        detected_lang = langdetect.detect(clean_text)
        l_code = 'mr' if 'mr' in detected_lang else 'hi' if 'hi' in detected_lang else 'en'
        
        tts = gTTS(text=clean_text, lang=l_code)
        with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tf:
            temp_file_path = tf.name
        
        tts.save(temp_file_path)
        
        pygame.mixer.init()
        pygame.mixer.music.load(temp_file_path)
        pygame.mixer.music.play()
        while pygame.mixer.music.get_busy(): 
            time.sleep(0.1)
        pygame.mixer.quit()
    except Exception:
        pass # Silently fail if audio device is busy
    finally:
        if temp_file_path and os.path.exists(temp_file_path):
            try:
                os.remove(temp_file_path)
            except Exception:
                pass

def listen_and_transcribe(lang_code):
    """Listens via Mic and uses Whisper for high-accuracy transcription"""
    recognizer = sr.Recognizer()
    try:
        with sr.Microphone() as source:
            print("\n" + "-"*30)
            print(">>> [SYSTEM]: CALIBRATING MIC... (Stay quiet)")
            recognizer.adjust_for_ambient_noise(source, duration=1)
            print(">>> [SYSTEM]: SPEAK YOUR PROBLEM NOW!")
            print("-"*30)
            audio_data = recognizer.listen(source, phrase_time_limit=15)

        temp_wav_path = os.path.join(tempfile.gettempdir(), f"nirosync_input_{int(time.time())}.wav")
        with open(temp_wav_path, "wb") as f:
            f.write(audio_data.get_wav_data())

        try:
            # Transcribe using Whisper (fp16=False for CPU compatibility)
            result = model.transcribe(temp_wav_path, language=lang_code, fp16=False)
            return result["text"].strip()
        finally:
            if os.path.exists(temp_wav_path):
                try:
                    os.remove(temp_wav_path)
                except Exception:
                    pass
    except Exception as e:
        return f"Microphone Error: {str(e)}"

# --- MAIN INTERFACE ---
if __name__ == "__main__":
    print("\n" + "="*40 + "\n      NIROSYNC AI: MEDICAL ASSISTANT\n" + "="*40)
    print("Select language for this session:")
    print("1. English  2. Hindi  3. Marathi")
    choice = input("Select (1-3): ")
    
    lang_map = {'1': ('en', 'English'), '2': ('hi', 'Hindi'), '3': ('mr', 'Marathi')}
    
    if choice in lang_map:
        code, name = lang_map[choice]
        reset_conversation()  # Fresh session
        conversation_history["session_language"] = code
        
        print(f"\n[SESSION STARTED]: {name}")
        print("(Type 'exit' to quit, 'new' for new session)")
        
        while True:
            print("\n" + "~"*45)
            print(f"INPUT METHOD: [Press ENTER for MIC] or [Type 'T' for TEXT]")
            user_choice = input("Selection: ").strip().lower()

            if user_choice == 'exit':
                print("\nNiroSync: Thank you for using our service. Take care! 💙")
                break
            
            if user_choice == 'new':
                print("\nStarting new session...")
                reset_conversation()
                continue

            # Process Input
            if user_choice == "":
                user_text = listen_and_transcribe(code)
            elif user_choice == 't':
                user_text = input(f"TYPE MESSAGE ({name}): ").strip()
            else:
                print(">>> Invalid input. Press Enter or type 'T'")
                continue

            if not user_text or len(user_text) < 2:
                print(">>> Please provide a message")
                continue
            
            if user_text.lower() == "exit":
                break
            
            # DISPLAY USER INPUT
            print(f"\nYOU ({name}): {user_text}")
            
            # GET AI RESPONSE (uses new intent-based system)
            answer = get_medical_response(user_text, name)
            
            # DISPLAY RESPONSE
            print(f"\n✅ NIROSYNC ({name}):")
            print(f"{answer}\n")
            
            # SPEAK RESPONSE
            try:
                speak_text(answer)
            except:
                pass
            threading.Thread(target=speak_text, args=(answer,), daemon=True).start()
            
            print(">>> [SYSTEM]: Ready for next question...")
    else:
        print("Invalid choice. Please restart NiroSync.")