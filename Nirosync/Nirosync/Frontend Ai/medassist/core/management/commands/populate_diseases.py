"""
Management command to populate Disease database with multilingual disease data.
Run with: python manage.py populate_diseases
"""
from django.core.management.base import BaseCommand
from core.models import Disease


class Command(BaseCommand):
    help = 'Populate Disease database with multilingual disease data'

    def handle(self, *args, **options):
        diseases_data = [
            {
                'name': 'fever',
                'name_en': 'Fever',
                'name_hi': 'बुखार',
                'name_mr': 'ताप',
                'symptoms_en': 'Elevated body temperature, chills, body ache, headache, weakness.',
                'symptoms_hi': 'शरीर का तापमान बढ़ा हुआ, ठंड लगना, शरीर दर्द, सिरदर्द, कमजोरी।',
                'symptoms_mr': 'शरीराचे तापमान वाढलेले, थंडी लागणे, अंगदुखी, डोकेदुखी, अशक्तपणा।',
                'causes_en': 'Usually caused by infection (viral or bacterial), inflammation, or immune response.',
                'causes_hi': 'आमतौर पर संक्रमण (वायरल या बैक्टीरियल), सूजन, या प्रतिरक्षा प्रतिक्रिया के कारण।',
                'causes_mr': 'सामान्यतः संसर्ग (व्हायरल किंवा बॅक्टेरियल), सूज, किंवा प्रतिरक्षा प्रतिक्रियेमुळे.',
                'treatment_en': 'Rest, stay hydrated, take paracetamol (500mg) for high fever. Antibiotics if bacterial infection.',
                'treatment_hi': 'आराम करें, तरल पदार्थ लें, उच्च बुखार के लिए पेरासिटामोल (500mg) लें। बैक्टीरियल संक्रमण के लिए एंटीबायोटिक्स।',
                'treatment_mr': 'विश्रांती घ्या, द्रव्य घ्या, उच्च तापासाठी पॅरासिटामॉल (500mg) घ्या. बॅक्टेरियल संसर्गासाठी अँटिबायोटिक्स.',
                'prevention_en': 'Wash hands frequently, maintain hygiene, avoid close contact with sick people, stay vaccinated.',
                'prevention_hi': 'हाथों को बार-बार धोएं, स्वच्छता बनाएं रखें, बीमार लोगों से दूर रहें, टीकाकरण करवाएं।',
                'prevention_mr': 'हाती वारंवार धुवा, स्वच्छता राखा, आजारी लोकांपासून दूर राहा, लस घ्या.',
                'severity': 'medium',
                'recommended_specialist': 'General Physician'
            },
            {
                'name': 'cold',
                'name_en': 'Common Cold',
                'name_hi': 'सर्दी',
                'name_mr': 'सर्दी',
                'symptoms_en': 'Runny nose, nasal congestion, sneezing, mild cough, sore throat.',
                'symptoms_hi': 'नाक बहना, नाक की जकड़न, छींक आना, हल्की खांसी, गले में खराश।',
                'symptoms_mr': 'नाक वाहणे, नाक बंद होणे, शिंकणे, हल्का खोकला, घसा दुखणे.',
                'causes_en': 'Viral infection (rhinovirus, coronavirus, etc.), transmitted through air or contact.',
                'causes_hi': 'वायरल संक्रमण (राइनोवायरस, कोरोनावायरस, आदि), हवा या संपर्क के माध्यम से संचारित।',
                'causes_mr': 'व्हायरल संसर्ग (राइनोव्हायरस, कोरोनाव्हायरस, इत्यादी), हवा किंवा संपर्कामार्गे संचारित.',
                'treatment_en': 'Rest, fluids, warm liquids (tea, soup), antihistamines for runny nose, nasal decongestants.',
                'treatment_hi': 'आराम, तरल पदार्थ, गर्म पेय (चाय, सूप), नाक बहने के लिए एंटीहिस्टामाइन, नाक डिकॉन्गेस्टेंट।',
                'treatment_mr': 'विश्रांती, द्रव्य, उष्ण पेय (चहा, सूप), नाक वाहण्यासाठी अँटीहिस्टामाइन, नाक डिकॉन्जेस्टेंट.',
                'prevention_en': 'Wash hands often, use tissues when sneezing, maintain distance from others, boost immunity.',
                'prevention_hi': 'बार-बार हाथ धोएं, छींकते समय टिश्यू का उपयोग करें, दूसरों से दूरी रखें, प्रतिरक्षा को मजबूत करें।',
                'prevention_mr': 'वारंवार हाती धुवा, शिंकताना टिश्यू वापरा, इतरांपासून अंतर राखा, रोग प्रतिकारशक्ती वाढवा.',
                'severity': 'low',
                'recommended_specialist': 'General Physician'
            },
            {
                'name': 'headache',
                'name_en': 'Headache',
                'name_hi': 'सिरदर्द',
                'name_mr': 'डोकेदुखी',
                'symptoms_en': 'Pain in head, throbbing sensation, pressure, light sensitivity, sometimes nausea.',
                'symptoms_hi': 'सिर में दर्द, थपथपाहट का अनुभव, दबाव, प्रकाश संवेदनशीलता, कभी-कभी मतली।',
                'symptoms_mr': 'डोक्यात दुखणे, थपले पडण्याचा अनुभव, दबाव, प्रकाश संवेदनशीलता, कधी कधी मळमळ.',
                'causes_en': 'Stress, dehydration, poor posture, lack of sleep, tension, migraine, or underlying conditions.',
                'causes_hi': 'तनाव, निर्जलीकरण, खराब मुद्रा, नींद की कमी, तनाव, माइग्रेन, या अंतर्निहित स्थितियां।',
                'causes_mr': 'तणाव, निर्जलीकरण, खराब मुद्रा, झोपेची कमी, तणाव, माइग्रेन, किंवा अंतर्निहित स्थिती.',
                'treatment_en': 'Rest in darkroom, hydrate well, take paracetamol (500mg) or ibuprofen (200mg), apply cold/warm compress.',
                'treatment_hi': 'अंधेरे कमरे में आराम करें, अच्छी तरह से हाइड्रेट करें, पेरासिटामोल (500mg) या इबुप्रोफेन (200mg) लें, ठंडी/गर्म सिकाई लगाएं।',
                'treatment_mr': 'अंधारलेल्या खोलीत विश्रांती घ्या, चांगल्या प्रकारे हायड्रेट करा, पॅरासिटामॉल (500mg) किंवा इबुप्रोफेन (200mg) घ्या, शीतल/उष्ण संकुचन लागू करा.',
                'prevention_en': 'Manage stress, stay hydrated, maintain good posture, regular exercise, adequate sleep.',
                'prevention_hi': 'तनाव प्रबंधन करें, हाइड्रेटेड रहें, अच्छी मुद्रा बनाएं रखें, नियमित व्यायाम, पर्याप्त नींद।',
                'prevention_mr': 'तणाव व्यवस्थापन करा, हायड्रेटेड राहा, चांगली मुद्रा राखा, नियमित व्यायाम, पुरेशी नींद.',
                'severity': 'low',
                'recommended_specialist': 'General Physician'
            },
            {
                'name': 'diabetes',
                'name_en': 'Diabetes',
                'name_hi': 'मधुमेह',
                'name_mr': 'मधुमेह',
                'symptoms_en': 'Excessive thirst, frequent urination, fatigue, weight loss, blurred vision, slow wound healing.',
                'symptoms_hi': 'अत्यधिक प्यास, बार-बार पेशाब आना, थकान, वजन घटना, धुंधली दृष्टि, धीमी घाव भरना।',
                'symptoms_mr': 'अत्यधिक तहान, वारंवार लघवी, थकवा, वजन कमी होणे, धुसर दृष्टी, धीमी घाव भरणे.',
                'causes_en': 'Insufficient insulin production or insulin resistance, genetic factors, obesity, sedentary lifestyle.',
                'causes_hi': 'अपर्याप्त इंसुलिन उत्पादन या इंसुलिन प्रतिरोध, आनुवंशिक कारक, मोटापा, गतिहीन जीवनशैली।',
                'causes_mr': 'अपर्याप्त इन्सुलिन उत्पादन किंवा इन्सुलिन प्रतिरोध, आनुवंशिक कारक, मोटापा, निष्क्रिय जीवनशैली.',
                'treatment_en': 'Insulin or oral medications, dietary management (low sugar), regular exercise, blood glucose monitoring.',
                'treatment_hi': 'इंसुलिन या मौखिक दवाएं, आहार प्रबंधन (कम शक्करा), नियमित व्यायाम, रक्त ग्लूकोज़ निगरानी।',
                'treatment_mr': 'इन्सुलिन किंवा मौखिक औषधे, आहार व्यवस्थापन (कमी साखर), नियमित व्यायाम, रक्त ग्लूकोज़ निरीक्षण.',
                'prevention_en': 'Maintain healthy weight, regular exercise, balanced diet (high fiber), reduce sugar intake, manage stress.',
                'prevention_hi': 'स्वस्थ वजन बनाएं रखें, नियमित व्यायाम, संतुलित आहार (उच्च फाइबर), शक्कर का सेवन कम करें, तनाव प्रबंधन।',
                'prevention_mr': 'स्वस्थ वजन राखा, नियमित व्यायाम, संतुलित आहार (उच्च फाइबर), साखरेचे सेवन कमी करा, तणाव व्यवस्थापन.',
                'severity': 'high',
                'recommended_specialist': 'Endocrinologist'
            },
            {
                'name': 'chest pain',
                'name_en': 'Chest Pain',
                'name_hi': 'सीने में दर्द',
                'name_mr': 'छातीत दुखणे',
                'symptoms_en': 'Sharp or dull pain in chest, pressure, shortness of breath, sweating, pain in arm/neck/jaw.',
                'symptoms_hi': 'सीने में तीव्र या सुस्त दर्द, दबाव, सांस फूलना, पसीना आना, बाहु/गर्दन/जबड़े में दर्द।',
                'symptoms_mr': 'छातीत तीव्र किंवा सुस्त दुखणे, दबाव, श्वास लागणे, घाम येणे, बाहूत/मानेत/जबड्यात दुखणे.',
                'causes_en': '⚠️ URGENT: Could indicate heart attack, angina, pulmonary embolism, or other serious conditions. SEEK EMERGENCY CARE!',
                'causes_hi': '⚠️ आपातकाल: दिल का दौरा, एनजाइना, फेफड़ों में रक्त का थक्का, या अन्य गंभीर स्थितियों का संकेत हो सकता है। तत्काल चिकित्सा सहायता लें!',
                'causes_mr': '⚠️ आपातकाल: हृदयविकार, एंजाइना, फुफ्फुसातील रक्त गाठ, किंवा इतर गंभीर स्थितीचा संकेत असू शकते. तत्काळ वैद्यकीय मदत घ्या!',
                'treatment_en': '🚨 EMERGENCY: Call 108 immediately! Do not drive. Rest, loosen tight clothing, chew aspirin if available.',
                'treatment_hi': '🚨 आपातकाल: तत्काल 108 पर कॉल करें! ड्राइव न करें। आराम करें, सख्त कपड़े ढीले करें, यदि उपलब्ध हो तो एस्पिरिन चबाएं।',
                'treatment_mr': '🚨 आपातकाल: लगेच 108 ला कॉल करा! ड्राइव करू नका. विश्रांती घ्या, घट्ट कपडे सैल करा, उपलब्ध असल्यास अ्स्पिरिन चावा.',
                'prevention_en': 'Maintain healthy hearts: exercise, healthy diet, no smoking, stress management, regular checkups.',
                'prevention_hi': 'स्वस्थ हृदय बनाएं रखें: व्यायाम, स्वस्थ आहार, धूम्रपान न करें, तनाव प्रबंधन, नियमित जांच।',
                'prevention_mr': 'स्वस्थ हृदय राखा: व्यायाम, स्वस्थ आहार, धूम्रपान करू नका, तणाव व्यवस्थापन, नियमित तपासणी.',
                'severity': 'emergency',
                'recommended_specialist': 'Cardiologist'
            },
            {
                'name': 'acidity',
                'name_en': 'Acidity',
                'name_hi': 'एसिडिटी',
                'name_mr': 'अम्लपित्त',
                'symptoms_en': 'Heartburn, chest burning, sour taste, bloating, gas, nausea, discomfort after eating.',
                'symptoms_hi': 'सीने में जलन, सीने में दर्द, खट्टा स्वाद, पेट फूलना, गैस, मतली, खाने के बाद बेचैनी।',
                'symptoms_mr': 'छातीत जळजळ, सीने में दर्द, खट्टा चव, पोट फुगणे, वायू, मळमळ, खाणेनंतर बेचैनी.',
                'causes_en': 'Spicy/fatty foods, caffeine, alcohol, irregular meals, stress, smoking, obesity, pregnancy.',
                'causes_hi': 'मसालेदार/वसायुक्त खाद्य पदार्थ, कैफीन, शराब, अनियमित भोजन, तनाव, धूम्रपान, मोटापा, गर्भावस्था।',
                'causes_mr': 'मसालेदार/वसायुक्त खाद्य, कॅफिन, अल्कोहोल, अनियमित भोजन, तणाव, धूम्रपान, मोटापा, गर्भधारणा.',
                'treatment_en': 'Eat light meals, avoid trigger foods, take antacids (e.g., Gelusil), eat 2-3 hours before sleep.',
                'treatment_hi': 'हल्का भोजन खाएं, ट्रिगर खाद्य पदार्थ से बचें, एंटासिड लें (उदा। जेलूसिल), सोने से 2-3 घंटे पहले खाएं।',
                'treatment_mr': 'हल्का भोजन खा, ट्रिगर खाद्य टाळा, अँटॅसिड घ्या (उदा. जेलूसिल), झोपण्यापूर्वी 2-3 तास खा.',
                'prevention_en': 'Avoid spicy/fatty foods, minimize coffee/alcohol, eat slowly and regularly, maintain healthy weight.',
                'prevention_hi': 'मसालेदार/वसायुक्त खाद्य पदार्थ से बचें, कॉफी/शराब को कम करें, धीरे-धीरे और नियमित रूप से खाएं, स्वस्थ वजन बनाएं रखें।',
                'prevention_mr': 'मसालेदार/वसायुक्त खाद्य टाळा, कॉफी/अल्कोहोल कमी करा, हळू हळू आणि नियमितपणे खा, स्वस्थ वजन राखा.',
                'severity': 'low',
                'recommended_specialist': 'General Physician'
            },
        ]
        
        created_count = 0
        for data in diseases_data:
            disease, created = Disease.objects.update_or_create(
                name=data['name'],
                defaults=data
            )
            if created:
                created_count += 1
                self.stdout.write(self.style.SUCCESS(f'✓ Created: {data["name_en"]}'))
            else:
                self.stdout.write(self.style.WARNING(f'✓ Updated: {data["name_en"]}'))
        
        self.stdout.write(self.style.SUCCESS(f'\n✅ Successfully populated {created_count} diseases in database'))
