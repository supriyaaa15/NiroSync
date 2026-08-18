import os
import json
import re
import random
import requests
from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse
from django.contrib.auth import authenticate, login, logout, get_user_model
from django.contrib.auth.decorators import login_required
from django.views.decorators.csrf import csrf_exempt, ensure_csrf_cookie
from django.views.decorators.http import require_POST
from django.core.mail import send_mail, EmailMultiAlternatives
from django.db import transaction, models
from django.conf import settings
from django.utils import timezone
from datetime import date, datetime, timedelta
from .models import (
    PatientProfile, Medication, EmergencyContact, DoctorProfile,
    Appointment, MedicalSummary, ChatSession, ChatMessage
)
from .forms import (
    PatientProfileForm, MedicationForm, EmergencyContactForm,
    DoctorProfileForm, AppointmentForm, MedicalSummaryForm
)

User = get_user_model()

# ══════════════════════════════════════════════════════════
# DISEASE DATABASE — English + Hindi + Marathi
# ══════════════════════════════════════════════════════════
DISEASE_DATA = {
    "fever": {
        "en": {
            "about": "Fever is elevated body temperature, usually above 38°C (100.4°F), typically caused by an infection.",
            "do": ["Drink plenty of fluids (water, ORS, coconut water)", "Take paracetamol (500–1000mg) if needed", "Rest and keep yourself cool", "Use a wet cloth on forehead"],
            "avoid": ["Cold drinks and ice cream", "Overexertion or physical activity", "Spicy and oily foods"],
            "food": ["Khichdi or plain rice", "Light soups and broths", "Fresh fruits like papaya and watermelon", "Warm water throughout the day"],
            "doctor": "See a doctor if fever is above 103°F (39.4°C), lasts more than 3 days, or is accompanied by severe headache, rash, or breathing difficulty."
        },
        "hi": {
            "about": "बुखार शरीर का तापमान सामान्य से अधिक (38°C से ऊपर) होना है, जो अक्सर संक्रमण के कारण होता है।",
            "do": ["खूब पानी पिएं (पानी, ORS, नारियल पानी)", "ज़रूरत हो तो पेरासिटामोल (500–1000mg) लें", "आराम करें और ठंडे माहौल में रहें", "माथे पर गीला कपड़ा रखें"],
            "avoid": ["ठंडे पेय और आइसक्रीम", "अधिक शारीरिक मेहनत", "तेज मसालेदार और तैलीय खाना"],
            "food": ["खिचड़ी या सादा चावल", "हल्का सूप", "ताज़े फल जैसे पपीता और तरबूज", "दिनभर गर्म पानी पिएं"],
            "doctor": "अगर बुखार 103°F से ऊपर हो, 3 दिन से अधिक रहे, या तेज सिरदर्द, चकत्ते या सांस लेने में तकलीफ हो, तो डॉक्टर से मिलें।"
        },
        "mr": {
            "about": "ताप म्हणजे शरीराचे तापमान सामान्यपेक्षा जास्त (38°C पेक्षा जास्त) असणे, जे सहसा संसर्गामुळे होते.",
            "do": ["भरपूर द्रव प्या (पाणी, ORS, नारळ पाणी)", "आवश्यक असल्यास पॅरासिटामोल (500–1000mg) घ्या", "विश्रांती घ्या आणि थंड वातावरणात रहा", "कपाळावर ओलसर कपडा ठेवा"],
            "avoid": ["थंड पेये आणि आइस्क्रीम", "जास्त शारीरिक श्रम", "तिखट आणि तेलकट अन्न"],
            "food": ["खिचडी किंवा साधा भात", "हलकं सूप", "ताज़ी फळे जसे पपई आणि टरबूज", "दिवसभर कोमट पाणी प्या"],
            "doctor": "जर ताप 103°F पेक्षा जास्त असेल, 3 दिवसांपेक्षा जास्त राहिल, किंवा तीव्र डोकेदुखी, पुरळ किंवा श्वास घेण्यास त्रास असेल तर डॉक्टरांना भेटा."
        }
    },
    "cold": {
        "en": {
            "about": "Common cold is a viral infection of the nose and throat. It is usually harmless and resolves within 7–10 days.",
            "do": ["Drink warm water and herbal teas", "Take steam inhalation twice daily", "Rest well", "Use saline nasal drops"],
            "avoid": ["Cold water and cold foods", "Exposure to dust and smoke", "Sharing utensils"],
            "food": ["Warm soups", "Ginger tea with honey", "Turmeric milk", "Garlic"],
            "doctor": "See a doctor if cold symptoms last more than 10 days, or if you have high fever, ear pain, or difficulty breathing."
        },
        "hi": {
            "about": "सर्दी नाक और गले का एक वायरल संक्रमण है। यह आमतौर पर हानिरहित होती है और 7–10 दिनों में ठीक हो जाती है।",
            "do": ["गर्म पानी और हर्बल चाय पिएं", "दिन में दो बार भाप लें", "पर्याप्त आराम करें", "नमकीन नाक की बूंदों का उपयोग करें"],
            "avoid": ["ठंडा पानी और ठंडे खाद्य पदार्थ", "धूल और धुएं के संपर्क से बचें", "बर्तन साझा न करें"],
            "food": ["गर्म सूप", "शहद के साथ अदरक की चाय", "हल्दी वाला दूध", "लहसुन"],
            "doctor": "अगर सर्दी के लक्षण 10 दिनों से अधिक रहें, या तेज बुखार, कान दर्द, या सांस लेने में तकलीफ हो, तो डॉक्टर से मिलें।"
        },
        "mr": {
            "about": "सर्दी म्हणजे नाक आणि घशाचा विषाणूजन्य संसर्ग. हे सहसा निरुपद्रवी असते आणि 7–10 दिवसांत बरे होते.",
            "do": ["कोमट पाणी आणि हर्बल चहा प्या", "दिवसातून दोनदा वाफ घ्या", "पुरेशी विश्रांती घ्या", "खारट नाकाचे थेंब वापरा"],
            "avoid": ["थंड पाणी आणि थंड पदार्थ", "धूळ आणि धुराच्या संपर्कापासून दूर रहा", "भांडी सामायिक करू नका"],
            "food": ["कोमट सूप", "मधासह आल्याचा चहा", "हळदीचे दूध", "लसूण"],
            "doctor": "जर सर्दीची लक्षणे 10 दिवसांपेक्षा जास्त राहिली, किंवा जास्त ताप, कानदुखी किंवा श्वास घेण्यास त्रास असेल तर डॉक्टरांना भेटा."
        }
    },
    "cough": {
        "en": {
            "about": "A cough is the body's way of clearing the airways. It can be dry or productive (with mucus), caused by infections, allergies or irritants.",
            "do": ["Drink warm water frequently", "Try honey in warm water or tea", "Use steam inhalation", "Elevate head while sleeping"],
            "avoid": ["Smoking and second-hand smoke", "Cold and dusty environments", "Cold foods and drinks"],
            "food": ["Honey", "Ginger tea", "Warm broths", "Turmeric milk"],
            "doctor": "See a doctor if cough lasts more than 3 weeks, produces blood, or is accompanied by chest pain or fever."
        },
        "hi": {
            "about": "खांसी शरीर का वायुमार्ग साफ करने का तरीका है। यह सूखी या बलगम वाली हो सकती है और संक्रमण, एलर्जी या उत्तेजकों के कारण होती है।",
            "do": ["बार-बार गर्म पानी पिएं", "गर्म पानी या चाय में शहद मिलाएं", "भाप लें", "सोते समय सिर ऊंचा रखें"],
            "avoid": ["धूम्रपान और दूसरों के धुएं से बचें", "ठंडे और धूल भरे माहौल से दूर रहें", "ठंडे खाद्य पदार्थों से बचें"],
            "food": ["शहद", "अदरक की चाय", "गर्म शोरबा", "हल्दी वाला दूध"],
            "doctor": "अगर खांसी 3 हफ्तों से अधिक रहे, खून आए, या सीने में दर्द या बुखार हो, तो डॉक्टर से मिलें।"
        },
        "mr": {
            "about": "खोकला म्हणजे शरीर श्वासमार्ग साफ करण्याचा मार्ग. हा कोरडा किंवा कफयुक्त असू शकतो आणि संसर्ग, ऍलर्जी किंवा उत्तेजकांमुळे होतो.",
            "do": ["वारंवार कोमट पाणी प्या", "कोमट पाणी किंवा चहामध्ये मध मिसळा", "वाफ घ्या", "झोपताना डोके उंच ठेवा"],
            "avoid": ["धूम्रपान आणि इतरांच्या धुरापासून दूर रहा", "थंड आणि धुळीच्या वातावरणापासून दूर रहा", "थंड पदार्थ टाळा"],
            "food": ["मध", "आल्याचा चहा", "कोमट सूप", "हळदीचे दूध"],
            "doctor": "जर खोकला 3 आठवड्यांपेक्षा जास्त राहिल, रक्त येत असेल, किंवा छातीत दुखणे किंवा ताप असेल तर डॉक्टरांना भेटा."
        }
    },
    "headache": {
        "en": {
            "about": "Headache is pain or discomfort in the head or neck area. It can be tension-type, migraine, or caused by other conditions.",
            "do": ["Rest in a quiet, dark room", "Stay well hydrated", "Apply a cold or warm compress to forehead", "Try gentle neck stretching"],
            "avoid": ["Loud noises and bright screens", "Caffeine overload", "Skipping meals", "Stress"],
            "food": ["Water-rich foods", "Magnesium-rich foods (bananas, almonds)", "Ginger tea", "Small, regular meals"],
            "doctor": "See a doctor if headache is unusually severe, sudden, or 'thunderclap', or is accompanied by fever, stiff neck, vision changes, or weakness."
        },
        "hi": {
            "about": "सिरदर्द सिर या गर्दन के क्षेत्र में दर्द या बेचैनी है। यह तनाव-प्रकार, माइग्रेन, या अन्य स्थितियों के कारण हो सकता है।",
            "do": ["एक शांत, अंधेरे कमरे में आराम करें", "पानी पर्याप्त मात्रा में पिएं", "माथे पर ठंडा या गर्म कपड़ा लगाएं", "हल्की गर्दन की स्ट्रेचिंग करें"],
            "avoid": ["शोर और तेज रोशनी से बचें", "अधिक कैफीन से बचें", "भोजन न छोड़ें", "तनाव से दूर रहें"],
            "food": ["पानी भरपूर खाद्य पदार्थ", "मैग्नीशियम युक्त खाद्य पदार्थ (केले, बादाम)", "अदरक की चाय", "छोटे-छोटे नियमित भोजन"],
            "doctor": "अगर सिरदर्द असामान्य रूप से गंभीर, अचानक हो, या बुखार, गर्दन का अकड़ना, दृष्टि में परिवर्तन, या कमजोरी के साथ हो, तो डॉक्टर से मिलें।"
        },
        "mr": {
            "about": "डोकेदुखी म्हणजे डोके किंवा मानेच्या क्षेत्रात वेदना किंवा अस्वस्थता. हे तणाव-प्रकार, मायग्रेन किंवा इतर स्थितींमुळे होऊ शकते.",
            "do": ["शांत, अंधाऱ्या खोलीत विश्रांती घ्या", "पुरेसे पाणी प्या", "कपाळावर थंड किंवा उष्ण कापड लावा", "सौम्य मान ताणण्याचा प्रयत्न करा"],
            "avoid": ["आवाज आणि तेजस्वी स्क्रीनपासून दूर रहा", "जास्त कॅफिन टाळा", "जेवण सोडू नका", "तणावापासून दूर रहा"],
            "food": ["पाण्याने समृद्ध अन्न", "मॅग्नेशियमयुक्त अन्न (केळी, बदाम)", "आल्याचा चहा", "लहान, नियमित जेवण"],
            "doctor": "जर डोकेदुखी असामान्यपणे तीव्र, अचानक असेल, किंवा ताप, मान ताठरणे, दृष्टी बदल किंवा अशक्तपणा असेल तर डॉक्टरांना भेटा."
        }
    },
    "body ache": {
        "en": {
            "about": "Body ache involves pain in multiple muscles or joints, commonly accompanying flu, viral infections, or physical overexertion.",
            "do": ["Rest and avoid heavy activity", "Apply warm compress to affected areas", "Take paracetamol if needed", "Stay hydrated"],
            "avoid": ["Strenuous exercise or heavy lifting", "Cold exposure", "Long hours of sitting or standing"],
            "food": ["Anti-inflammatory foods (turmeric, ginger)", "Protein-rich foods for muscle repair", "Plenty of water"],
            "doctor": "See a doctor if body ache persists more than 5 days, is severe, or is accompanied by high fever, rash, or swollen joints."
        },
        "hi": {
            "about": "शरीर दर्द कई मांसपेशियों या जोड़ों में दर्द को शामिल करता है, जो अक्सर फ्लू, वायरल संक्रमण या अत्यधिक शारीरिक मेहनत के साथ होता है।",
            "do": ["आराम करें और भारी गतिविधि से बचें", "प्रभावित क्षेत्रों पर गर्म सेंक लगाएं", "ज़रूरत हो तो पेरासिटामोल लें", "पर्याप्त पानी पिएं"],
            "avoid": ["कठिन व्यायाम या भारी सामान उठाने से बचें", "ठंड के संपर्क से बचें", "लंबे समय तक बैठने या खड़े रहने से बचें"],
            "food": ["सूजन-रोधी खाद्य पदार्थ (हल्दी, अदरक)", "मांसपेशियों की मरम्मत के लिए प्रोटीन युक्त भोजन", "भरपूर पानी"],
            "doctor": "अगर शरीर दर्द 5 दिनों से अधिक रहे, गंभीर हो, या तेज बुखार, चकत्ते, या जोड़ों में सूजन के साथ हो, तो डॉक्टर से मिलें।"
        },
        "mr": {
            "about": "शरीर दुखणे म्हणजे अनेक स्नायू किंवा सांध्यांमध्ये वेदना, जे सहसा फ्लू, विषाणू संसर्ग किंवा जास्त शारीरिक श्रमासह होते.",
            "do": ["विश्रांती घ्या आणि जड क्रियाकलाप टाळा", "प्रभावित भागांवर उष्ण सेक लावा", "आवश्यक असल्यास पॅरासिटामोल घ्या", "पुरेसे पाणी प्या"],
            "avoid": ["कठोर व्यायाम किंवा जड वस्तू उचलणे टाळा", "थंडीच्या संपर्कापासून दूर रहा", "दीर्घकाळ बसणे किंवा उभे राहणे टाळा"],
            "food": ["दाहक-विरोधी अन्न (हळद, आले)", "स्नायू दुरुस्तीसाठी प्रथिनेयुक्त अन्न", "भरपूर पाणी"],
            "doctor": "जर शरीर दुखणे 5 दिवसांपेक्षा जास्त राहिल, तीव्र असेल, किंवा जास्त ताप, पुरळ किंवा सांधे सुजलेले असतील तर डॉक्टरांना भेटा."
        }
    },
    "fatigue": {
        "en": {
            "about": "Fatigue is a constant feeling of tiredness or weakness that is not relieved by rest. It can result from poor sleep, anemia, stress, or underlying illness.",
            "do": ["Ensure 7–9 hours of quality sleep", "Stay hydrated throughout the day", "Take short breaks and avoid overwork", "Eat iron-rich foods"],
            "avoid": ["Late-night screen time", "Excessive caffeine (leads to crashes)", "Skipping meals", "Overexertion"],
            "food": ["Iron-rich foods (spinach, beans, red meat)", "Complex carbohydrates for sustained energy", "Vitamin B12 foods (eggs, dairy)", "Plenty of water"],
            "doctor": "See a doctor if fatigue lasts more than 2 weeks without improvement, or is accompanied by significant weight loss, dizziness, or depression."
        },
        "hi": {
            "about": "थकान एक निरंतर थकान या कमजोरी की भावना है जो आराम से ठीक नहीं होती। यह नींद की कमी, एनीमिया, तनाव या किसी बीमारी के कारण हो सकती है।",
            "do": ["7–9 घंटे की गुणवत्तापूर्ण नींद लें", "दिन भर पर्याप्त पानी पिएं", "छोटे-छोटे ब्रेक लें और अधिक काम से बचें", "आयरन युक्त भोजन खाएं"],
            "avoid": ["रात को देर तक स्क्रीन देखना", "अत्यधिक कैफीन (इससे और अधिक थकान होती है)", "भोजन छोड़ना", "अत्यधिक परिश्रम"],
            "food": ["आयरन युक्त खाद्य पदार्थ (पालक, बीन्स, लाल मांस)", "जटिल कार्बोहाइड्रेट", "विटामिन B12 युक्त खाद्य पदार्थ (अंडे, डेयरी)", "भरपूर पानी"],
            "doctor": "अगर थकान 2 हफ्तों से अधिक बिना सुधार के रहे, या महत्वपूर्ण वजन घटाना, चक्कर आना, या अवसाद के साथ हो, तो डॉक्टर से मिलें।"
        },
        "mr": {
            "about": "थकवा म्हणजे विश्रांतीने बरी न होणारी सततची थकान किंवा अशक्तपणाची भावना. हे झोपेची कमतरता, अॅनिमिया, तणाव किंवा आजारामुळे होऊ शकते.",
            "do": ["7–9 तासांची दर्जेदार झोप घ्या", "दिवसभर पुरेसे पाणी प्या", "लहान विराम घ्या आणि जास्त काम टाळा", "लोहयुक्त अन्न खा"],
            "avoid": ["रात्री उशिरापर्यंत स्क्रीन पाहणे", "जास्त कॅफिन", "जेवण सोडणे", "जास्त श्रम"],
            "food": ["लोहयुक्त अन्न (पालक, बीन्स, लाल मांस)", "जटिल कार्बोहायड्रेट्स", "व्हिटॅमिन B12 अन्न (अंडी, दुग्धजन्य पदार्थ)", "भरपूर पाणी"],
            "doctor": "जर थकवा 2 आठवड्यांपेक्षा जास्त काळ सुधारणा न होता राहिला, किंवा लक्षणीय वजन कमी होणे, चक्कर येणे किंवा नैराश्य असेल तर डॉक्टरांना भेटा."
        }
    },
    "sore throat": {
        "en": {
            "about": "Sore throat is pain, scratchiness or irritation of the throat, often worsened by swallowing. Usually caused by viral or bacterial infections.",
            "do": ["Gargle with warm salt water 3–4 times daily", "Drink warm liquids (tea, broth, warm water)", "Rest your voice", "Use throat lozenges"],
            "avoid": ["Cold or sour foods and drinks", "Pollution, smoke, or dust", "Shouting or straining your voice"],
            "food": ["Warm honey lemon tea", "Ginger tea", "Warm broths", "Soft, easily swallowed foods"],
            "doctor": "See a doctor if throat pain is severe, causes difficulty breathing or swallowing, lasts more than a week, or if you have white patches on the tonsils."
        },
        "hi": {
            "about": "गले में खराश गले में दर्द, खुजली या जलन है, जो अक्सर निगलने पर बढ़ जाती है। यह आमतौर पर वायरल या बैक्टीरियल संक्रमण के कारण होती है।",
            "do": ["दिन में 3–4 बार गर्म नमक के पानी से गरारे करें", "गर्म तरल पदार्थ पिएं (चाय, शोरबा, गर्म पानी)", "अपनी आवाज को आराम दें", "गले के लोज़ेंज का उपयोग करें"],
            "avoid": ["ठंडे या खट्टे खाद्य पदार्थ और पेय", "प्रदूषण, धुएं या धूल से बचें", "चिल्लाने या आवाज पर जोर देने से बचें"],
            "food": ["गर्म शहद नींबू चाय", "अदरक की चाय", "गर्म शोरबा", "नरम, आसानी से निगले जाने वाले खाद्य पदार्थ"],
            "doctor": "अगर गले में दर्द गंभीर हो, सांस लेने या निगलने में कठिनाई हो, एक हफ्ते से अधिक रहे, या टॉन्सिल पर सफेद धब्बे हों, तो डॉक्टर से मिलें।"
        },
        "mr": {
            "about": "घसा दुखणे म्हणजे घशात वेदना, खाज किंवा जळजळ, जी अनेकदा गिळताना वाढते. हे सहसा विषाणू किंवा जिवाणू संसर्गामुळे होते.",
            "do": ["दिवसातून 3–4 वेळा कोमट मीठाच्या पाण्याने गुळण्या करा", "कोमट द्रव पदार्थ प्या (चहा, सूप, कोमट पाणी)", "आवाजाला विश्रांती द्या", "घसा लोझेंज वापरा"],
            "avoid": ["थंड किंवा आंबट अन्न आणि पेये", "प्रदूषण, धूर किंवा धुळीपासून दूर रहा", "ओरडणे किंवा आवाजावर ताण टाळा"],
            "food": ["कोमट मध-लिंबू चहा", "आल्याचा चहा", "कोमट सूप", "मऊ, सहज गिळण्यायोग्य अन्न"],
            "doctor": "जर घसा दुखणे तीव्र असेल, श्वास घेण्यास किंवा गिळण्यास त्रास होत असेल, एका आठवड्यापेक्षा जास्त राहिल, किंवा टॉन्सिलवर पांढरे ठिपके असतील तर डॉक्टरांना भेटा."
        }
    },
    "nausea": {
        "en": {
            "about": "Nausea is an unpleasant sensation that may or may not lead to vomiting. It can be caused by infections, motion sickness, pregnancy, or medications.",
            "do": ["Sit upright or in a comfortable position", "Take slow, small sips of water or ginger ale", "Breathe fresh, cool air", "Try ginger (tea, candy, or capsule)"],
            "avoid": ["Strong odors (perfumes, cooking smells)", "Fatty or spicy foods", "Lying flat immediately after eating"],
            "food": ["Bland crackers or toast", "Ginger tea or ginger candy", "Clear broth", "Small, frequent meals"],
            "doctor": "See a doctor if nausea is severe, lasts more than 2 days, or is accompanied by severe abdominal pain, blood in vomit, or signs of dehydration."
        },
        "hi": {
            "about": "मतली एक अप्रिय अनुभव है जो उल्टी की इच्छा के साथ हो सकती है। यह संक्रमण, गति की बीमारी, गर्भावस्था, या दवाओं के कारण हो सकती है।",
            "do": ["सीधे बैठें या आरामदायक स्थिति में रहें", "धीरे-धीरे छोटे-छोटे घूंट पानी या अदरक एल पिएं", "ताज़ी, ठंडी हवा में सांस लें", "अदरक का उपयोग करें (चाय, कैंडी, या कैप्सूल)"],
            "avoid": ["तेज गंध (परफ्यूम, खाना पकाने की गंध)", "तैलीय या मसालेदार खाना", "खाने के बाद तुरंत लेटने से बचें"],
            "food": ["सादे क्रैकर या टोस्ट", "अदरक की चाय या अदरक कैंडी", "साफ शोरबा", "छोटे-छोटे, बार-बार भोजन"],
            "doctor": "अगर मतली गंभीर हो, 2 दिनों से अधिक रहे, या गंभीर पेट दर्द, उल्टी में खून, या निर्जलीकरण के लक्षण हों, तो डॉक्टर से मिलें।"
        },
        "mr": {
            "about": "मळमळ म्हणजे एक अप्रिय संवेदना जी उलटी होण्याच्या इच्छेसह असू शकते. हे संसर्ग, मोशन सिकनेस, गर्भारपण किंवा औषधांमुळे होऊ शकते.",
            "do": ["सरळ बसा किंवा आरामदायक स्थितीत रहा", "हळूहळू छोटे घोट पाणी किंवा आल्याचा काढा प्या", "ताजी, थंड हवेत श्वास घ्या", "आले वापरा (चहा, कँडी किंवा कॅप्सूल)"],
            "avoid": ["तीव्र वास (परफ्यूम, स्वयंपाकाचा वास)", "तेलकट किंवा तिखट अन्न", "खाल्ल्यानंतर लगेच आडवे पडणे"],
            "food": ["साधे क्रॅकर किंवा टोस्ट", "आल्याचा चहा किंवा आल्याची कँडी", "साफ सूप", "लहान, वारंवार जेवण"],
            "doctor": "जर मळमळ तीव्र असेल, 2 दिवसांपेक्षा जास्त राहिल, किंवा तीव्र पोटदुखी, उलटीत रक्त, किंवा निर्जलीकरणाची लक्षणे असतील तर डॉक्टरांना भेटा."
        }
    },
    "vomiting": {
        "en": {
            "about": "Vomiting is forceful expulsion of stomach contents through the mouth. It can result from infections, food poisoning, motion sickness, or other medical causes.",
            "do": ["Stop eating solid foods until vomiting subsides", "Sip small amounts of ORS or clear fluids every 15 minutes", "Rest in a semi-upright position", "Reintroduce bland foods slowly (BRAT diet)"],
            "avoid": ["Dairy products until recovered", "Solid foods while actively vomiting", "Sweet juices (worsen nausea)"],
            "food": ["ORS (oral rehydration salts)", "Bananas, plain rice, applesauce, toast (BRAT diet)", "Clear broth", "Water in small sips"],
            "doctor": "See a doctor immediately if vomiting contains blood, lasts more than 24 hours, or is accompanied by severe abdominal pain, high fever, or signs of dehydration."
        },
        "hi": {
            "about": "उल्टी मुंह के माध्यम से पेट की सामग्री का बलपूर्वक निष्कासन है। यह संक्रमण, खाद्य विषाक्तता, गति की बीमारी, या अन्य चिकित्सीय कारणों से हो सकती है।",
            "do": ["उल्टी बंद होने तक ठोस खाना बंद करें", "हर 15 मिनट में ORS या साफ तरल पदार्थ के छोटे घूंट लें", "अर्ध-सीधी स्थिति में आराम करें", "धीरे-धीरे सादे खाद्य पदार्थ (BRAT आहार) शुरू करें"],
            "avoid": ["ठीक होने तक डेयरी उत्पाद", "उल्टी होने पर ठोस खाना", "मीठे जूस (मतली बढ़ाते हैं)"],
            "food": ["ORS (मौखिक पुनर्जलीकरण लवण)", "केले, सादा चावल, सेबसाफ, टोस्ट (BRAT आहार)", "साफ शोरबा", "छोटे घूंट में पानी"],
            "doctor": "तुरंत डॉक्टर से मिलें अगर उल्टी में खून हो, 24 घंटे से अधिक रहे, या गंभीर पेट दर्द, तेज बुखार, या निर्जलीकरण के लक्षण हों।"
        },
        "mr": {
            "about": "उलटी म्हणजे तोंडातून पोटातील सामग्री जबरदस्तीने बाहेर काढणे. हे संसर्ग, अन्न विषबाधा, मोशन सिकनेस किंवा इतर वैद्यकीय कारणांमुळे होऊ शकते.",
            "do": ["उलटी थांबेपर्यंत घन अन्न बंद करा", "दर 15 मिनिटांनी ORS किंवा स्वच्छ द्रव पदार्थांचे लहान घोट घ्या", "अर्ध-सरळ स्थितीत विश्रांती घ्या", "हळूहळू साधे अन्न (BRAT आहार) सुरू करा"],
            "avoid": ["बरे होईपर्यंत दुग्धजन्य पदार्थ", "उलटी होत असताना घन अन्न", "गोड रस (मळमळ वाढवतात)"],
            "food": ["ORS (तोंडी पुनर्जलीकरण क्षार)", "केळी, साधा भात, सफरचंद सॉस, टोस्ट (BRAT आहार)", "साफ सूप", "लहान घोटात पाणी"],
            "doctor": "लगेच डॉक्टरांना भेटा जर उलटीत रक्त असेल, 24 तासांपेक्षा जास्त राहिल, किंवा तीव्र पोटदुखी, जास्त ताप किंवा निर्जलीकरणाची लक्षणे असतील."
        }
    },
    "diarrhea": {
        "en": {
            "about": "Diarrhea involves loose, watery stools occurring more than 3 times per day. Usually caused by infection, contaminated food/water, or medication side effects.",
            "do": ["Drink ORS frequently to prevent dehydration", "Rest and avoid strenuous activity", "Wash hands thoroughly", "Continue eating bland foods"],
            "avoid": ["Spicy, fatty, or fried foods", "Dairy products (temporarily)", "Caffeine and alcohol", "Raw vegetables"],
            "food": ["Bananas", "Plain boiled rice", "Boiled potatoes", "Plain toast", "ORS"],
            "doctor": "See a doctor if diarrhea lasts more than 2 days, contains blood or mucus, or you are showing signs of severe dehydration."
        },
        "hi": {
            "about": "दस्त में दिन में 3 से अधिक बार पतले, पानी जैसे मल आते हैं। यह आमतौर पर संक्रमण, दूषित खाना/पानी, या दवाओं के दुष्प्रभाव के कारण होते हैं।",
            "do": ["निर्जलीकरण से बचने के लिए बार-बार ORS पिएं", "आराम करें और कठिन गतिविधि से बचें", "हाथ अच्छी तरह धोएं", "सादे खाद्य पदार्थ खाते रहें"],
            "avoid": ["मसालेदार, तैलीय या तले हुए खाद्य पदार्थ", "डेयरी उत्पाद (अस्थायी रूप से)", "कैफीन और शराब", "कच्ची सब्जियां"],
            "food": ["केले", "सादा उबला चावल", "उबले आलू", "सादा टोस्ट", "ORS"],
            "doctor": "अगर दस्त 2 दिनों से अधिक रहे, खून या बलगम हो, या गंभीर निर्जलीकरण के लक्षण दिखें, तो डॉक्टर से मिलें।"
        },
        "mr": {
            "about": "जुलाब म्हणजे दिवसातून 3 पेक्षा जास्त वेळा पातळ, पाण्यासारखी शौचास होणे. हे सहसा संसर्ग, दूषित अन्न/पाणी किंवा औषधांच्या दुष्परिणामांमुळे होते.",
            "do": ["निर्जलीकरण टाळण्यासाठी वारंवार ORS प्या", "विश्रांती घ्या आणि कठोर क्रियाकलाप टाळा", "हात नीट धुवा", "साधे अन्न खात राहा"],
            "avoid": ["तिखट, तेलकट किंवा तळलेले अन्न", "दुग्धजन्य पदार्थ (तात्पुरते)", "कॅफिन आणि दारू", "कच्च्या भाज्या"],
            "food": ["केळी", "साधा उकडलेला भात", "उकडलेले बटाटे", "साधा टोस्ट", "ORS"],
            "doctor": "जर जुलाब 2 दिवसांपेक्षा जास्त राहिले, रक्त किंवा श्लेष्मा असेल, किंवा तीव्र निर्जलीकरणाची लक्षणे दिसत असतील तर डॉक्टरांना भेटा."
        }
    },
    "diabetes": {
        "en": {
            "about": "Diabetes is a chronic condition where blood glucose levels remain consistently high due to insufficient insulin or insulin resistance.",
            "do": ["Monitor blood sugar levels regularly", "Exercise for at least 30 minutes daily", "Take prescribed medications consistently", "Maintain a healthy weight"],
            "avoid": ["Sugary drinks and sweets", "Refined carbohydrates (white bread, white rice)", "Skipping meals", "Smoking"],
            "food": ["Leafy green vegetables (spinach, methi)", "Whole grains (oats, brown rice)", "Lean proteins (chicken, fish, lentils)", "Low-glycemic fruits (berries, apple)"],
            "doctor": "See a doctor regularly. Seek immediate care if blood sugar is very high or very low, or if you experience chest pain, vision changes, or numbness."
        },
        "hi": {
            "about": "मधुमेह एक पुरानी स्थिति है जहां अपर्याप्त इंसुलिन या इंसुलिन प्रतिरोध के कारण रक्त शर्करा का स्तर लगातार उच्च रहता है।",
            "do": ["नियमित रूप से रक्त शर्करा की जांच करें", "रोजाना कम से कम 30 मिनट व्यायाम करें", "निर्धारित दवाएं नियमित रूप से लें", "स्वस्थ वजन बनाए रखें"],
            "avoid": ["मीठे पेय और मिठाइयां", "परिष्कृत कार्बोहाइड्रेट (सफेद ब्रेड, सफेद चावल)", "भोजन छोड़ना", "धूम्रपान"],
            "food": ["हरी पत्तेदार सब्जियां (पालक, मेथी)", "साबुत अनाज (जई, भूरे चावल)", "दुबले प्रोटीन (चिकन, मछली, दाल)", "कम ग्लाइसेमिक फल (जामुन, सेब)"],
            "doctor": "नियमित रूप से डॉक्टर से मिलें। तुरंत देखभाल लें अगर रक्त शर्करा बहुत अधिक या बहुत कम हो, या सीने में दर्द, दृष्टि में परिवर्तन, या सुन्नपन हो।"
        },
        "mr": {
            "about": "मधुमेह ही एक जुनाट स्थिती आहे जेथे अपुऱ्या इन्सुलिन किंवा इन्सुलिन प्रतिरोधामुळे रक्तातील साखरेची पातळी सतत जास्त राहते.",
            "do": ["नियमितपणे रक्त साखर तपासा", "दररोज किमान 30 मिनिटे व्यायाम करा", "लिहून दिलेली औषधे नियमितपणे घ्या", "निरोगी वजन राखा"],
            "avoid": ["गोड पेये आणि मिठाई", "परिष्कृत कार्बोहायड्रेट्स (पांढरी ब्रेड, पांढरा भात)", "जेवण सोडणे", "धूम्रपान"],
            "food": ["हिरव्या पानदार भाज्या (पालक, मेथी)", "संपूर्ण धान्य (ओट्स, तपकिरी भात)", "दुबळी प्रथिने (चिकन, मासे, डाळी)", "कमी ग्लायसेमिक फळे (बेरी, सफरचंद)"],
            "doctor": "नियमितपणे डॉक्टरांना भेटा. रक्त साखर खूप जास्त किंवा खूप कमी असल्यास, किंवा छातीत दुखणे, दृष्टी बदल किंवा बधिरता असल्यास तत्काळ उपचार घ्या."
        }
    },
    "chest pain": {
        "en": {
            "about": "⚠️ EMERGENCY: Chest pain can indicate a serious cardiac event like a heart attack. Do NOT ignore chest pain.",
            "do": ["STOP all activity immediately and sit or lie down", "Call emergency services (112/108) RIGHT NOW", "Loosen tight clothing around chest and neck", "If prescribed, take nitroglycerin or aspirin as directed"],
            "avoid": ["Any physical exertion or movement", "Eating or drinking until evaluated", "Driving yourself to hospital"],
            "food": ["Nothing until medically evaluated"],
            "doctor": "SEEK EMERGENCY CARE IMMEDIATELY. Call 112 or 108. This is a medical emergency."
        },
        "hi": {
            "about": "⚠️ आपातकाल: सीने में दर्द दिल के दौरे जैसी गंभीर हृदय संबंधी स्थिति का संकेत हो सकता है। सीने के दर्द को नजरअंदाज न करें।",
            "do": ["तुरंत सभी गतिविधि बंद करें और बैठ जाएं या लेट जाएं", "अभी आपातकालीन सेवाओं (112/108) को कॉल करें", "सीने और गर्दन के चारों ओर तंग कपड़ों को ढीला करें", "अगर निर्धारित हो, तो नाइट्रोग्लिसरीन या एस्पिरिन लें"],
            "avoid": ["कोई भी शारीरिक मेहनत या हलचल", "जांच होने तक कुछ खाना-पीना", "खुद अस्पताल ड्राइव करना"],
            "food": ["चिकित्सीय मूल्यांकन होने तक कुछ नहीं"],
            "doctor": "तुरंत आपातकालीन देखभाल लें। 112 या 108 पर कॉल करें। यह एक चिकित्सीय आपातस्थिति है।"
        },
        "mr": {
            "about": "⚠️ आपत्कालीन: छातीत दुखणे हृदयविकाराच्या झटक्यासारख्या गंभीर हृदय स्थितीचे संकेत असू शकते. छातीत दुखण्याकडे दुर्लक्ष करू नका.",
            "do": ["ताबडतोब सर्व क्रियाकलाप थांबवा आणि बसा किंवा झोपा", "आत्ताच आपत्कालीन सेवा (112/108) ला कॉल करा", "छाती आणि मानेभोवती घट्ट कपडे सैल करा", "लिहून दिले असल्यास नायट्रोग्लिसरीन किंवा ऍस्पिरिन घ्या"],
            "avoid": ["कोणतीही शारीरिक हालचाल", "तपासणी होईपर्यंत काहीही खाणे-पिणे", "स्वतः रुग्णालयात गाडी चालवणे"],
            "food": ["वैद्यकीय मूल्यांकन होईपर्यंत काहीही नाही"],
            "doctor": "ताबडतोब आपत्कालीन काळजी घ्या. 112 किंवा 108 ला कॉल करा. ही वैद्यकीय आपत्कालीन परिस्थिती आहे."
        }
    },
    "migraine": {
        "en": {
            "about": "Migraine is a neurological condition causing severe, throbbing headaches, often with nausea, vomiting, and sensitivity to light and sound.",
            "do": ["Rest in a dark, quiet room", "Apply cold pack to forehead or neck", "Stay hydrated", "Take migraine medication (triptans or ibuprofen) early"],
            "avoid": ["Bright lights and screens", "Loud noises", "Certain triggers: strong odors, alcohol, caffeine, certain foods"],
            "food": ["Magnesium-rich foods (spinach, pumpkin seeds, almonds)", "Ginger tea for nausea", "Stay well hydrated"],
            "doctor": "See a doctor if migraines occur more than 4 times per month, are accompanied by neurological symptoms, or if your usual medication is not effective."
        },
        "hi": {
            "about": "माइग्रेन एक न्यूरोलॉजिकल स्थिति है जो गंभीर, धड़कने वाले सिरदर्द का कारण बनती है, अक्सर मतली, उल्टी, और प्रकाश और ध्वनि के प्रति संवेदनशीलता के साथ।",
            "do": ["एक अंधेरे, शांत कमरे में आराम करें", "माथे या गर्दन पर ठंडा पैक लगाएं", "पर्याप्त पानी पिएं", "माइग्रेन दवा (ट्रिप्टान या इबुप्रोफेन) जल्दी लें"],
            "avoid": ["तेज रोशनी और स्क्रीन से बचें", "तेज आवाज से बचें", "कुछ ट्रिगर से बचें: तेज गंध, शराब, कैफीन, कुछ खाद्य पदार्थ"],
            "food": ["मैग्नीशियम युक्त खाद्य पदार्थ (पालक, कद्दू के बीज, बादाम)", "मतली के लिए अदरक की चाय", "खूब पानी पिएं"],
            "doctor": "डॉक्टर से मिलें अगर माइग्रेन महीने में 4 से अधिक बार हो, न्यूरोलॉजिकल लक्षणों के साथ हो, या सामान्य दवा प्रभावी न हो।"
        },
        "mr": {
            "about": "मायग्रेन ही एक न्यूरोलॉजिकल स्थिती आहे ज्यामुळे तीव्र, ठणका देणारी डोकेदुखी होते, अनेकदा मळमळ, उलटी आणि प्रकाश आणि आवाजाची संवेदनशीलता असते.",
            "do": ["अंधाऱ्या, शांत खोलीत विश्रांती घ्या", "कपाळ किंवा मानेवर थंड पॅक लावा", "पुरेसे पाणी प्या", "मायग्रेन औषध (ट्रिप्टन किंवा इबुप्रोफेन) लवकर घ्या"],
            "avoid": ["तेजस्वी दिवे आणि स्क्रीनपासून दूर रहा", "मोठ्या आवाजापासून दूर रहा", "काही ट्रिगर टाळा: तीव्र वास, दारू, कॅफिन, काही अन्न"],
            "food": ["मॅग्नेशियमयुक्त अन्न (पालक, भोपळ्याचे बी, बदाम)", "मळमळसाठी आल्याचा चहा", "भरपूर पाणी प्या"],
            "doctor": "डॉक्टरांना भेटा जर मायग्रेन महिन्यातून 4 पेक्षा जास्त वेळा येत असेल, न्यूरोलॉजिकल लक्षणांसह असेल, किंवा सामान्य औषध प्रभावी नसेल."
        }
    },
    "depression": {
        "en": {
            "about": "Depression is a serious mood disorder causing persistent feelings of sadness, hopelessness, and loss of interest in activities. It is a real medical condition that needs treatment.",
            "do": ["Talk to someone you trust — a friend, family member, or counselor", "Try to maintain a daily routine", "Exercise regularly (even short walks help)", "Seek professional mental health support"],
            "avoid": ["Isolating yourself from others", "Alcohol and substance use", "Negative self-talk", "Making major life decisions during a crisis"],
            "food": ["Omega-3 rich foods (fish, walnuts, flaxseed)", "Balanced, regular meals", "Foods rich in B vitamins (whole grains, legumes)", "Limit alcohol and sugary foods"],
            "doctor": "Please speak to a doctor or mental health professional. If you have thoughts of self-harm or suicide, seek immediate help or call a crisis helpline."
        },
        "hi": {
            "about": "अवसाद एक गंभीर मनोदशा विकार है जो उदासी, निराशा, और गतिविधियों में रुचि खोने की निरंतर भावनाओं का कारण बनता है। यह एक वास्तविक चिकित्सीय स्थिति है जिसका उपचार आवश्यक है।",
            "do": ["किसी विश्वसनीय व्यक्ति से बात करें — कोई मित्र, परिवार का सदस्य, या परामर्शदाता", "दैनिक दिनचर्या बनाए रखने की कोशिश करें", "नियमित व्यायाम करें (छोटी सैर भी मदद करती है)", "पेशेवर मानसिक स्वास्थ्य सहायता लें"],
            "avoid": ["खुद को दूसरों से अलग करना", "शराब और नशीले पदार्थ", "नकारात्मक आत्म-चर्चा", "संकट के दौरान बड़े जीवन निर्णय लेना"],
            "food": ["ओमेगा-3 युक्त खाद्य पदार्थ (मछली, अखरोट, अलसी)", "संतुलित, नियमित भोजन", "B विटामिन युक्त खाद्य पदार्थ (साबुत अनाज, फलियां)", "शराब और मीठे खाद्य पदार्थ सीमित करें"],
            "doctor": "कृपया एक डॉक्टर या मानसिक स्वास्थ्य पेशेवर से बात करें। अगर आत्म-नुकसान या आत्महत्या के विचार आ रहे हों, तो तुरंत मदद लें या संकट हेल्पलाइन पर कॉल करें।"
        },
        "mr": {
            "about": "नैराश्य ही एक गंभीर मनोदशा विकार आहे ज्यामुळे सतत दुःख, निराशा आणि क्रियाकलापांमधील रस कमी होतो. ही एक खरी वैद्यकीय स्थिती आहे ज्यासाठी उपचार आवश्यक आहे.",
            "do": ["एखाद्या विश्वासू व्यक्तीशी बोला — मित्र, कुटुंबातील सदस्य किंवा समुपदेशक", "दैनंदिन दिनचर्या राखण्याचा प्रयत्न करा", "नियमित व्यायाम करा (छोट्या चालीही मदत करतात)", "व्यावसायिक मानसिक आरोग्य समर्थन घ्या"],
            "avoid": ["स्वत:ला इतरांपासून वेगळे करणे", "दारू आणि पदार्थांचे सेवन", "नकारात्मक आत्म-चर्चा", "संकटाच्या वेळी मोठे जीवन निर्णय घेणे"],
            "food": ["ओमेगा-3 समृद्ध अन्न (मासे, अक्रोड, अळशी)", "संतुलित, नियमित जेवण", "B जीवनसत्त्वे समृद्ध अन्न (संपूर्ण धान्य, शेंगा)", "दारू आणि गोड पदार्थ मर्यादित करा"],
            "doctor": "कृपया डॉक्टर किंवा मानसिक आरोग्य व्यावसायिकांशी बोला. जर स्वत:ला इजा किंवा आत्महत्येचे विचार येत असतील, तर तत्काळ मदत घ्या किंवा संकट हेल्पलाइनला कॉल करा."
        }
    },
    "anxiety": {
        "en": {
            "about": "Anxiety is a feeling of unease, worry, or fear that can range from mild to severe. When persistent, it is a recognized medical condition that benefits from professional support.",
            "do": ["Practice deep breathing (4-7-8 technique)", "Try progressive muscle relaxation or meditation", "Maintain regular sleep and exercise routines", "Talk to a therapist or counselor"],
            "avoid": ["Excess caffeine and energy drinks", "Alcohol (worsens anxiety long-term)", "Avoiding situations that cause anxiety (makes it worse)", "Scrolling negative news"],
            "food": ["Chamomile tea (calming)", "Magnesium-rich foods (leafy greens, nuts)", "Avoid excessive sugar and processed food"],
            "doctor": "See a doctor if anxiety interferes with your daily life, causes panic attacks, or if you feel you cannot manage it on your own."
        },
        "hi": {
            "about": "चिंता बेचैनी, चिंता, या भय की एक भावना है जो हल्के से गंभीर तक हो सकती है। जब यह लगातार रहती है, तो यह एक मान्यता प्राप्त चिकित्सीय स्थिति है जिसके लिए पेशेवर सहायता उपयोगी होती है।",
            "do": ["गहरी सांस लेने का अभ्यास करें (4-7-8 तकनीक)", "प्रगतिशील मांसपेशी विश्राम या ध्यान की कोशिश करें", "नियमित नींद और व्यायाम की दिनचर्या बनाए रखें", "एक चिकित्सक या परामर्शदाता से बात करें"],
            "avoid": ["अत्यधिक कैफीन और एनर्जी ड्रिंक", "शराब (दीर्घकालिक में चिंता बढ़ाती है)", "चिंता पैदा करने वाली स्थितियों से बचना (इसे और बुरा बनाता है)", "नकारात्मक समाचार स्क्रोल करना"],
            "food": ["कैमोमाइल चाय (शांत करने वाली)", "मैग्नीशियम युक्त खाद्य पदार्थ (हरी पत्तेदार सब्जियां, नट्स)", "अत्यधिक चीनी और प्रसंस्कृत खाना से बचें"],
            "doctor": "डॉक्टर से मिलें अगर चिंता आपके दैनिक जीवन में बाधा डालती हो, पैनिक अटैक आते हों, या आप इसे खुद संभाल नहीं पा रहे हों।"
        },
        "mr": {
            "about": "चिंता म्हणजे अस्वस्थता, काळजी किंवा भीतीची भावना जी सौम्य ते गंभीर असू शकते. जेव्हा ती सतत असते, तेव्हा ती एक मान्यताप्राप्त वैद्यकीय स्थिती आहे ज्यासाठी व्यावसायिक समर्थन उपयुक्त आहे.",
            "do": ["खोल श्वासोच्छ्वासाचा सराव करा (4-7-8 तंत्र)", "प्रगतीशील स्नायू विश्रांती किंवा ध्यान करण्याचा प्रयत्न करा", "नियमित झोप आणि व्यायामाची दिनचर्या ठेवा", "थेरपिस्ट किंवा समुपदेशकाशी बोला"],
            "avoid": ["जास्त कॅफिन आणि एनर्जी ड्रिंक", "दारू (दीर्घकालीन चिंता वाढवते)", "चिंता निर्माण करणाऱ्या परिस्थिती टाळणे (ते आणखी वाईट करते)", "नकारात्मक बातम्या स्क्रोल करणे"],
            "food": ["कॅमोमाइल चहा (शांत करणारा)", "मॅग्नेशियमयुक्त अन्न (हिरव्या पानदार भाज्या, नट्स)", "जास्त साखर आणि प्रक्रिया केलेले अन्न टाळा"],
            "doctor": "डॉक्टरांना भेटा जर चिंता तुमच्या दैनंदिन जीवनात अडथळा आणत असेल, पॅनिक अटॅक येत असतील, किंवा तुम्ही स्वतः हे व्यवस्थापित करू शकत नसाल."
        }
    },
    "asthma": {
        "en": {
            "about": "Asthma is a chronic respiratory condition where airways become inflamed and narrow, causing difficulty breathing, wheezing, and chest tightness.",
            "do": ["Use rescue inhaler (salbutamol) as prescribed", "Stay in a clean, well-ventilated area", "Identify and avoid your personal triggers", "Follow your asthma action plan"],
            "avoid": ["Smoke, dust, and air pollutants", "Known allergens (pollen, pet dander, mold)", "Cold, dry air", "Strenuous exercise without warm-up"],
            "food": ["Warm foods and drinks", "Anti-inflammatory foods (ginger, turmeric)", "Vitamin D rich foods", "Avoid sulfite-containing foods"],
            "doctor": "If symptoms do not improve within 20 minutes of using your inhaler, seek emergency care immediately. Regular check-ups are essential."
        },
        "hi": {
            "about": "अस्थमा एक पुरानी श्वसन स्थिति है जहां वायुमार्ग सूजे और संकरे हो जाते हैं, जिससे सांस लेने में कठिनाई, घरघराहट, और सीने में कसाव होता है।",
            "do": ["निर्धारित अनुसार रेस्क्यू इनहेलर (सैल्बुटामोल) का उपयोग करें", "स्वच्छ, अच्छी तरह हवादार जगह में रहें", "अपने व्यक्तिगत ट्रिगर को पहचानें और उनसे बचें", "अपनी अस्थमा कार्य योजना का पालन करें"],
            "avoid": ["धुआं, धूल, और वायु प्रदूषक", "ज्ञात एलर्जेन (पराग, पालतू जानवरों के बाल, फफूंदी)", "ठंडी, शुष्क हवा", "बिना वार्म-अप के कठिन व्यायाम"],
            "food": ["गर्म खाद्य पदार्थ और पेय", "सूजन-रोधी खाद्य पदार्थ (अदरक, हल्दी)", "विटामिन D युक्त खाद्य पदार्थ", "सल्फाइट युक्त खाद्य पदार्थ से बचें"],
            "doctor": "यदि इनहेलर का उपयोग करने के 20 मिनट बाद लक्षण नहीं सुधरते, तो तुरंत आपातकालीन देखभाल लें। नियमित जांच आवश्यक है।"
        },
        "mr": {
            "about": "दमा ही एक जुनाट श्वसन स्थिती आहे जेथे वायुमार्ग सूजतात आणि संकुचित होतात, ज्यामुळे श्वास घेण्यास त्रास, घरघर आणि छातीत घट्टपणा होतो.",
            "do": ["लिहून दिल्याप्रमाणे रेस्क्यू इनहेलर (सल्ब्युटामोल) वापरा", "स्वच्छ, चांगले हवेशीर क्षेत्रात रहा", "आपले वैयक्तिक ट्रिगर ओळखा आणि टाळा", "आपल्या दमा कृती योजनेचे अनुसरण करा"],
            "avoid": ["धूर, धूळ आणि वायू प्रदूषक", "ज्ञात ऍलर्जन (परागकण, पाळीव प्राण्यांचे केस, बुरशी)", "थंड, कोरडी हवा", "उबदार न करता कठोर व्यायाम"],
            "food": ["कोमट अन्न आणि पेये", "दाहक-विरोधी अन्न (आले, हळद)", "व्हिटॅमिन D समृद्ध अन्न", "सल्फाइटयुक्त अन्न टाळा"],
            "doctor": "इनहेलर वापरल्यानंतर 20 मिनिटांत लक्षणे सुधारत नसल्यास, ताबडतोब आपत्कालीन काळजी घ्या. नियमित तपासण्या आवश्यक आहेत."
        }
    },
    "pcos": {
        "en": {
            "about": "Polycystic Ovary Syndrome (PCOS) is a hormonal disorder common in women of reproductive age, causing irregular periods, excess androgen, and polycystic ovaries.",
            "do": ["Maintain a healthy weight through diet and exercise", "Exercise at least 150 minutes per week", "Manage stress levels", "Take medications as prescribed by your gynecologist"],
            "avoid": ["Refined carbohydrates and sugary foods", "Processed and junk food", "Sedentary lifestyle", "Stress"],
            "food": ["High-fiber vegetables", "Lean proteins (eggs, fish, legumes)", "Anti-inflammatory foods (berries, leafy greens)", "Low-glycemic index foods"],
            "doctor": "See a gynecologist. Seek immediate care if you have very irregular or painful periods, significant hair growth, or difficulty getting pregnant."
        },
        "hi": {
            "about": "पॉलीसिस्टिक ओवरी सिंड्रोम (PCOS) प्रजनन आयु की महिलाओं में एक सामान्य हार्मोनल विकार है, जो अनियमित मासिक धर्म, अतिरिक्त एण्ड्रोजन, और पॉलीसिस्टिक अंडाशय का कारण बनता है।",
            "do": ["आहार और व्यायाम के माध्यम से स्वस्थ वजन बनाए रखें", "सप्ताह में कम से कम 150 मिनट व्यायाम करें", "तनाव का प्रबंधन करें", "अपने स्त्री रोग विशेषज्ञ द्वारा निर्धारित दवाएं लें"],
            "avoid": ["परिष्कृत कार्बोहाइड्रेट और मीठे खाद्य पदार्थ", "प्रसंस्कृत और जंक फूड", "गतिहीन जीवनशैली", "तनाव"],
            "food": ["उच्च फाइबर वाली सब्जियां", "दुबले प्रोटीन (अंडे, मछली, फलियां)", "सूजन-रोधी खाद्य पदार्थ (जामुन, हरी पत्तेदार सब्जियां)", "कम ग्लाइसेमिक इंडेक्स खाद्य पदार्थ"],
            "doctor": "एक स्त्री रोग विशेषज्ञ से मिलें। तुरंत देखभाल लें अगर बहुत अनियमित या दर्दनाक मासिक धर्म हो, महत्वपूर्ण बाल वृद्धि हो, या गर्भधारण में कठिनाई हो।"
        },
        "mr": {
            "about": "पॉलीसिस्टिक ओव्हरी सिंड्रोम (PCOS) प्रजनन वयाच्या महिलांमध्ये एक सामान्य हार्मोनल विकार आहे, ज्यामुळे अनियमित माहवारी, जास्त एंड्रोजन आणि पॉलीसिस्टिक अंडाशय होतात.",
            "do": ["आहार आणि व्यायामाद्वारे निरोगी वजन राखा", "आठवड्यातून किमान 150 मिनिटे व्यायाम करा", "तणावाचे व्यवस्थापन करा", "तुमच्या स्त्रीरोगतज्ज्ञांनी लिहून दिलेली औषधे घ्या"],
            "avoid": ["परिष्कृत कार्बोहायड्रेट आणि गोड पदार्थ", "प्रक्रिया केलेले आणि जंक फूड", "बैठी जीवनशैली", "तणाव"],
            "food": ["उच्च फायबर भाज्या", "दुबळी प्रथिने (अंडी, मासे, शेंगा)", "दाहक-विरोधी अन्न (बेरी, हिरव्या पानदार भाज्या)", "कमी ग्लायसेमिक इंडेक्स अन्न"],
            "doctor": "स्त्रीरोगतज्ज्ञांना भेटा. खूप अनियमित किंवा वेदनादायक माहवारी, लक्षणीय केसांची वाढ किंवा गर्भधारणेत अडचण असल्यास तत्काळ उपचार घ्या."
        }
    },
    "acne": {
        "en": {
            "about": "Acne is a skin condition that occurs when hair follicles are plugged with oil and dead skin cells, causing pimples, blackheads, and whiteheads.",
            "do": ["Wash face gently twice a day with mild cleanser", "Apply non-comedogenic moisturizer", "Use prescribed topical treatments (benzoyl peroxide, retinoids)", "Keep hair off face"],
            "avoid": ["Popping or squeezing pimples", "Touching face frequently", "Oily and sugary foods", "Harsh scrubs"],
            "food": ["Plenty of water", "Low-glycemic foods", "Omega-3 rich foods (fish, flaxseed)", "Zinc-rich foods (pumpkin seeds, lentils)"],
            "doctor": "See a dermatologist if acne is painful, cystic, causes scarring, or does not improve with over-the-counter treatments."
        },
        "hi": {
            "about": "मुंहासे एक त्वचा की स्थिति है जो तब होती है जब बालों के रोम तेल और मृत त्वचा कोशिकाओं से भर जाते हैं, जिससे फुंसियां, ब्लैकहेड्स और व्हाइटहेड्स होते हैं।",
            "do": ["दिन में दो बार हल्के क्लींजर से चेहरा धीरे से धोएं", "नॉन-कॉमेडोजेनिक मॉइस्चराइज़र लगाएं", "निर्धारित टोपिकल उपचार का उपयोग करें", "बालों को चेहरे से दूर रखें"],
            "avoid": ["फुंसियों को दबाना या निचोड़ना", "बार-बार चेहरा छूना", "तैलीय और मीठे खाद्य पदार्थ", "कठोर स्क्रब"],
            "food": ["भरपूर पानी", "कम ग्लाइसेमिक खाद्य पदार्थ", "ओमेगा-3 युक्त खाद्य पदार्थ", "जिंक युक्त खाद्य पदार्थ"],
            "doctor": "एक त्वचा विशेषज्ञ से मिलें अगर मुंहासे दर्दनाक हों, सिस्टिक हों, दाग छोड़ें, या ओवर-द-काउंटर उपचार से ठीक न हों।"
        },
        "mr": {
            "about": "मुरुम ही त्वचेची स्थिती आहे जी केसांच्या कूपांमध्ये तेल आणि मृत त्वचा पेशी भरल्यावर होते, ज्यामुळे पिंपल्स, ब्लॅकहेड्स आणि व्हाइटहेड्स होतात.",
            "do": ["दिवसातून दोनदा सौम्य क्लींजरने चेहरा हळुवारपणे धुवा", "नॉन-कॉमेडोजेनिक मॉइश्चरायझर लावा", "लिहून दिलेले टॉपिकल उपचार वापरा", "केस चेहऱ्यापासून दूर ठेवा"],
            "avoid": ["पिंपल्स पिळणे किंवा दाबणे", "वारंवार चेहरा स्पर्श करणे", "तेलकट आणि गोड अन्न", "कठोर स्क्रब"],
            "food": ["भरपूर पाणी", "कमी ग्लायसेमिक अन्न", "ओमेगा-3 समृद्ध अन्न", "झिंक समृद्ध अन्न"],
            "doctor": "त्वचाविज्ञानाला भेटा जर मुरुम वेदनादायक असतील, सिस्टिक असतील, डाग सोडत असतील किंवा ओव्हर-द-काउंटर उपचारांनी बरे होत नसतील."
        }
    },
    "thyroid": {
        "en": {
            "about": "Thyroid disorders affect the thyroid gland's hormone production, impacting metabolism. Hypothyroidism (underactive) and hyperthyroidism (overactive) are the most common types.",
            "do": ["Take prescribed thyroid medication at the same time daily", "Get regular thyroid function tests (TSH)", "Exercise regularly", "Manage stress"],
            "avoid": ["Skipping medication", "Raw goitrogenic foods in excess (cabbage, soy) if hypothyroid", "Iodine supplements without doctor's advice"],
            "food": ["Selenium-rich foods (Brazil nuts, eggs)", "Iodine-rich foods (seafood, iodized salt) for hypothyroid", "Lean proteins", "Plenty of vegetables"],
            "doctor": "See a doctor for regular thyroid monitoring. Seek immediate care if you experience rapid heartbeat, extreme fatigue, or significant weight changes."
        },
        "hi": {
            "about": "थायराइड विकार थायराइड ग्रंथि के हार्मोन उत्पादन को प्रभावित करते हैं, जिससे चयापचय पर असर पड़ता है। हाइपोथायरॉइडिज्म (अंडरएक्टिव) और हाइपरथायरॉइडिज्म (ओवरएक्टिव) सबसे सामान्य प्रकार हैं।",
            "do": ["प्रतिदिन एक ही समय पर निर्धारित थायराइड दवा लें", "नियमित थायराइड फंक्शन टेस्ट (TSH) कराएं", "नियमित व्यायाम करें", "तनाव का प्रबंधन करें"],
            "avoid": ["दवा छोड़ना", "हाइपोथायराइड में कच्चे गोइट्रोजेनिक खाद्य पदार्थों की अधिकता", "डॉक्टर की सलाह के बिना आयोडीन सप्लीमेंट"],
            "food": ["सेलेनियम युक्त खाद्य पदार्थ (ब्राजील नट्स, अंडे)", "हाइपोथायराइड के लिए आयोडीन युक्त खाद्य पदार्थ", "दुबले प्रोटीन", "भरपूर सब्जियां"],
            "doctor": "नियमित थायराइड निगरानी के लिए डॉक्टर से मिलें। तेज दिल की धड़कन, अत्यधिक थकान, या महत्वपूर्ण वजन परिवर्तन पर तुरंत देखभाल लें।"
        },
        "mr": {
            "about": "थायरॉईड विकार थायरॉईड ग्रंथीच्या हार्मोन उत्पादनावर परिणाम करतात, चयापचयावर परिणाम करतात. हायपोथायरॉईडिझम (कमी सक्रिय) आणि हायपरथायरॉईडिझम (जास्त सक्रिय) हे सर्वात सामान्य प्रकार आहेत.",
            "do": ["दररोज एकाच वेळी लिहून दिलेली थायरॉईड औषधे घ्या", "नियमित थायरॉईड कार्य चाचण्या (TSH) करा", "नियमित व्यायाम करा", "तणाव व्यवस्थापित करा"],
            "avoid": ["औषध सोडणे", "हायपोथायरॉईडमध्ये कच्च्या गोइट्रोजेनिक अन्नाचा जास्त वापर", "डॉक्टरांच्या सल्ल्याशिवाय आयोडीन सप्लीमेंट"],
            "food": ["सेलेनियम समृद्ध अन्न (ब्राझील नट्स, अंडी)", "हायपोथायरॉईडसाठी आयोडीन समृद्ध अन्न", "दुबळी प्रथिने", "भरपूर भाज्या"],
            "doctor": "नियमित थायरॉईड देखरेखीसाठी डॉक्टरांना भेटा. वेगवान हृदयस्पंदन, अत्यंत थकवा किंवा लक्षणीय वजन बदल असल्यास तत्काळ उपचार घ्या."
        }
    }
}

