# Technical Reference - All Code Changes

## Complete Implementation Summary

---

## 1. DATABASE LAYER

### File: `core/models.py`
**Location:** `Nirosync/Frontend Ai/medassist/core/models.py`

**Change:** Added new Disease model class

```python
class Disease(models.Model):
    # Primary identifier (lowercase, unique, indexed)
    name = models.CharField(max_length=100, unique=True, db_index=True)
    
    # Multilingual name fields
    name_en = models.CharField(max_length=100, default='')
    name_hi = models.CharField(max_length=100, default='')
    name_mr = models.CharField(max_length=100, default='')
    
    # English content
    symptoms_en = models.TextField(default='')
    causes_en = models.TextField(default='')
    treatment_en = models.TextField(default='')
    prevention_en = models.TextField(default='')
    
    # Hindi content
    symptoms_hi = models.TextField(default='')
    causes_hi = models.TextField(default='')
    treatment_hi = models.TextField(default='')
    prevention_hi = models.TextField(default='')
    
    # Marathi content
    symptoms_mr = models.TextField(default='')
    causes_mr = models.TextField(default='')
    treatment_mr = models.TextField(default='')
    prevention_mr = models.TextField(default='')
    
    # Metadata
    severity = models.CharField(
        max_length=20,
        choices=[('low', 'Low'), ('medium', 'Medium'), ('high', 'High'), ('emergency', 'Emergency')],
        default='medium',
        db_index=True
    )
    recommended_specialist = models.CharField(max_length=100, default='')
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['name']
        indexes = [
            models.Index(fields=['name']),
            models.Index(fields=['severity']),
        ]
    
    def get_content(self, language_code='en'):
        """Returns disease content in requested language with fallback to English"""
        lang = language_code.split('-')[0].lower()
        
        if lang == 'hi':
            return {
                'name': self.name_hi or self.name_en,
                'symptoms': self.symptoms_hi or self.symptoms_en,
                'causes': self.causes_hi or self.causes_en,
                'treatment': self.treatment_hi or self.treatment_en,
                'prevention': self.prevention_hi or self.prevention_en,
                'language': 'hi'
            }
        elif lang == 'mr':
            return {
                'name': self.name_mr or self.name_en,
                'symptoms': self.symptoms_mr or self.symptoms_en,
                'causes': self.causes_mr or self.causes_en,
                'treatment': self.treatment_mr or self.treatment_en,
                'prevention': self.prevention_mr or self.prevention_en,
                'language': 'mr'
            }
        else:  # Default to English
            return {
                'name': self.name_en or self.name,
                'symptoms': self.symptoms_en,
                'causes': self.causes_en,
                'treatment': self.treatment_en,
                'prevention': self.prevention_en,
                'language': 'en'
            }
    
    def __str__(self):
        return self.name
```

---

### File: `core/migrations/0006_disease_model.py`
**Location:** `Nirosync/Frontend Ai/medassist/core/migrations/0006_disease_model.py`

**Change:** Created Django migration for Disease model

```python
from django.db import migrations, models

class Migration(migrations.Migration):

    dependencies = [
        ('core', '0005_patientprofile_age_alter_patientprofile_phone'),
    ]

    operations = [
        migrations.CreateModel(
            name='Disease',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(db_index=True, max_length=100, unique=True)),
                ('name_en', models.CharField(default='', max_length=100)),
                ('name_hi', models.CharField(default='', max_length=100)),
                ('name_mr', models.CharField(default='', max_length=100)),
                ('symptoms_en', models.TextField(default='')),
                ('causes_en', models.TextField(default='')),
                ('treatment_en', models.TextField(default='')),
                ('prevention_en', models.TextField(default='')),
                ('symptoms_hi', models.TextField(default='')),
                ('causes_hi', models.TextField(default='')),
                ('treatment_hi', models.TextField(default='')),
                ('prevention_hi', models.TextField(default='')),
                ('symptoms_mr', models.TextField(default='')),
                ('causes_mr', models.TextField(default='')),
                ('treatment_mr', models.TextField(default='')),
                ('prevention_mr', models.TextField(default='')),
                ('severity', models.CharField(choices=[('low', 'Low'), ('medium', 'Medium'), ('high', 'High'), ('emergency', 'Emergency')], db_index=True, default='medium', max_length=20)),
                ('recommended_specialist', models.CharField(default='', max_length=100)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'ordering': ['name'],
            },
        ),
        migrations.AddIndex(
            model_name='disease',
            index=models.Index(fields=['name'], name='core_disease_name_idx'),
        ),
        migrations.AddIndex(
            model_name='disease',
            index=models.Index(fields=['severity'], name='core_disease_severity_idx'),
        ),
    ]
```

---

## 2. BACKEND API LAYER

### File: `core/views.py`
**Location:** `Nirosync/Frontend Ai/medassist/core/views.py`