# ══════════════════════════════════════════════════════════
# COMPREHENSIVE ALIASES  — English + Hindi + Marathi inputs
# ══════════════════════════════════════════════════════════
DISEASE_ALIASES = {
    # ── English aliases ──
    "cold & cough": "cold", "common cold": "cold", "running nose": "cold",
    "runny nose": "cold", "sneezing": "cold", "stuffy nose": "cold",
    "blocked nose": "cold", "nasal congestion": "cold",
    "flu": "fever", "influenza": "fever", "high temperature": "fever",
    "high fever": "fever", "viral fever": "fever",
    "body pain": "body ache", "muscle pain": "body ache", "muscle ache": "body ache",
    "joint pain": "body ache", "back pain": "body ache",
    "tired": "fatigue", "tiredness": "fatigue", "weakness": "fatigue",
    "feeling weak": "fatigue", "no energy": "fatigue", "low energy": "fatigue",
    "stomach upset": "nausea", "upset stomach": "nausea", "feeling sick": "nausea",
    "stomach pain": "nausea", "belly pain": "nausea",
    "throwing up": "vomiting", "puking": "vomiting",
    "loose motion": "diarrhea", "loose motions": "diarrhea", "loose stool": "diarrhea",
    "watery stool": "diarrhea",
    "head pain": "headache", "head ache": "headache",
    "sugar": "diabetes", "blood sugar": "diabetes", "high sugar": "diabetes",
    "thyroid problem": "thyroid", "thyroid disorder": "thyroid",
    "hyperthyroid": "thyroid", "hypothyroid": "thyroid",
    "chest tightness": "asthma", "breathing problem": "asthma",
    "breathing difficulty": "asthma", "wheezing": "asthma",
    "difficulty breathing": "asthma", "shortness of breath": "asthma",
    "pcod": "pcos", "polycystic": "pcos", "irregular periods": "pcos",
    "heart attack": "chest pain", "cardiac": "chest pain", "heart pain": "chest pain",
    "tension headache": "headache", "neck pain": "headache",
    "skin breakout": "acne", "pimples": "acne", "pimple": "acne", "zits": "acne",
    "throat pain": "sore throat", "throat infection": "sore throat",
    "migraine headache": "migraine",
    # ── Hindi text → English disease key ──
    "बुखार": "fever", "बुख़ार": "fever", "ज्वर": "fever", "तापमान": "fever",
    "bukhaar": "fever", "bukhar": "fever", "tapman": "fever",
    "सर्दी": "cold", "जुकाम": "cold", "ज़ुकाम": "cold", "नजला": "cold",
    "sardi": "cold", "zukaam": "cold",
    "खांसी": "cough", "खाँसी": "cough", "khansi": "cough",
    "सिरदर्द": "headache", "सिर दर्द": "headache", "sir dard": "headache",
    "सर दर्द": "headache", "sar dard": "headache",
    "शरीर दर्द": "body ache", "बदन दर्द": "body ache", "shareer dard": "body ache",
    "थकान": "fatigue", "कमजोरी": "fatigue", "थकावट": "fatigue",
    "गले में दर्द": "sore throat", "गले में खराश": "sore throat", "गला दुखना": "sore throat",
    "मतली": "nausea", "जी मिचलाना": "nausea", "उबकाई": "nausea",
    "उल्टी": "vomiting", "उलटी": "vomiting", "ulti": "vomiting",
    "दस्त": "diarrhea", "दस्‍त": "diarrhea", "पेट खराब": "diarrhea",
    "मधुमेह": "diabetes", "शुगर": "diabetes", "sugar ki bimari": "diabetes",
    "अस्थमा": "asthma", "दमा": "asthma",
    "सीने में दर्द": "chest pain", "छाती में दर्द": "chest pain",
    "माइग्रेन": "migraine",
    "अवसाद": "depression", "डिप्रेशन": "depression",
    "चिंता": "anxiety",
    "मुंहासे": "acne", "मुहांसे": "acne", "पिंपल्स": "acne",
    "थायराइड": "thyroid", "थाइरॉइड": "thyroid",
    "पीसीओएस": "pcos", "पीसीओडी": "pcos",
    "मुझे बुखार है": "fever", "मेरे सिर में दर्द है": "headache",
    "मुझे सर्दी है": "cold", "मेरा पेट खराब है": "diarrhea",
    "मुझे खांसी है": "cough", "मेरा गला दुख रहा है": "sore throat",
    # ── Marathi text → English disease key ──
    "ताप": "fever", "ताप आहे": "fever", "मला ताप आहे": "fever",
    "सर्दी आणि खोकला": "cold", "खोकला": "cough",
    "डोकेदुखी": "headache", "डोके दुखते": "headache", "मला डोकेदुखी आहे": "headache",
    "अंगदुखी": "body ache", "शरीर दुखणे": "body ache", "अंग दुखते": "body ache",
    "थकवा": "fatigue",
    "घसा दुखणे": "sore throat", "घशात खवखव": "sore throat", "घसा दुखतो": "sore throat",
    "मळमळ": "nausea", "मळमळ होते": "nausea",
    "जुलाब": "diarrhea", "पोट बिघडले": "diarrhea",
    "छातीत दुखणे": "chest pain",
    "मधुमेह": "diabetes",
    "दमा": "asthma",
    "मायग्रेन": "migraine",
    "नैराश्य": "depression",
    "मुरुम": "acne",
    "थायरॉईड": "thyroid",
    "गुडघ्याचा वेदना": "body ache", "गुडघे दुखतात": "body ache",
    "नाक वाहणे": "cold", "नाक बंद": "cold",
    "पोटदुखी": "nausea", "पोट दुखते": "nausea",
    "उलटी": "vomiting", "उलटी होते": "vomiting",
}


def resolve_disease(text):
    """Resolve disease name to canonical key. Returns (canonical_key, None) or (None, None)."""
    text = text.lower().strip()
    # Remove common sentence patterns to extract disease name
    for prefix in ["i have ", "i am having ", "i feel ", "i'm having ", "i got ",
                    "मुझे ", "मेरे ", "मेरा ", "मेरी ",
                    "मला ", "माझा ", "माझी ", "माझे "]:
        if text.startswith(prefix):
            text = text[len(prefix):].strip()
    # Remove trailing common words
    for suffix in [" है", " हो रहा है", " हो रही है", " आहे", " होत आहे", " होतो", " होते"]:
        if text.endswith(suffix):
            text = text[:-len(suffix)].strip()

    # 1. Direct exact match
    if text in DISEASE_DATA:
        return text, None

    # 2. Alias match
    if text in DISEASE_ALIASES:
        return DISEASE_ALIASES[text], None

    # 3. Partial match on DISEASE_DATA keys
    matches = [d for d in DISEASE_DATA if text in d or d in text]
    if len(matches) == 1:
        return matches[0], None
    if len(matches) > 1:
        return matches[0], None  # Pick first instead of error

    # 4. Partial match on aliases
    alias_matches = [v for k, v in DISEASE_ALIASES.items() if text in k or k in text]
    if alias_matches:
        return alias_matches[0], None

    # 5. Word-level search: check if any word in user input matches a disease or alias
    words = text.split()
    for word in words:
        w = word.strip(".,!?;:")
        if w in DISEASE_DATA:
            return w, None
        if w in DISEASE_ALIASES:
            return DISEASE_ALIASES[w], None

    return None, None  # Not found