**Change 1: Updated chat_api() function**

```python
@csrf_exempt
@require_http_methods(["GET", "POST"])
def chat_api(request):
    """
    Handles both disease_query (JSON) and regular text messages
    """
    if request.method == 'POST':
        try:
            data = json.loads(request.body.decode('utf-8'))
            message_data = data.get('message', '')
            language_input = data.get('language', 'en-IN')
            session_id = data.get('session_id', '')
            source = data.get('source', 'text')
            
            # Extract language code (e.g., "en-IN" → "en")
            language_code = language_input.split('-')[0].lower() if isinstance(language_input, str) else 'en'
            if language_code not in ['en', 'hi', 'mr']:
                language_code = 'en'
            
            # Get or create chat session
            if session_id and session_id.startswith('session_'):
                try:
                    session = ChatSession.objects.get(session_id=session_id)
                except ChatSession.DoesNotExist:
                    session = ChatSession.objects.create(
                        session_id=session_id,
                        user=request.user if request.user.is_authenticated else None,
                        language=language_code
                    )
            else:
                session = ChatSession.objects.create(
                    user=request.user if request.user.is_authenticated else None,
                    language=language_code
                )
            
            # DISEASE QUERY PATH
            if isinstance(message_data, dict) and message_data.get('type') == 'disease_query':
                disease_name = message_data.get('disease', '').strip().lower()
                display_name = message_data.get('display_name', disease_name)
                
                response_text = handle_disease_query(disease_name, language_code, display_name)
                
                # Log the disease query
                ChatMessage.objects.create(
                    session=session,
                    message_type='disease_query',
                    user_input=f"{display_name} (query)",
                    bot_response=response_text,
                    language=language_code
                )
                
                return JsonResponse({
                    'response': response_text,
                    'sentiment': 'neutral',
                    'suggested_doctor': 'General Physician',
                    'language': language_code,
                    'intent': 'disease_info',
                    'type': 'disease_response'
                })
            
            # REGULAR TEXT MESSAGE PATH
            else:
                if isinstance(message_data, dict):
                    user_input = message_data.get('text', str(message_data))
                else:
                    user_input = str(message_data).strip()
                
                response_text = handle_message(user_input, language_code)
                sentiment = analyze_sentiment(user_input, language_code)
                
                # Log regular message
                ChatMessage.objects.create(
                    session=session,
                    message_type='text',
                    user_input=user_input,
                    bot_response=response_text,
                    language=language_code
                )
                
                return JsonResponse({
                    'response': response_text,
                    'sentiment': sentiment,
                    'suggested_doctor': 'General Physician',
                    'language': language_code,
                    'intent': 'general_inquiry',
                    'type': 'text_response'
                })
        
        except Exception as e:
            return JsonResponse({'error': str(e), 'response': 'Error processing request'}, status=400)
    
    return JsonResponse({'error': 'Invalid request method'}, status=405)
```

---

**Change 2: Added handle_disease_query() function**

```python
def handle_disease_query(disease_name, language_code='en', display_name=''):
    """
    Implements two-tier disease matching:
    1. Exact match (case-insensitive)
    2. Partial match with clarification if multiple found
    3. Error if no match found (NO FALLBACK)
    """
    from core.models import Disease
    
    # TIER 1: Exact match
    disease = Disease.objects.filter(name__iexact=disease_name).first()
    
    if not disease:
        # TIER 2: Partial match
        matches = Disease.objects.filter(name__icontains=disease_name)
        
        if matches.count() == 1:
            disease = matches.first()
        elif matches.count() > 1:
            match_names = ', '.join([m.name for m in matches])
            if language_code == 'hi':
                return f"मुझे '{disease_name}' से मेल खाने वाले कई रोग मिले:\n{match_names}\n\nक्या आप और विशिष्ट हो सकते हैं? (I found multiple diseases matching '{disease_name}': {match_names}. Please be more specific.)"
            elif language_code == 'mr':
                return f"मला '{disease_name}' शी जुळणारे अनेक रोग सापडले:\n{match_names}\n\nकृपया अधिक विशिष्ट असू शकता का? (I found multiple diseases matching '{disease_name}': {match_names}. Please be more specific.)"
            else:
                return f"I found multiple diseases matching '{disease_name}':\n{match_names}\n\nCould you please be more specific?"
        else:
            # TIER 3: No match - explicit error (NO FALLBACK!)
            if language_code == 'hi':
                return f"मुझे '{disease_name}' रोग नहीं मिला। कृपया किसी अन्य रोग को आजमाएं या अपने लक्षणों का विस्तार से वर्णन करें। (I don't recognize the disease '{disease_name}'. Please try another disease name or describe your symptoms in detail.)"
            elif language_code == 'mr':
                return f"मला '{disease_name}' रोग सापडला नाही. कृपया दुसरा रोग आजमा किंवा तुमच्या लक्षणांचे तपशीलवार वर्णन करा. (I don't recognize the disease '{disease_name}'. Please try another disease name or describe your symptoms in detail.)"
            else:
                return f"I don't recognize the disease '{disease_name}'. Please try another disease name or describe your symptoms in detail."
    
    # Disease found - get content in requested language
    if disease:
        content = disease.get_content(language_code)
        
        # Format response with all 5 disease aspects
        response = f"🏥 **{content['name']}**\n\n"
        response += f"📋 **Symptoms / लक्षण / लक्षणे:**\n{content['symptoms']}\n\n"
        response += f"🔍 **Causes / कारण / कारणे:**\n{content['causes']}\n\n"
        response += f"💊 **Treatment / उपचार / उपचार:**\n{content['treatment']}\n\n"
        response += f"🛡️ **Prevention / रोकथाम / प्रतिबंध:**\n{content['prevention']}\n\n"
        response += f"👨‍⚕️ **Recommended Doctor:** {disease.recommended_specialist}"
        
        return response
    
    return "Unable to retrieve disease information"
```