def build_disease_response(disease_key, lang, section=None):
    """Build formatted response for a disease in the given language."""
    lang = lang if lang in ("en", "hi", "mr") else "en"
    data = DISEASE_DATA[disease_key]
    content = data.get(lang, data.get("en"))

    # Localized disease display name
    DISEASE_DISPLAY = {
        "en": {}, # Use .title() for English
        "hi": {
            "fever": "बुखार", "cold": "सर्दी", "cough": "खांसी", "headache": "सिरदर्द",
            "body ache": "शरीर दर्द", "fatigue": "थकान", "sore throat": "गले में खराश",
            "nausea": "मतली", "vomiting": "उल्टी", "diarrhea": "दस्त",
            "diabetes": "मधुमेह", "chest pain": "सीने में दर्द", "migraine": "माइग्रेन",
            "depression": "अवसाद", "anxiety": "चिंता", "asthma": "अस्थमा",
            "pcos": "पीसीओएस", "acne": "मुंहासे", "thyroid": "थायराइड",
        },
        "mr": {
            "fever": "ताप", "cold": "सर्दी", "cough": "खोकला", "headache": "डोकेदुखी",
            "body ache": "अंगदुखी", "fatigue": "थकवा", "sore throat": "घसा दुखणे",
            "nausea": "मळमळ", "vomiting": "उलटी", "diarrhea": "जुलाब",
            "diabetes": "मधुमेह", "chest pain": "छातीत दुखणे", "migraine": "मायग्रेन",
            "depression": "नैराश्य", "anxiety": "चिंता", "asthma": "दमा",
            "pcos": "PCOS", "acne": "मुरुम", "thyroid": "थायरॉईड",
        }
    }
    display_name = DISEASE_DISPLAY.get(lang, {}).get(disease_key, disease_key.title())

    if section == "food":
        food_list = "\n- " + "\n- ".join(content["food"])
        if lang == "hi":
            return f"**{display_name} के लिए खाना:**{food_list}"
        elif lang == "mr":
            return f"**{display_name} साठी आहार:**{food_list}"
        return f"**Food for {display_name}:**{food_list}"

    elif section == "avoid":
        avoid_list = "\n- " + "\n- ".join(content["avoid"])
        if lang == "hi":
            return f"**{display_name} में क्या न करें:**{avoid_list}"
        elif lang == "mr":
            return f"**{display_name} मध्ये काय टाळावे:**{avoid_list}"
        return f"**What to avoid for {display_name}:**{avoid_list}"

    elif section == "doctor":
        if lang == "hi":
            return f"**डॉक्टर को कब दिखाएं:**\n{content['doctor']}"
        elif lang == "mr":
            return f"**डॉक्टरांना कधी भेटावे:**\n{content['doctor']}"
        return f"**When to see a doctor:**\n{content['doctor']}"

    elif section == "more":
        do_list = "\n- " + "\n- ".join(content["do"])
        food_list = "\n- " + "\n- ".join(content["food"])
        if lang == "hi":
            return f"**{display_name} में क्या करें:**{do_list}\n\n**खाना:**{food_list}\n\n**डॉक्टर को कब दिखाएं:**\n{content['doctor']}"
        elif lang == "mr":
            return f"**{display_name} मध्ये काय करावे:**{do_list}\n\n**आहार:**{food_list}\n\n**डॉक्टरांना कधी भेटावे:**\n{content['doctor']}"
        return f"**What to do for {display_name}:**{do_list}\n\n**Food:**{food_list}\n\n**When to see a doctor:**\n{content['doctor']}"

    else:
        # Full response
        do_list = "\n- " + "\n- ".join(content["do"])
        avoid_list = "\n- " + "\n- ".join(content["avoid"])
        food_list = "\n- " + "\n- ".join(content["food"])

        if lang == "hi":
            return (
                f"**{display_name}**\n\n"
                f"**के बारे में:**\n{content['about']}\n\n"
                f"**क्या करें:**{do_list}\n\n"
                f"**क्या न करें:**{avoid_list}\n\n"
                f"**क्या खाएं:**{food_list}\n\n"
                f"**डॉक्टर को कब दिखाएं:**\n{content['doctor']}"
            )
        elif lang == "mr":
            return (
                f"**{display_name}**\n\n"
                f"**बद्दल:**\n{content['about']}\n\n"
                f"**काय करावे:**{do_list}\n\n"
                f"**काय टाळावे:**{avoid_list}\n\n"
                f"**काय खावे:**{food_list}\n\n"
                f"**डॉक्टरांना कधी भेटावे:**\n{content['doctor']}"
            )
        else:
            return (
                f"**{display_name}**\n\n"
                f"**About:**\n{content['about']}\n\n"
                f"**What to do:**{do_list}\n\n"
                f"**What to avoid:**{avoid_list}\n\n"
                f"**What to eat:**{food_list}\n\n"
                f"**When to see a doctor:**\n{content['doctor']}"
            )


# ══════════════════════════════════════════════════════════
# INTENT DETECTION — Priority: Emergency > Crisis > Emotional > Booking > Medical
# ══════════════════════════════════════════════════════════
EMERGENCY_KEYWORDS = {
    "en": [
        "chest pain", "can't breathe", "cannot breathe", "not breathing",
        "heart attack", "stroke", "unconscious", "fainted", "seizure",
        "severe bleeding", "heavy bleeding", "choking", "collapsed",
        "paralysis", "sudden numbness", "face drooping", "anaphylaxis",
        "allergic reaction", "swelling throat",
    ],
    "hi": [
        "सीने में दर्द", "छाती में दर्द", "सांस नहीं आ रही", "सांस नहीं",
        "दिल का दौरा", "स्ट्रोक", "बेहोश", "दौरा पड़ा", "दौरा",
        "भारी रक्तस्राव", "खून बह रहा", "बहुत खून", "गिर गया",
        "लकवा", "अचानक सुन्न", "एनाफिलैक्सिस",
    ],
    "mr": [
        "छातीत दुखणे", "छातीत दुखतंय", "श्वास घेत नाही", "श्वास नाही",
        "हृदयविकाराचा झटका", "हृदयविकार", "स्ट्रोक", "बेशुद्ध",
        "खूप रक्तस्त्राव", "जास्त रक्तस्त्राव", "खूप रक्त", "पडला",
        "झटका आला", "अर्धांगवायू", "ऍनाफिलॅक्सिस",
    ]
}