---

**Change 3: Updated handle_message() function**

```python
def handle_message(message, language_code='en'):
    """
    Process free-text symptom descriptions
    Queries Disease model for matches instead of hardcoded dictionary
    """
    from core.models import Disease
    
    message_lower = message.lower().strip()
    
    # Try to find matching disease from input text
    for disease in Disease.objects.all():
        if disease.name.lower() in message_lower:
            content = disease.get_content(language_code)
            
            response = f"🏥 **{content['name']}**\n\n"
            response += f"📋 **Symptoms / लक्षण / लक्षणे:**\n{content['symptoms']}\n\n"
            response += f"🔍 **Causes / कारण / कारणे:**\n{content['causes']}\n\n"
            response += f"💊 **Treatment / उपचार / उपचार:**\n{content['treatment']}\n\n"
            response += f"🛡️ **Prevention / रोकथाम / प्रतिबंध:**\n{content['prevention']}\n\n"
            response += f"👨‍⚕️ **Recommended Doctor:** {disease.recommended_specialist}"
            
            return response
    
    # No disease match, return language-appropriate prompt for more details
    if language_code == 'hi':
        return "कृपया अपने लक्षणों का विस्तार से वर्णन करें। क्या आप हमें बताएं कि आपको कहाँ दर्द हो रहा है या क्या समस्या है? (Please describe your symptoms in detail. Tell me where it hurts or what problem you have.)"
    elif language_code == 'mr':
        return "कृपया तुमच्या लक्षणांचे तपशीलवार वर्णन करा. आम्हाला सांगा की तुम्हाला कुठे दर्द होत आहे किंवा कोणती समस्या आहे? (Please describe your symptoms in detail. Tell me where it hurts or what problem you have.)"
    else:
        return "I'd be happy to help! Could you please describe your symptoms in more detail? Tell me what you're experiencing and where it hurts."
```

---

### File: `core/management/commands/populate_diseases.py`
**Location:** `Nirosync/Frontend Ai/medassist/core/management/commands/populate_diseases.py`

**Change:** Created management command to populate disease database