# Confirmation keywords (for emergency appointment prompt)
CONFIRM_KEYWORDS = {
    "en": ["yes", "yeah", "sure", "ok", "okay", "please", "book", "yes please", "do it", "go ahead"],
    "hi": ["हाँ", "हां", "ज़रूर", "ठीक है", "बुक करो", "कर दो", "बुक करें", "हाँ जी"],
    "mr": ["हो", "होय", "नक्की", "ठीक आहे", "बुक करा", "करा", "बुक करो"]
}

CRISIS_KEYWORDS = {
    "en": [
        "suicide", "kill myself", "want to die", "end it all", "end my life",
        "self harm", "harm myself", "don't want to live", "no point living",
        "i want to die", "better off dead", "can't go on",
    ],
    "hi": [
        "आत्महत्या", "मरना चाहता", "मरना है", "मरना चाहती",
        "खुद को नुकसान", "जीना नहीं", "खत्म करना चाहता",
        "मरना चाहता हूँ", "जीने का मन नहीं",
    ],
    "mr": [
        "आत्महत्या", "मरायचं आहे", "जगायचं नाही", "खुद नुकसान",
        "मरण", "जीवन संपू द्या", "मला मरायचं आहे",
    ]
}

EMOTIONAL_KEYWORDS = {
    "en": [
        "lonely", "sad", "alone", "exhausted", "depressed", "anxious",
        "stressed", "overwhelmed", "hopeless", "helpless", "worried",
        "scared", "crying", "useless", "worthless", "empty",
        "i feel sad", "i feel lonely", "feeling down", "feeling bad",
        "nobody cares", "no one cares", "i can't cope",
        "i feel so alone", "feeling depressed", "feeling stressed",
        "i don't feel good", "i feel terrible", "heartbroken",
    ],
    "hi": [
        "अकेला", "अकेली", "दुखी", "उदास", "तनाव", "चिंता", "निराश",
        "परेशान", "रो रहा", "रो रही", "डर", "बेकार", "खाली",
        "मुझे अकेला लगता है", "मैं उदास हूँ", "मन नहीं लगता",
        "बहुत दुखी हूँ", "मन खराब है", "तबीयत ठीक नहीं",
    ],
    "mr": [
        "एकटा", "एकटी", "उदास", "दुःखी", "तणाव", "चिंता", "निराश",
        "रडत", "भीती", "निरुपयोगी", "रिकामं",
        "मला एकटं वाटतं", "मन लागत नाही", "खूप वाईट वाटतं",
    ]
}

BOOKING_KEYWORDS = {
    "en": ["book appointment", "see a doctor", "schedule", "appointment", "meet doctor", "consult"],
    "hi": ["अपॉइंटमेंट", "डॉक्टर से मिलना", "बुक करें", "डॉक्टर को दिखाना"],
    "mr": ["अपॉइंटमेंट", "डॉक्टरांना भेटणे", "बुक करा", "डॉक्टरांकडे जायचे"]
}

# Greeting keywords
GREETING_KEYWORDS = {
    "en": ["hello", "hi", "hey", "good morning", "good afternoon", "good evening", "how are you"],
    "hi": ["नमस्ते", "हेलो", "हैलो", "नमस्कार"],
    "mr": ["नमस्कार", "हेलो", "कसे आहात"]
}

# ── Session context store (in-memory, keyed by session_id) ─────
_SESSION_CONTEXT = {}

def _get_context(session_id):
    if session_id not in _SESSION_CONTEXT:
        _SESSION_CONTEXT[session_id] = {
            "mode": "normal",        # normal / emotional / emergency
            "last_disease": None,
            "turn_count": 0,
        }
    return _SESSION_CONTEXT[session_id]


def detect_intent(text, lang="en"):
    """Detect user intent with strict priority ordering."""
    text_lower = text.lower().strip()
    lang = lang if lang in EMERGENCY_KEYWORDS else "en"
    all_langs = ["en", "hi", "mr"]

    # 1. EMERGENCY — highest priority
    for lk in all_langs:
        if any(k in text_lower for k in EMERGENCY_KEYWORDS.get(lk, [])):
            return "emergency"

    # 2. CRISIS
    for lk in all_langs:
        if any(k in text_lower for k in CRISIS_KEYWORDS.get(lk, [])):
            return "crisis"

    # 3. CONFIRMATION (yes/ok after emergency prompt)
    for lk in all_langs:
        if any(k == text_lower or text_lower.startswith(k) for k in CONFIRM_KEYWORDS.get(lk, [])):
            return "confirm"

    # 4. EMOTIONAL
    for lk in all_langs:
        if any(k in text_lower for k in EMOTIONAL_KEYWORDS.get(lk, [])):
            return "emotional"

    # 5. BOOKING
    for lk in all_langs:
        if any(k in text_lower for k in BOOKING_KEYWORDS.get(lk, [])):
            return "booking"

    # 6. GREETING
    for lk in all_langs:
        if any(k in text_lower for k in GREETING_KEYWORDS.get(lk, [])):
            return "greeting"

    return "medical"


# ══════════════════════════════════════════════════════════
# RESPONSE GENERATORS — Varied, human-like, per language
# ══════════════════════════════════════════════════════════

def get_crisis_response(lang):
    responses = {
        "en": [
            "I'm really sorry you're going through this. You are not alone, and your life matters. Please reach out to iCall helpline: 9152987821, or talk to someone you trust. I'm here with you.",
            "I hear you, and I want you to know that help is available. Please call iCall: 9152987821 right away. You don't have to face this alone. I care about you.",
        ],
        "hi": [
            "मुझे बहुत दुख है कि आप ऐसा महसूस कर रहे हैं। आप अकेले नहीं हैं। कृपया iCall हेल्पलाइन: 9152987821 पर तुरंत कॉल करें। मैं आपके साथ हूँ।",
            "आपकी ज़िंदगी बहुत कीमती है। कृपया iCall: 9152987821 पर संपर्क करें या किसी अपने से बात करें। आप अकेले नहीं हैं, मैं यहाँ हूँ।",
        ],
        "mr": [
            "मला खूप वाईट वाटतं की तुम्ही असं वाटत आहात. तुम्ही एकटे नाही आहात. कृपया iCall हेल्पलाइन: 9152987821 वर कॉल करा. मी तुमच्यासोबत आहे.",
            "तुमचं आयुष्य खूप मौल्यवान आहे. कृपया iCall: 9152987821 वर संपर्क करा किंवा कोणाशी तरी बोला. मी इथे आहे.",
        ]
    }
    opts = responses.get(lang, responses["en"])
    return random.choice(opts)


def get_emotional_response(lang, turn_count=0):
    """Return varied emotional responses based on conversation turn."""
    first_responses = {
        "en": [
            "I'm really glad you told me. I'm here with you. Do you want to talk about what's been going on?",
            "I hear you, and what you're feeling is valid. You don't have to carry this alone. Tell me more about what's on your mind.",
            "That sounds really difficult. I'm here to listen, not to judge. What's been weighing on you?",
        ],
        "hi": [
            "मुझे खुशी है कि आपने मुझे बताया। मैं आपके साथ हूँ। क्या आप बताना चाहेंगे कि क्या हो रहा है?",
            "मैं आपकी बात सुन रहा हूँ, और आप जो महसूस कर रहे हैं वह सामान्य है। आपको अकेले इससे नहीं गुजरना है। बताइए क्या मन में चल रहा है।",
            "यह सचमुच कठिन लगता है। मैं सुनने के लिए यहाँ हूँ। आपको क्या परेशान कर रहा है?",
        ],
        "mr": [
            "तुम्ही मला सांगितलं याचा मला आनंद आहे. मी तुमच्यासोबत आहे. काय चाललंय ते सांगाल का?",
            "मी ऐकत आहे, आणि तुम्हाला जे वाटतंय ते सामान्य आहे. तुम्हाला एकट्याने हे सहन करायची गरज नाही. मनात काय आहे ते सांगा.",
            "हे खरंच कठीण वाटतंय. मी ऐकायला इथे आहे. तुम्हाला काय त्रास आहे?",
        ]
    }
    followup_responses = {
        "en": [
            "I'm still here, listening. Take your time. There's no rush.",
            "Thank you for sharing. It takes courage to open up. How are you feeling right now?",
            "I understand. Would it help to talk about what we can do to make things a little better?",
        ],
        "hi": [
            "मैं अभी भी यहाँ हूँ, सुन रहा हूँ। अपना समय लें, कोई जल्दी नहीं है।",
            "बताने के लिए धन्यवाद। खुलकर बात करना हिम्मत का काम है। अभी आपको कैसा लग रहा है?",
            "मैं समझता हूँ। क्या इस बारे में बात करने से मदद मिलेगी कि चीजें थोड़ी बेहतर कैसे हो सकती हैं?",
        ],
        "mr": [
            "मी अजूनही इथे आहे, ऐकत आहे. तुमचा वेळ घ्या, कोणतीही घाई नाही.",
            "सांगितल्याबद्दल धन्यवाद. मन मोकळं करणं हिमतीचं काम आहे. तुम्हाला आत्ता कसं वाटतंय?",
            "मी समजतो. गोष्टी थोड्या चांगल्या कशा करता येतील याबद्दल बोलायला तुम्हाला मदत होईल का?",
        ]
    }
    pool = followup_responses if turn_count > 0 else first_responses
    opts = pool.get(lang, pool["en"])
    return random.choice(opts)


def get_emergency_response(lang):
    """Emergency alert + appointment prompt."""
    alert = {
        "en": "This may be a serious condition. Immediate medical attention is recommended. Please call 112 or 108 if possible.",
        "hi": "यह गंभीर स्थिति हो सकती है। तुरंत डॉक्टर से संपर्क करें। कृपया 112 या 108 पर कॉल करें।",
        "mr": "ही गंभीर परिस्थिती असू शकते. कृपया त्वरित डॉक्टरांचा सल्ला घ्या. 112 किंवा 108 ला कॉल करा.",
    }
    ask_book = {
        "en": "Would you like me to book an appointment for you?",
        "hi": "क्या मैं आपके लिए अपॉइंटमेंट बुक कर दूं?",
        "mr": "मी तुमच्यासाठी अपॉइंटमेंट बुक करू का?",
    }
    a = alert.get(lang, alert["en"])
    b = ask_book.get(lang, ask_book["en"])
    return f"{a}\n\n{b}"


def get_greeting_response(lang):
    """Time-based greeting."""
    from datetime import datetime as _dt
    hour = _dt.now().hour
    if hour < 12:
        greet = {"en": "Good Morning", "hi": "सुप्रभात", "mr": "शुभ प्रभात"}
    elif hour < 17:
        greet = {"en": "Good Afternoon", "hi": "नमस्कार", "mr": "नमस्कार"}
    else:
        greet = {"en": "Good Evening", "hi": "शुभ संध्या", "mr": "शुभ संध्याकाळ"}

    g = greet.get(lang, greet["en"])
    body = {
        "en": f"{g}! I'm NiroSync AI, your medical assistant. How can I help you today? Tell me your symptoms or select a condition below.",
        "hi": f"{g}! मैं NiroSync AI हूँ, आपका मेडिकल सहायक। आज मैं आपकी कैसे मदद कर सकता हूँ? अपने लक्षण बताएं या नीचे से कोई बीमारी चुनें।",
        "mr": f"{g}! मी NiroSync AI आहे, तुमचा मेडिकल सहाय्यक. आज मी तुम्हाला कशी मदत करू? तुमची लक्षणे सांगा किंवा खालून आजार निवडा.",
    }
    return body.get(lang, body["en"])


def get_general_response(lang):
    """Warm fallback — never say 'not in database'."""
    responses = {
        "en": [
            "I understand your concern. Could you describe your symptoms in a bit more detail? For example, where does it hurt or what are you feeling?",
            "I want to help you better. Can you tell me more about what you're experiencing? You can also select a condition from the options below.",
            "Thank you for reaching out. To give you the best guidance, could you share more details about how you're feeling?",
        ],
        "hi": [
            "मैं आपकी चिंता समझता हूँ। क्या आप अपने लक्षणों के बारे में थोड़ा और बता सकते हैं? जैसे कि कहाँ दर्द है या आप क्या महसूस कर रहे हैं?",
            "मैं आपकी बेहतर मदद करना चाहता हूँ। क्या आप बता सकते हैं कि आपको क्या हो रहा है? आप नीचे से कोई बीमारी भी चुन सकते हैं।",
            "संपर्क करने के लिए धन्यवाद। आपको सही सलाह देने के लिए, क्या आप बता सकते हैं कि आपको कैसा महसूस हो रहा है?",
        ],
        "mr": [
            "मी तुमची चिंता समजतो. तुम्ही तुमच्या लक्षणांबद्दल थोडं अधिक सांगू शकता का? जसे कुठे दुखतंय किंवा काय वाटतंय?",
            "मला तुमची अधिक चांगली मदत करायची आहे. तुम्हाला काय होतंय ते सांगता का? तुम्ही खालून आजार देखील निवडू शकता.",
            "संपर्क केल्याबद्दल धन्यवाद. तुम्हाला योग्य सल्ला देण्यासाठी, तुम्हाला कसं वाटतंय ते सांगता का?",
        ]
    }
    opts = responses.get(lang, responses["en"])
    return random.choice(opts)


# ══════════════════════════════════════════════════════════
# CORE CHAT API
# ══════════════════════════════════════════════════════════
@csrf_exempt
def chat_api(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        message_data = data.get("message")
        lang_input = data.get("language", "en")
        session_id = data.get("session_id", "")
        is_voice = data.get("is_voice", False)

        # Normalize language
        lang = lang_input.split("-")[0].lower()
        if lang not in ("en", "hi", "mr"):
            lang = "en"

        # Get context
        ctx = _get_context(session_id)
        ctx["turn_count"] = ctx.get("turn_count", 0) + 1

        # Get/create patient profile and session
        if request.user.is_authenticated and getattr(request.user, "role", "") == "patient":
            profile = get_object_or_404(PatientProfile, user=request.user)
        else:
            demo_user, _ = get_user_model().objects.get_or_create(
                username="demo_user", defaults={"role": "patient"}
            )
            profile, _ = PatientProfile.objects.get_or_create(user=demo_user)

        session, _ = ChatSession.objects.get_or_create(
            session_id=session_id,
            defaults={"patient": profile, "language": lang}
        )

        # ── DISEASE QUERY (from button click) ──────────────────
        if isinstance(message_data, dict) and message_data.get("type") == "disease_query":
            disease_input = (message_data.get("disease") or "").lower().strip()
            msg_lang = message_data.get("language", lang)
            if msg_lang not in ("en", "hi", "mr"):
                msg_lang = "en"
            section = message_data.get("section")

            ChatMessage.objects.create(session=session, sender="user",
                                       message=f"[Disease Query: {disease_input}]", is_voice=is_voice)

            canonical, _ = resolve_disease(disease_input)

            if canonical is None:
                # Warm fallback — no "not in database" message
                response_text = get_general_response(msg_lang)
            else:
                response_text = build_disease_response(canonical, msg_lang, section)
                ctx["last_disease"] = canonical
                ctx["mode"] = "normal"

            ChatMessage.objects.create(session=session, sender="ai", message=response_text)
            session.total_messages += 2
            session.save()

            is_emergency = canonical == "chest pain" if canonical else False
            return JsonResponse({
                "response": response_text,
                "language": msg_lang,
                "intent": "emergency" if is_emergency else "medical",
                "type": "disease_response",
                "disease": canonical,
                "sentiment": "neutral"
            })

        # ── ACTION BUTTONS (food / avoid / doctor / more) ──────
        if isinstance(message_data, dict) and message_data.get("type") == "action_query":
            action = message_data.get("action", "").lower()
            disease_input = (message_data.get("disease") or "").lower().strip()
            msg_lang = message_data.get("language", lang)
            if msg_lang not in ("en", "hi", "mr"):
                msg_lang = "en"

            canonical, _ = resolve_disease(disease_input)
            if not canonical:
                canonical = ctx.get("last_disease") or list(DISEASE_DATA.keys())[0]

            section_map = {
                "food": "food", "foods": "food", "diet": "food",
                "avoid": "avoid", "precautions": "avoid",
                "doctor": "doctor", "when to see": "doctor",
                "more": "more", "tell me more": "more", "extra": "more"
            }
            section = section_map.get(action, "more")
            response_text = build_disease_response(canonical, msg_lang, section)

            ChatMessage.objects.create(session=session, sender="ai", message=response_text)
            return JsonResponse({
                "response": response_text,
                "language": msg_lang,
                "intent": "medical",
                "type": "action_response"
            })

        # ── REGULAR TEXT MESSAGE ───────────────────────────────
        message_text = str(message_data).strip() if message_data else ""
        if not message_text:
            return JsonResponse({"error": "Empty message"}, status=400)

        ChatMessage.objects.create(session=session, sender="user", message=message_text, is_voice=is_voice)

        # Priority-based intent detection
        intent = detect_intent(message_text, lang)

        # If user is in emotional mode and says something non-medical, stay emotional
        if ctx.get("mode") == "emotional" and intent not in ("emergency", "crisis", "booking"):
            # Check if user is now asking about a disease explicitly
            test_disease, _ = resolve_disease(message_text)
            if test_disease:
                intent = "medical"
                ctx["mode"] = "normal"
            else:
                intent = "emotional"

        response_text = ""
        disease_found = None
        redirect_url = None

        if intent == "emergency":
            response_text = get_emergency_response(lang)
            ctx["mode"] = "awaiting_confirm"  # wait for yes/no

        elif intent == "confirm" and ctx.get("mode") == "awaiting_confirm":
            # User said yes to appointment after emergency
            booking_resp = {
                "en": "Redirecting you to appointment booking...",
                "hi": "आपको अपॉइंटमेंट बुकिंग पर ले जा रहा हूँ...",
                "mr": "तुम्हाला अपॉइंटमेंट बुकिंगवर नेत आहे...",
            }
            response_text = booking_resp.get(lang, booking_resp["en"])
            redirect_url = "/book-appointment/"
            ctx["mode"] = "normal"

        elif intent == "crisis":
            response_text = get_crisis_response(lang)
            ctx["mode"] = "emotional"

        elif intent == "emotional":
            emotional_turn = ctx.get("emotional_turns", 0)
            response_text = get_emotional_response(lang, emotional_turn)
            ctx["mode"] = "emotional"
            ctx["emotional_turns"] = emotional_turn + 1

        elif intent == "greeting":
            response_text = get_greeting_response(lang)
            ctx["mode"] = "normal"

        elif intent == "booking":
            booking_resp = {
                "en": "Redirecting you to appointment booking...",
                "hi": "आपको अपॉइंटमेंट बुकिंग पर ले जा रहा हूँ...",
                "mr": "तुम्हाला अपॉइंटमेंट बुकिंगवर नेत आहे...",
            }
            response_text = booking_resp.get(lang, booking_resp["en"])
            redirect_url = "/book-appointment/"

        else:
            # If mode was awaiting_confirm but user said something else, reset
            if ctx.get("mode") == "awaiting_confirm":
                ctx["mode"] = "normal"

            # Medical intent — try disease resolution
            canonical, _ = resolve_disease(message_text)
            if canonical:
                response_text = build_disease_response(canonical, lang)
                ctx["last_disease"] = canonical
                ctx["mode"] = "normal"
                disease_found = canonical
            else:
                found = None
                text_lower = message_text.lower()
                for key in DISEASE_DATA:
                    if key in text_lower:
                        found = key
                        break
                if not found:
                    for alias_key, alias_val in DISEASE_ALIASES.items():
                        if alias_key in text_lower:
                            found = alias_val
                            break

                if found:
                    response_text = build_disease_response(found, lang)
                    ctx["last_disease"] = found
                    ctx["mode"] = "normal"
                    disease_found = found
                else:
                    response_text = get_general_response(lang)

        ChatMessage.objects.create(session=session, sender="ai", message=response_text)
        session.total_messages += 2
        session.save()

        resp_data = {
            "response": response_text,
            "language": lang,
            "intent": intent,
            "disease": disease_found,
            "sentiment": "neutral" if intent not in ("crisis", "emotional") else intent
        }
        if redirect_url:
            resp_data["redirect"] = redirect_url
        return JsonResponse(resp_data)

    except Exception as e:
        import traceback
        traceback.print_exc()
        return JsonResponse({"error": str(e)}, status=500)


# ══════════════════════════════════════════════════════════
# ALL OTHER VIEWS (unchanged logic, kept clean)
# ══════════════════════════════════════════════════════════

def _redirect_by_role(user):
    if not getattr(user, "is_authenticated", False):
        return redirect("login")
    if getattr(user, "role", None) == "doctor":
        return redirect("doctor_dashboard")
    if getattr(user, "role", None) == "patient":
        return redirect("patient_dashboard")
    if getattr(user, "is_staff", False) or getattr(user, "is_superuser", False):
        return redirect("doctor_dashboard")
    return redirect("login")


def home(request):
    return render(request, "home.html")


@ensure_csrf_cookie
def login_view(request):
    context = {}
    if request.method == "POST":
        identifier = (request.POST.get("username") or "").strip()
        password = request.POST.get("password") or ""
        username = identifier
        if "@" in identifier:
            u = User.objects.filter(email__iexact=identifier).only("username").first()
            if u:
                username = u.username
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            if user.is_staff or user.is_superuser or user.role == "doctor":
                return redirect("doctor_dashboard")
            elif user.role == "patient":
                return redirect("patient_dashboard")
            else:
                context["error"] = "Your account has no role assigned."
        else:
            context["error"] = "Invalid username or password."
    return render(request, "login.html", context)


@login_required
def patient_register(request):
    if request.method == "POST":
        full_name = request.POST.get("full_name", "").strip()
        username = request.POST.get("username", "").strip()
        email = request.POST.get("email", "").strip()
        password = request.POST.get("password", "")
        confirm_password = request.POST.get("confirm_password", "")
        age = request.POST.get("age", "").strip()
        phone = request.POST.get("phone", "").strip()
        errors = []
        if not all([full_name, username, email, password, confirm_password]):
            errors.append("All fields are required.")
        if password != confirm_password:
            errors.append("Passwords do not match.")
        if User.objects.filter(username=username).exists():
            errors.append("Username already taken.")
        if User.objects.filter(email=email).exists():
            errors.append("Email already in use.")
        if age and not age.isdigit():
            errors.append("Age must be a number.")
        if not errors:
            user = User.objects.create_user(username=username, email=email, password=password, role="patient")
            user.first_name = full_name
            user.save()
            PatientProfile.objects.create(user=user, age=int(age) if age else None, phone=phone or None)
            login(request, user)
            return redirect("patient_dashboard")
        return render(request, "patient_register.html", {"errors": errors, "full_name": full_name, "username": username, "email": email, "age": age, "phone": phone})
    return render(request, "patient_register.html")


@login_required
def patient_dashboard(request):
    if request.user.role != "patient":
        return _redirect_by_role(request.user)
    profile, _ = PatientProfile.objects.get_or_create(user=request.user)
    age = None
    if profile.date_of_birth:
        today = date.today()
        age = today.year - profile.date_of_birth.year - ((today.month, today.day) < (profile.date_of_birth.month, profile.date_of_birth.day))
    return render(request, "patient_dashboard.html", {"age": age, "profile": profile, "skip_profile_modal": request.session.get("skip_profile_modal", False)})


@login_required
def profile_view(request):
    if request.user.role != "patient":
        return _redirect_by_role(request.user)
    profile, _ = PatientProfile.objects.get_or_create(user=request.user)
    age = None
    if profile.date_of_birth:
        today = date.today()
        age = today.year - profile.date_of_birth.year - ((today.month, today.day) < (profile.date_of_birth.month, profile.date_of_birth.day))
    return render(request, "profile_detail.html", {"profile": profile, "medications": profile.medications.all(), "emergency_contacts": profile.emergency_contacts.all(), "age": age})


@login_required
def edit_profile(request):
    if request.user.role != "patient":
        return _redirect_by_role(request.user)
    profile, _ = PatientProfile.objects.get_or_create(user=request.user)
    if request.method == "POST":
        form = PatientProfileForm(request.POST, instance=profile)
        if form.is_valid():
            form.save()
            return redirect("profile_view")
    else:
        form = PatientProfileForm(instance=profile)
    return render(request, "edit_profile.html", {"profile": profile, "form": form})


def _doctor_required(request):
    return request.user.is_authenticated and request.user.role == "doctor"


@login_required
def doctor_dashboard(request):
    if not _doctor_required(request):
        return _redirect_by_role(request.user)
    return render(request, "doctor_dashboard.html")


@login_required
def doctor_appointments(request):
    if not _doctor_required(request):
        return _redirect_by_role(request.user)
    return render(request, "doctor_appointments.html")


@login_required
def doctor_patients(request):
    if not _doctor_required(request):
        return _redirect_by_role(request.user)
    return render(request, "doctor_patients.html")


@login_required
def doctor_reports(request):
    if not _doctor_required(request):
        return _redirect_by_role(request.user)
    return render(request, "doctor_reports.html")


@login_required
def doctor_profile_page(request):
    if not _doctor_required(request):
        return _redirect_by_role(request.user)
    return render(request, "doctor_profile.html")


def logout_view(request):
    logout(request)
    return redirect("login")


@login_required
def update_profile_api(request):
    if request.method in ["POST", "PUT"]:
        try:
            data = json.loads(request.body)
            user = request.user
            name = data.get("name", "").strip()
            if name:
                if len(name) < 2:
                    return JsonResponse({"success": False, "error": "Name must be at least 2 characters."}, status=400)
                user.first_name = name
                user.save()
            profile, _ = PatientProfile.objects.get_or_create(user=user)
            form_data = {k: data.get(k, "") for k in ["date_of_birth", "gender", "blood_group", "height", "weight", "phone", "address", "medical_conditions", "allergies"]}
            form_data["date_of_birth"] = data.get("date_of_birth") or data.get("dob", "")
            form = PatientProfileForm(form_data, instance=profile)
            if form.is_valid():
                form.save()
                if "bmi" in data and data["bmi"]:
                    try:
                        profile.bmi = float(data["bmi"])
                    except (ValueError, TypeError):
                        pass
                profile.profile_completed = True
                profile.save()
                request.session.pop("skip_profile_modal", None)
                return JsonResponse({"success": True, "message": "Profile updated successfully"})
            return JsonResponse({"success": False, "error": "Validation failed", "errors": form.errors}, status=400)
        except json.JSONDecodeError:
            return JsonResponse({"success": False, "error": "Invalid request body."}, status=400)
    return JsonResponse({"success": False, "error": "Method not allowed"}, status=405)


@login_required
def skip_profile_modal_api(request):
    if request.method == "POST":
        request.session["skip_profile_modal"] = True
        return JsonResponse({"success": True})
    return JsonResponse({"success": False, "error": "Method not allowed"}, status=405)


@login_required
def voice_assistant_view(request):
    if request.user.role != "patient":
        return _redirect_by_role(request.user)
    return render(request, "voice_assistant.html")


@login_required
def book_appointment(request):
    if request.user.role != "patient":
        return _redirect_by_role(request.user)
    return render(request, "book_appointment.html")


@login_required
def medical_records(request):
    if request.user.role != "patient":
        return _redirect_by_role(request.user)
    return render(request, "medical_records.html")


@login_required
def prescriptions_view(request):
    if request.user.role != "patient":
        return _redirect_by_role(request.user)
    return render(request, "prescriptions.html")


@login_required
def medical_history_view(request):
    if request.user.role != "patient":
        return _redirect_by_role(request.user)
    return render(request, "medical_history.html")


@login_required
def all_appointments_view(request):
    if request.user.role != "patient":
        return _redirect_by_role(request.user)
    return render(request, "all_appointments.html")


@login_required
def book_appointment_view(request):
    if request.user.role != "patient":
        return _redirect_by_role(request.user)
    profile = get_object_or_404(PatientProfile, user=request.user)
    if request.method == "POST":
        if request.content_type == "application/json":
            try:
                data = json.loads(request.body)
                specialization_key = data.get("specialization") or "general"
                doctor = DoctorProfile.objects.filter(specialization=specialization_key, is_available=True).first()
                if not doctor:
                    doctor = DoctorProfile.objects.filter(is_available=True).first()
                if not doctor:
                    raise ValueError("No available doctor found.")
                appointment = Appointment(
                    patient=profile, doctor=doctor,
                    symptoms=data.get("symptoms", ""), duration=data.get("duration", ""),
                    priority=data.get("priority", "medium"), status="pending",
                    appointment_date=date.today(), appointment_time=datetime.now().time()
                )
                symptoms = appointment.symptoms.lower()
                if any(w in symptoms for w in ["chest pain", "difficulty breathing", "severe headache", "unconscious"]):
                    appointment.priority = "urgent"
                elif any(w in symptoms for w in ["fever", "pain", "vomiting"]):
                    appointment.priority = "high"
                appointment.save()
                medical_summary = MedicalSummary.objects.create(
                    appointment=appointment,
                    patient_name=f"{request.user.first_name} {request.user.last_name}",
                    symptoms=appointment.symptoms, duration=appointment.duration,
                    ai_observations=data.get("ai_observation", "AI analysis pending"),
                    suggested_doctor=doctor.specialization,
                    priority_level=appointment.priority,
                    sentiment_detected=data.get("sentiment", "neutral")
                )
                _send_consultation_email(appointment, medical_summary)
                return JsonResponse({"success": True, "appointment_id": appointment.id, "message": "Appointment booked successfully!"})
            except Exception as e:
                return JsonResponse({"success": False, "message": str(e)})
    return render(request, "book_appointment.html", {"doctors": DoctorProfile.objects.filter(is_available=True)})


def _send_consultation_email(appointment, medical_summary):
    try:
        patient = appointment.patient
        doctor = appointment.doctor
        patient_name = f"{patient.user.first_name} {patient.user.last_name}"
        doctor_name = f"Dr. {doctor.user.first_name} {doctor.user.last_name}"
        subject = "🏥 NiroSync AI - New Patient Consultation Report"
        body = f"Patient: {patient_name}\nSymptoms: {appointment.symptoms}\nPriority: {medical_summary.priority_level}\nDoctor: {doctor_name}"
        recipients = [doctor.user.email, settings.EMAIL_HOST_USER]
        send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, list(set(recipients)), fail_silently=True)
        medical_summary.email_sent = True
        medical_summary.email_sent_at = timezone.now()
        medical_summary.save()
    except Exception:
        pass