```python
from django.core.management.base import BaseCommand
from core.models import Disease

class Command(BaseCommand):
    help = 'Populate initial disease database with multilingual content'

    def handle(self, *args, **options):
        diseases_data = [
            {
                'name': 'fever',
                'name_en': 'Fever',
                'name_hi': 'बुखार',
                'name_mr': 'ज्वर',
                'symptoms_en': '• High body temperature (38°C or higher)\n• Chills and sweating\n• Body aches\n• Fatigue and weakness\n• Headache',
                'symptoms_hi': '• उच्च शरीर का तापमान (38°C या उससे अधिक)\n• ठंड लगना और पसीना आना\n• शरीर में दर्द\n• थकान और कमजोरी\n• सिरदर्द',
                'symptoms_mr': '• उच्च शरीर तापमान (38°C किंवा अधिक)\n• थंडी आणि घाम\n• शरीरात दर्द\n• थकान आणि कमजोरी\n• डोकेदुखी',
                'causes_en': '• Viral infections (cold, flu)\n• Bacterial infections\n• Inflammatory conditions\n• Heat exhaustion\n• Vaccination side-effects',
                'causes_hi': '• वायरल संक्रमण (सर्दी, फ्लू)\n• जीवाणु संक्रमण\n• सूजन संबंधी स्थितियां\n• गर्मी से थकावट\n• टीकाकरण के दुष्प्रभाव',
                'causes_mr': '• व्हायरल संक्रमण (सर्दी, फ्लू)\n• बॅक्टेरियल संक्रमण\n• सूज संबंधी स्थिती\n• उष्णता थकावट\n• लसीकरणाचे दुष्परिणाम',
                'treatment_en': '• Rest for 24-48 hours\n• Drink warm fluids (water, tea, soup)\n• Use fever-reducing medication (paracetamol)\n• Take lukewarm bath\n• Maintain light diet',
                'treatment_hi': '• 24-48 घंटे आराम करें\n• गर्म तरल पदार्थ पिएं (पानी, चाय, सूप)\n• बुखार कम करने वाली दवा लें (पैरासिटामोल)\n• गुनगुना स्नान करें\n• हल्का आहार बनाए रखें',
                'treatment_mr': '• 24-48 तास विश्रांती घ्या\n• उष्ण तरल पदार्थ प्या (पाणी, चहा, सूप)\n• ज्वर कमी करणारी औषध घ्या (पॅरासिटामॉल)\n• गुनगुने पाण्यात स्नान करा\n• हलका आहार ठेवा',
                'prevention_en': '• Maintain good personal hygiene\n• Wash hands frequently\n• Avoid close contact with sick people\n• Get adequate sleep\n• Drink sufficient water',
                'prevention_hi': '• व्यक्तिगत स्वच्छता बनाए रखें\n• नियमित रूप से हाथ धोएं\n• बीमार लोगों के साथ सीधे संपर्क से बचें\n• पर्याप्त नींद लें\n• पर्याप्त पानी पिएं',
                'prevention_mr': '• व्यक्तिगत स्वच्छता ठेवा\n• नियमित हाताच्या धुणे\n• आजारी लोकांशी संपर्क टाळा\n• पुरेशी झोप घ्या\n• पुरेशा पाण्याचे सेवन करा',
                'severity': 'medium',
                'recommended_specialist': 'General Physician'
            },
            {
                'name': 'cold',
                'name_en': 'Cold',
                'name_hi': 'सर्दी',
                'name_mr': 'सर्दी',
                'symptoms_en': '• Runny or stuffy nose\n• Sneezing\n• Mild cough\n• Sore throat\n• Low-grade fever (optional)',
                'symptoms_hi': '• बहती या बंद नाक\n• छींकें आना\n• हल्की खांसी\n• गले में खराश\n• कम ग्रेड बुखार (वैकल्पिक)',
                'symptoms_mr': '• वाहणारी किंवा बंद नाक\n• शिंकणे\n• हलकी खांसी\n• घसा दुखणे\n• कमी ग्रेड ज्वर (वैकल्पिक)',
                'causes_en': '• Viral infection (rhinovirus, coronavirus)\n• Exposure to cold weather\n• Low immunity\n• Stress and fatigue\n• Close contact with infected person',
                'causes_hi': '• वायरल संक्रमण (rhinovirus, coronavirus)\n• ठंड के मौसम का जोखिम\n• कमजोर प्रतिरक्षा\n• तनाव और थकान\n• संक्रमित व्यक्ति के साथ संपर्क',
                'causes_mr': '• व्हायरल संक्रमण (rhinovirus, coronavirus)\n• थंड हवामानाचा जोखिम\n• कमजोर प्रतिकारक्षमता\n• तनाव आणि थकान\n• संक्रमित व्यक्तीशी संपर्क',
                'treatment_en': '• Rest and stay hydrated\n• Gargle with salt water\n• Use throat lozenges or honey\n• Steam inhalation\n• Avoid dairy products temporarily',
                'treatment_hi': '• आराम करें और हाइड्रेटेड रहें\n• नमक के पानी से गरारे करें\n• गले की लोजेंज या शहद का उपयोग करें\n• भाप साँस लेना\n• अस्थायी रूप से दुग्ध उत्पादों से बचें',
                'treatment_mr': '• विश्रांती घ्या आणि हायड्रेटेड राहा\n• मिठाच्या पाण्याने गरारे करा\n• घसा लॉझेंज किंवा मध वापरा\n• वाफेच श्वास घ्या\n• तात्पुरते दुग्ध उत्पादन टाळा',
                'prevention_en': '• Maintain good hygiene\n• Avoid sharing personal items\n• Keep warm in cold weather\n• Eat vitamin C rich foods\n• Practice respiratory etiquette',
                'prevention_hi': '• अच्छी स्वच्छता बनाए रखें\n• व्यक्तिगत वस्तुओं को साझा न करें\n• ठंड में गर्म रहें\n• विटामिन सी से भरपूर खाद्य पदार्थ खाएं\n• श्वसन शिष्टाचार का पालन करें',
                'prevention_mr': '• चांगली स्वच्छता ठेवा\n• व्यक्तिगत वस्तू शेअर करू नका\n• थंडीत उष्ण राहा\n• विटामिन सी समृद्ध खाद्य खा\n• श्वसन शिष्टाचारचा पालन करा',
                'severity': 'low',
                'recommended_specialist': 'General Physician'
            },
            {
                'name': 'headache',
                'name_en': 'Headache',
                'name_hi': 'सिरदर्द',
                'name_mr': 'डोकेदुखी',
                'symptoms_en': '• Throbbing or steady pain in head\n• Tension in neck and shoulders\n• Sensitivity to light\n• Nausea (in severe cases)\n• Difficulty concentrating',
                'symptoms_hi': '• सिर में धड़कन या लगातार दर्द\n• गर्दन और कंधों में तनाव\n• प्रकाश के प्रति संवेदनशीलता\n• मतली (गंभीर मामलों में)\n• ध्यान केंद्रित करने में कठिनाई',
                'symptoms_mr': '• डोक्यामध धडकन किंवा सतत दर्द\n• मान आणि खांदावर तणाव\n• प्रकाशाशी संवेदनशीलता\n• मळमळ (गंभीर प्रकरणांमध्ये)\n• ध्यान केंद्रित करण्यात अडचण',
                'causes_en': '• Tension and stress\n• Migraine\n• Poor posture\n• Dehydration\n• Eye strain',
                'causes_hi': '• तनाव और चिंता\n• माइग्रेन\n• खराब मुद्रा\n• निर्जलीकरण\n• आंखों का तनाव',
                'causes_mr': '• तनाव आणि चिंता\n• मायग्रेन\n• वाईट मुद्रा\n• निर्जलीकरण\n• डोळ्यांचा तनाव',
                'treatment_en': '• Rest in a quiet, dark room\n• Apply warm or cold compress\n• Stay hydrated\n• Take mild pain reliever (ibuprofen)\n• Practice relaxation techniques',
                'treatment_hi': '• शांत, अंधेरे कमरे में आराम करें\n• गर्म या ठंडी सेक लगाएं\n• हाइड्रेटेड रहें\n• हल्के दर्द निवारक (ibuprofen) लें\n• विश्राम तकनीकों का अभ्यास करें',
                'treatment_mr': '• शांत, अंधार कोठडीत विश्राम घ्या\n• उष्ण किंवा थंड संकुचित लागू करा\n• हायड्रेटेड राहा\n• हलकी pain reliever घ्या (ibuprofen)\n• विश्रांती तंत्र सराव करा',
                'prevention_en': '• Manage stress through meditation\n• Maintain correct posture\n• Take regular breaks\n• Stay well hydrated\n• Regular exercise',
                'prevention_hi': '• ध्यान के माध्यम से तनाव प्रबंधन करें\n• सही मुद्रा बनाए रखें\n• नियमित अंतराल लें\n• अच्छी तरह हाइड्रेटेड रहें\n• नियमित व्यायाम करें',
                'prevention_mr': '• ध्यान द्वारे तणाव व्यवस्थापन\n• योग्य मुद्रा ठेवा\n• नियमित ब्रेक घ्या\n• चांगल्या तरी हायड्रेटेड राहा\n• नियमित व्यायाम करा',
                'severity': 'medium',
                'recommended_specialist': 'Neurologist'
            },
            {
                'name': 'diabetes',
                'name_en': 'Diabetes',
                'name_hi': 'मधुमेह',
                'name_mr': 'मधुमेह',
                'symptoms_en': '• Frequent urination\n• Excessive thirst\n• Fatigue and weakness\n• Blurred vision\n• Slow wound healing',
                'symptoms_hi': '• बार-बार पेशाब आना\n• अत्यधिक प्यास\n• थकान और कमजोरी\n• धुंधली दृष्टि\n• घाव भरने में देरी',
                'symptoms_mr': '• वारंवार पेशाब करणे\n• अत्यधिक तहान\n• थकान आणि कमजोरी\n• अस्पष्ट दृष्टी\n• जखमेचे मंद उपचार',
                'causes_en': '• Genetic factors\n• Sedentary lifestyle\n• Poor diet (high sugar)\n• Obesity\n• Stress',
                'causes_hi': '• आनुवंशिक कारक\n• गतिहीन जीवनशैली\n• खराब आहार (उच्च चीनी)\n• मोटापा\n• तनाव',
                'causes_mr': '• अनुवंशिक घटक\n• गतिहीन जीवनशैली\n• वाईट आहार (उच्च साखर)\n• लठ्ठपणा\n• तणाव',
                'treatment_en': '• Regular blood sugar monitoring\n• Balanced diet with low sugar\n• Regular exercise (30 mins daily)\n• Weight management\n• Medication as prescribed',
                'treatment_hi': '• नियमित रक्त शर्करा निगरानी\n• कम चीनी के साथ संतुलित आहार\n• नियमित व्यायाम (दैनिक 30 मिनट)\n• वजन प्रबंधन\n• निर्धारित दवा',
                'treatment_mr': '• नियमित रक्त शर्करा निरीक्षण\n• कमी साखरसह संतुलित आहार\n• नियमित व्यायाम (दैनिक 30 मिनिटे)\n• वजन व्यवस्थापन\n• निर्धारित औषध',
                'prevention_en': '• Maintain healthy weight\n• Eat high-fiber foods\n• Regular physical activity\n• Reduce stress\n• Regular health checkups',
                'prevention_hi': '• स्वस्थ वजन बनाए रखें\n• उच्च फाइबर खाद्य पदार्थ खाएं\n• नियमित शारीरिक गतिविधि\n• तनाव कम करें\n• नियमित स्वास्थ्य जांच',
                'prevention_mr': '• स्वस्थ वजन ठेवा\n• उच्च फाइबर खाद्य खा\n• नियमित शारीरिक क्रियाकलाप\n• तणाव कम करा\n• नियमित स्वास्थ्य तपासणी',
                'severity': 'high',
                'recommended_specialist': 'Endocrinologist'
            },
            {
                'name': 'chest pain',
                'name_en': 'Chest Pain',
                'name_hi': 'सीने में दर्द',
                'name_mr': 'छातीमध्ये दर्द',
                'symptoms_en': '• Sharp or dull chest pain\n• Shortness of breath\n• Pain radiating to arms or jaw\n• Sweating\n• Dizziness',
                'symptoms_hi': '• तीव्र या शांत सीने का दर्द\n• सांस की कमी\n• बाहों या जबड़े तक दर्द\n• पसीना आना\n• चक्कर आना',
                'symptoms_mr': '• तीव्र किंवा अस्पष्ट छातीचा दर्द\n• श्वास लेण्यात अडचण\n• हातांना किंवा जबड्यांना दर्द\n• घाम\n• चक्कर',
                'causes_en': '• Heart attack\n• Anxiety or panic attack\n• Muscle strain\n• Acid reflux (GERD)\n• Pulmonary embolism',
                'causes_hi': '• दिल का दौरा\n• चिंता या घबराहट का दौरा\n• मांसपेशियों में खिंचाव\n• एसिड रिफ्लक्स (GERD)\n• फुफ्फुस एम्बोलिज्म',
                'causes_mr': '• हृदयरुग\n• चिंता किंवा घबराहट\n• स्नायू ताण\n• एसिड रिफ्लक्स (GERD)\n• फुफ्फुसीय embolism',
                'treatment_en': '• SEEK EMERGENCY HELP IF SEVERE\n• Rest and calm down\n• Loosen tight clothing\n• Chew aspirin (if advised)\n• Take antacids for mild cases',
                'treatment_hi': '• गंभीर होने पर तुरंत आपातकालीन सहायता लें\n• आराम करें और शांत रहें\n• तंग कपड़े हटाएं\n• एस्पिरिन चबाएं (यदि सलाह दी जाए)\n• हल्के मामलों के लिए एंटासिड लें',
                'treatment_mr': '• गंभीर असल्यास तुरंत आपातकालीन मदत घ्या\n• विश्रांती घ्या आणि शांत राहा\n• तंग कपडे सोडा\n• aspirin चिबा (सल्ला असल्यास)\n• हलक्या प्रकरणांसाठी antacids घ्या',
                'prevention_en': '• Regular cardio exercise\n• Manage stress\n• Quit smoking\n• Maintain healthy diet\n• Regular heart checkups',
                'prevention_hi': '• नियमित कार्डियो व्यायाम\n• तनाव प्रबंधन\n• धूम्रपान छोड़ें\n• स्वस्थ आहार बनाए रखें\n• नियमित हृदय जांच',
                'prevention_mr': '• नियमित कार्डियो व्यायाम\n• तणाव व्यवस्थापन\n• धुम्रपान सोडा\n• स्वस्थ आहार ठेवा\n• नियमित हृदय तपासणी',
                'severity': 'emergency',
                'recommended_specialist': 'Cardiologist'
            },
            {
                'name': 'acidity',
                'name_en': 'Acidity',
                'name_hi': 'अम्लता',
                'name_mr': 'अंबटतेमुळे',
                'symptoms_en': '• Burning sensation in chest (heartburn)\n• Sour taste in mouth\n• Bloating\n• Nausea\n• Difficulty swallowing',
                'symptoms_hi': '• छाती में जलन (heartburn)\n• मुंह में खट्टा स्वाद\n• सूजन\n• मतली\n• निगलने में कठिनाई',
                'symptoms_mr': '• छातीमध्ये जळजळ (heartburn)\n• तोंडामध्ये आंबट चव\n• फुगणे\n• मळमळ\n• गिळण्यात अडचण',
                'causes_en': '• Spicy or fatty foods\n• Overeating\n• Stress\n• Alcohol and caffeine\n• Hiatus hernia',
                'causes_hi': '• मसालेदार या वसायुक्त खाद्य पदार्थ\n• अधिक खाना\n• तनाव\n• शराब और कैफीन\n• Hiatus hernia',
                'causes_mr': '• मसालेदार किंवा fatty खाद्य\n• जास्त खाणे\n• तणाव\n• दारू आणि caffeine\n• Hiatus hernia',
                'treatment_en': '• Antacids (milk of magnesia)\n• Avoid trigger foods\n• Eat slowly and chew well\n• Drink plenty of water\n• Elevate head while sleeping',
                'treatment_hi': '• एंटासिड (मैग्नेशिया का दूध)\n• ट्रिगर खाद्य पदार्थों से बचें\n• धीरे खाएं और अच्छी तरह चबाएं\n• खूब पानी पिएं\n• सोते समय सिर ऊंचा रखें',
                'treatment_mr': '• Antacids (magnesia दूध)\n• ट्रिगर खाद्य टाळा\n• हळु खा आणि चांगल्याने चिबा\n• खूप पाणी प्या\n• झोपताना डोक ऊंच ठेवा',
                'prevention_en': '• Avoid spicy foods\n• Don't skip meals\n• Manage stress\n• Limit caffeine and alcohol\n• Maintain healthy weight',
                'prevention_hi': '• मसालेदार खाद्य पदार्थों से बचें\n• भोजन छोड़ें न\n• तनाव प्रबंधन करें\n• कैफीन और शराब सीमित करें\n• स्वस्थ वजन बनाए रखें',
                'prevention_mr': '• मसालेदार खाद्य टाळा\n• भोजन वगळू नका\n• तणाव व्यवस्थापन करा\n• caffeine आणि दारू मर्यादित करा\n• स्वस्थ वजन ठेवा',
                'severity': 'low',
                'recommended_specialist': 'Gastroenterologist'
            },
        ]
        
        for disease_data in diseases_data:
            disease, created = Disease.objects.update_or_create(
                name=disease_data['name'],
                defaults={
                    'name_en': disease_data['name_en'],
                    'name_hi': disease_data['name_hi'],
                    'name_mr': disease_data['name_mr'],
                    'symptoms_en': disease_data['symptoms_en'],
                    'symptoms_hi': disease_data['symptoms_hi'],
                    'symptoms_mr': disease_data['symptoms_mr'],
                    'causes_en': disease_data['causes_en'],
                    'causes_hi': disease_data['causes_hi'],
                    'causes_mr': disease_data['causes_mr'],
                    'treatment_en': disease_data['treatment_en'],
                    'treatment_hi': disease_data['treatment_hi'],
                    'treatment_mr': disease_data['treatment_mr'],
                    'prevention_en': disease_data['prevention_en'],
                    'prevention_hi': disease_data['prevention_hi'],
                    'prevention_mr': disease_data['prevention_mr'],
                    'severity': disease_data['severity'],
                    'recommended_specialist': disease_data['recommended_specialist'],
                }
            )
            status = "Created" if created else "Updated"
            self.stdout.write(self.style.SUCCESS(f'{status} disease: {disease.name}'))
        
        self.stdout.write(self.style.SUCCESS('Successfully populated diseases'))
```