@login_required
def doctor_dashboard_view(request):
    if not _doctor_required(request):
        return _redirect_by_role(request.user)
    doctor, _ = DoctorProfile.objects.get_or_create(
        user=request.user,
        defaults={"specialization": "general", "license_number": f"LIC-{request.user.id}", "experience_years": 0,
                  "hospital_name": "Medical Facility", "phone": "+91-9876543210",
                  "email": request.user.email or "doctor@example.com", "address": "Medical District",
                  "consultation_fee": 500.00, "is_available": True}
    )
    today = date.today()
    return render(request, "doctor_dashboard.html", {
        "doctor": doctor,
        "todays_appointments": Appointment.objects.filter(doctor=doctor, appointment_date=today).order_by("appointment_time"),
        "pending_appointments": Appointment.objects.filter(doctor=doctor, status="pending", appointment_date__gte=today).order_by("appointment_date", "appointment_time")[:10],
        "recent_summaries": MedicalSummary.objects.filter(appointment__doctor=doctor).select_related("appointment").order_by("-created_at")[:5],
    })


@login_required
def doctor_summary_detail(request, summary_id):
    if not _doctor_required(request):
        return _redirect_by_role(request.user)
    summary = get_object_or_404(MedicalSummary, id=summary_id, appointment__doctor__user=request.user)
    return render(request, "doctor_summary_detail.html", {"summary": summary})


@login_required
def update_appointment_status(request, appointment_id):
    if not _doctor_required(request):
        return JsonResponse({"error": "Unauthorized"}, status=403)
    appointment = get_object_or_404(Appointment, id=appointment_id, doctor__user=request.user)
    if request.method == "POST":
        new_status = request.POST.get("status")
        if new_status in ["confirmed", "completed", "cancelled"]:
            appointment.status = new_status
            appointment.save()
            return JsonResponse({"success": True})
    return JsonResponse({"error": "Invalid request"}, status=400)


@login_required
def send_medical_summary(request, summary_id):
    if not _doctor_required(request):
        return JsonResponse({"error": "Unauthorized"}, status=403)
    summary = get_object_or_404(MedicalSummary, id=summary_id, appointment__doctor__user=request.user)
    try:
        subject = f"NiroSync AI – Patient Report: {summary.patient_name}"
        body = f"Patient: {summary.patient_name}\nSymptoms: {summary.symptoms}\nAI Observations: {summary.ai_observations}"
        recipients = list(filter(None, [summary.appointment.doctor.user.email, summary.appointment.patient.user.email, settings.EMAIL_HOST_USER]))
        send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, list(set(recipients)), fail_silently=False)
        summary.email_sent = True
        summary.email_sent_at = timezone.now()
        summary.save()
        return JsonResponse({"success": True, "message": "Summary sent successfully"})
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=500)


@login_required
def calm_zone_view(request):
    """Render the Calm Zone page"""
    return render(request, 'calm_zone.html')


@csrf_exempt
def ai_escalate_api(request):
    if request.method != "POST":
        return JsonResponse({"success": False, "error": "Method not allowed"}, status=405)

    # 1. Service Key Authentication (Requires N8N_SERVICE_KEY from environment)
    service_key = request.headers.get("X-NiroSync-Service-Key")
    expected_key = os.environ.get("N8N_SERVICE_KEY") or getattr(settings, "N8N_SERVICE_KEY", None)
    if not expected_key or not service_key or service_key != expected_key:
        return JsonResponse({"success": False, "error": "Unauthorized service key"}, status=403)

    try:
        data = json.loads(request.body)
    except Exception:
        return JsonResponse({"success": False, "error": "Invalid JSON body"}, status=400)

    # 2. Input Validation
    session_id = str(data.get("session_id") or "nirosync_session").strip()
    symptoms = str(data.get("symptoms") or "").strip()
    if not symptoms:
        return JsonResponse({"success": False, "error": "Symptoms are required for escalation"}, status=400)

    handover_summary = str(data.get("handover_summary") or symptoms).strip()
    recommended_specialty = data.get("recommended_specialty")

    allowed_specialties = [choice[0] for choice in DoctorProfile.SPECIALIZATION_CHOICES]
    if recommended_specialty and recommended_specialty not in allowed_specialties:
        return JsonResponse({"success": False, "error": f"Invalid specialty choice. Allowed: {allowed_specialties}"}, status=400)

    # 3. Patient Identity Resolution
    chat_session = ChatSession.objects.filter(session_id=session_id).first()
    if chat_session:
        profile = chat_session.patient
    elif request.user.is_authenticated and getattr(request.user, "role", "") == "patient":
        profile, _ = PatientProfile.objects.get_or_create(user=request.user)
    else:
        demo_user, _ = get_user_model().objects.get_or_create(
            username="demo_user", defaults={"role": "patient"}
        )
        profile, _ = PatientProfile.objects.get_or_create(user=demo_user)

    # 4. Duplicate Escalation Protection (10 minute window)
    ten_mins_ago = timezone.now() - timedelta(minutes=10)
    existing_appt = Appointment.objects.filter(
        patient=profile,
        priority="urgent",
        created_at__gte=ten_mins_ago
    ).first()

    if existing_appt:
        return JsonResponse({
            "success": True,
            "duplicate": True,
            "appointment_id": existing_appt.id,
            "doctor_name": f"Dr. {existing_appt.doctor.user.first_name} {existing_appt.doctor.user.last_name}",
            "doctor_email": existing_appt.doctor.user.email,
            "message": "Duplicate escalation prevented; existing emergency record active."
        })

    # 5. Doctor Assignment (Backend owns assignment logic)
    doctor = None
    if recommended_specialty:
        doctor = DoctorProfile.objects.filter(specialization=recommended_specialty, is_available=True).first()
    if not doctor:
        doctor = DoctorProfile.objects.filter(specialization="general", is_available=True).first()
    if not doctor:
        return JsonResponse({
            "success": False,
            "error": "No appropriate specialist or General Physician available for emergency assignment"
        }, status=503)

    # 6. Database Record Creation (Atomic Transaction Boundary)
    with transaction.atomic():
        appointment = Appointment.objects.create(
            patient=profile,
            doctor=doctor,
            appointment_date=date.today(),
            appointment_time=datetime.now().time(),
            symptoms=symptoms,
            duration=data.get("duration", "Acute / Sudden"),
            priority="urgent",
            status="pending",
            ai_recommendation=handover_summary,
            sentiment_analysis="urgent"
        )

        patient_name = f"{profile.user.first_name} {profile.user.last_name}".strip() or profile.user.username
        medical_summary = MedicalSummary.objects.create(
            appointment=appointment,
            patient_name=patient_name,
            symptoms=symptoms,
            duration=data.get("duration", "Acute / Sudden"),
            ai_observations=handover_summary,
            suggested_doctor=doctor.specialization,
            priority_level="urgent",
            sentiment_detected="urgent"
        )

    # 7. Single Authoritative Email Dispatcher
    _send_consultation_email(appointment, medical_summary)

    return JsonResponse({
        "success": True,
        "appointment_id": appointment.id,
        "doctor_name": f"Dr. {doctor.user.first_name} {doctor.user.last_name}",
        "doctor_specialty": doctor.specialization,
        "doctor_email": doctor.user.email,
        "email_sent": medical_summary.email_sent,
        "message": "Emergency escalation processed, DB record created, and doctor notified."
    })