---

### Files Created: Package Structure
- `core/management/__init__.py` (empty file for Python package)
- `core/management/commands/__init__.py` (empty file for Python package)

---

## 3. FRONTEND LAYER

### File: `core/templates/voice_assistant.html`

**Change 1: Updated speakText() function (Line 1565)**

```javascript
function speakText(text, languageOverride = null) {
    if (!ttsEnabled || !window.speechSynthesis) {
        speakNextInQueue();
        return;
    }

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = languageOverride || currentLang;  // Now accepts language parameter
    // ... rest of implementation remains same
}
```

---

**Change 2: Added SYMPTOM_TO_DISEASE mapping (Line 2105)**

```javascript
const SYMPTOM_TO_DISEASE = {
    // English diseases
    'Fever': 'fever',
    'Cold': 'cold',
    'Cough': 'cold',
    'Headache': 'headache',
    'Diabetes': 'diabetes',
    'High Blood Sugar': 'diabetes',
    'Chest Pain': 'chest pain',
    'Acidity': 'acidity',
    
    // Hindi diseases (नाम)
    'बुखार': 'fever',
    'ज्वर': 'fever',
    'सर्दी': 'cold',
    'खांसी': 'cold',
    'सिरदर्द': 'headache',
    'डोकेदुखी': 'headache',
    'मधुमेह': 'diabetes',
    'उच्च रक्त शर्करा': 'diabetes',
    'सीने में दर्द': 'chest pain',
    'अम्लता': 'acidity',
    
    // Marathi diseases (नाव)
    'ज्वर': 'fever',
    'सर्दी': 'cold',
    'खोकला': 'cold',
    'डोकेदुखी': 'headache',
    'मधुमेह': 'diabetes',
    'उच्च रक्त साखर': 'diabetes',
    'छातीमध्ये दर्द': 'chest pain',
    'अंबटतेमुळे': 'acidity',
    'एसिडिटी': 'acidity'
};
```

---

**Change 3: Updated initSymptomPicker() function (Line ~2236)**

```javascript
function initSymptomPicker() {
    // ... existing code ...
    
    // When symptom pill is clicked:
    symptomPill.addEventListener('click', function() {
        const symptom = this.textContent.trim();
        
        // Clear previous disease state
        localStorage.removeItem('nirosync_current_disease');
        
        // Map display name to disease identifier
        const diseaseName = (SYMPTOM_TO_DISEASE[symptom] || symptom).toLowerCase().trim();
        const langCode = currentLang.split('-')[0].toLowerCase();
        
        // Call disease query handler
        handleDiseaseQuery(diseaseName, langCode, symptom);
    });
}
```

---

**Change 4: Updated handleDiseaseQuery() function (Line 2262)**

```javascript
function handleDiseaseQuery(diseaseName, languageCode, displayName) {
    // Show user message with disease name
    appendMessage(`${displayName}`, 'user');
    
    // Hide suggestion chips
    const existingChips = canvas.querySelectorAll('.va-suggestion-chips');
    existingChips.forEach(c => c.style.display = 'none');

    // Show analyzing message
    const typing = document.createElement('div');
    typing.className = 'va-msg va-msg-bot';
    typing.id = 'va-typing';
    typing.style.cssText = 'opacity:0.6; font-style:italic; font-size:13px;';
    typing.textContent = t('analyzing');
    canvas.appendChild(typing);
    scrollToBottom();

    // Get or create session ID
    let sessionId = localStorage.getItem('nirosync_session_id');
    if (!sessionId) {
        sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('nirosync_session_id', sessionId);
    }

    // Send disease query in correct format
    const diseaseQueryMessage = {
        type: 'disease_query',
        disease: diseaseName,
        language: languageCode,
        display_name: displayName
    };

    fetch('{% url "chat_api" %}', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': document.querySelector('#va-csrf-form input[name=csrfmiddlewaretoken]')?.value || ''
        },
        body: JSON.stringify({
            message: diseaseQueryMessage,
            language: currentLang,
            session_id: sessionId,
            is_voice: false,
            source: 'disease_button'
        })
    })
    .then(response => response.json())
    .then(data => {
        typing.remove();

        if (data.error || !data.response) {
            appendMessage(`I don't recognize that disease. Please try another disease name or describe your symptoms in detail.`, 'bot');
            setTimeout(() => appendSuggestions(t('moreHelp')), 1000);
            return;
        }

        // Display disease response
        appendMessage(data.response, 'bot');
        
        // Store current disease for state tracking
        localStorage.setItem('nirosync_current_disease', diseaseName);
        
        // If voice synthesis is enabled, speak response with language code
        if (ttsEnabled && data.response) {
            const voiceLang = {
                'en': 'en-US',      // English (US)
                'hi': 'hi-IN',      // Hindi (India)
                'mr': 'mr-IN'       // Marathi (India)
            }[languageCode] || 'en-US';
            
            speakText(data.response, voiceLang);  // Pass language code
        }
        
        // Show suggestions for next steps
        setTimeout(() => appendSuggestions(t('moreHelp')), 1400);
    })
    .catch(error => {
        typing.remove();
        console.error('Disease query error:', error);
        appendMessage('Error connecting to server. Please try again.', 'bot');
    });
}
```

---

##Summary of Code Changes

### Total Files Modified: 6
1. `core/models.py` - Added Disease model
2. `core/views.py` - Updated chat_api(), added handle_disease_query(), modified handle_message()
3. `core/templates/voice_assistant.html` - Updated speakText(), added SYMPTOM_TO_DISEASE, updated handlers
4. `core/migrations/0006_disease_model.py` - NEW database schema
5. `core/management/commands/populate_diseases.py` - NEW management command
6. `core/management/__init__.py` - NEW package marker
7. `core/management/commands/__init__.py` - NEW package marker

### Lines of Code Added: ~2000+
- Database model: ~80 lines
- Database migration: ~40 lines
- Backend API updates: ~300 lines
- Management command: ~300 lines
- Frontend updates: ~200 lines
- Total new documentation: ~1500 lines

---

## Migration Commands

To apply all changes:

```bash
# Step 1: Run migrations
python manage.py migrate

# Step 2: Populate diseases
python manage.py populate_diseases

# Step 3: Start server
python manage.py runserver 0.0.0.0:8000
```

---

## Rollback Plan

If needed to rollback:

```bash
# Unapply migration
python manage.py migrate core 0005

# This will delete Disease table and revert to previous state
```

