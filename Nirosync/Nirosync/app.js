// ══════════════════════════════════════════════════════════════════════════════
// NiroSync AI · app.js — COMPLETE REBUILD
// ══════════════════════════════════════════════════════════════════════════════

// ── GLOBAL STATE ─────────────────────────────────────────────────────────────
const state = {
  lang: 'en',
  langName: 'English',
  isListening: false,
  awaitingBooking: false,
  sessionId: 'nirosync_' + Date.now(),
  ttsEnabled: true,
  isAISpeaking: false,
  currentDisease: null,
  lastAction: null,
};

// ── LANGUAGE MAP ──────────────────────────────────────────────────────────────
const LANG_MAP = { en: 'en-US', hi: 'hi-IN', mr: 'mr-IN' };

// ══════════════════════════════════════════════════════════════════════════════
// 🧠 CENTRAL DISEASE DATABASE
// ══════════════════════════════════════════════════════════════════════════════
const DISEASE_DB = {

  // ── FEVER ─────────────────────────────────────────────────────────────────
  "fever": {
    danger: false,
    keywords: {
      en: ["fever","high temperature","high temp","body temperature"],
      hi: ["बुखार","तेज बुखार","बुखार है","बुखार हो"],
      mr: ["ताप","तीव्र ताप","ताप आहे","ताप आलाय"]
    },
    en: {
      about: "Fever is your body's natural defense — it means your immune system is fighting an infection. Common causes include viral infections, flu, or bacterial illness.",
      do: ["Rest as much as possible","Drink plenty of water, coconut water, and ORS","Take paracetamol (500mg) every 6 hours if temp > 38.5°C","Use a wet cloth on forehead to cool down","Monitor temperature every 4 hours"],
      avoid: ["Avoid cold drinks and ice cream","Don't skip meals — eat light food","Avoid strenuous physical activity","Don't take aspirin if under 18"],
      food: ["Warm dal khichdi, rice porridge","Vegetable soup, chicken soup","Fresh fruit juices (orange, mosambi)","Coconut water, tulsi tea, ginger tea"],
      doctor: "See a doctor if fever is above 103°F (39.4°C), lasts more than 3 days, causes severe headache, rash, or difficulty breathing."
    },
    hi: {
      about: "बुखार आपके शरीर की प्राकृतिक रक्षा प्रणाली का हिस्सा है — इसका मतलब है कि आपकी रोग प्रतिरोधक क्षमता संक्रमण से लड़ रही है। सामान्य कारण: वायरल संक्रमण, फ्लू, या बैक्टीरियल बीमारी।",
      do: ["जितना हो सके आराम करें","खूब पानी, नारियल पानी और ORS पिएं","तापमान 38.5°C से अधिक होने पर पैरासिटामोल लें","माथे पर ठंडे पानी की पट्टी रखें","हर 4 घंटे में तापमान जांचें"],
      avoid: ["ठंडे पेय और आइसक्रीम से बचें","खाना न छोड़ें — हल्का भोजन करें","भारी शारीरिक गतिविधि न करें","18 वर्ष से कम उम्र में एस्पिरिन न लें"],
      food: ["गर्म दाल खिचड़ी, चावल का दलिया","सब्जी का सूप, चिकन सूप","ताजे फलों का रस (संतरा, मौसमी)","नारियल पानी, तुलसी की चाय, अदरक की चाय"],
      doctor: "डॉक्टर से मिलें यदि बुखार 103°F से ऊपर है, 3 दिन से अधिक रहता है, या गंभीर सिरदर्द, दाने या सांस लेने में कठिनाई हो।"
    },
    mr: {
      about: "ताप हे तुमच्या शरीराच्या नैसर्गिक संरक्षण प्रणालीचा भाग आहे — याचा अर्थ तुमची रोगप्रतिकारक शक्ती संसर्गाशी लढत आहे. सामान्य कारणे: विषाणूजन्य संसर्ग, फ्लू किंवा जीवाणूजन्य आजार.",
      do: ["शक्य तितकी विश्रांती घ्या","भरपूर पाणी, नारळ पाणी आणि ORS प्या","तापमान 38.5°C पेक्षा जास्त असल्यास पॅरासिटामोल घ्या","कपाळावर ओला कापड ठेवा","दर 4 तासांनी तापमान तपासा"],
      avoid: ["थंड पेय आणि आइस्क्रीम टाळा","जेवण सोडू नका — हलके अन्न खा","जड शारीरिक काम करू नका","18 वर्षांखाली ऍस्पिरिन देऊ नका"],
      food: ["गरम दाल खिचडी, तांदळाची पेज","भाजीचे सूप, चिकन सूप","ताजे फळांचे रस (संत्रा, मोसंबी)","नारळ पाणी, तुळशीचा चहा, आल्याचा चहा"],
      doctor: "डॉक्टरांना भेट द्या जर ताप 103°F पेक्षा जास्त असेल, 3 दिवसांपेक्षा जास्त राहिल्यास, तीव्र डोकेदुखी, पुरळ किंवा श्वास घेण्यास त्रास असल्यास."
    }
  },

  // ── COLD & COUGH ──────────────────────────────────────────────────────────
  "cold & cough": {
    danger: false,
    keywords: {
      en: ["cold","cough","cold and cough","coughing","common cold","sniffles"],
      hi: ["सर्दी","खांसी","जुकाम","खाँसी","सर्दी-खांसी","सर्दी खांसी"],
      mr: ["सर्दी","खोकला","सर्दी खोकला","खोकत आहे"]
    },
    en: {
      about: "Cold and cough are usually caused by viral infections of the upper respiratory tract. They are very common and most people recover in 7–10 days.",
      do: ["Inhale steam twice daily with Vicks or tulsi leaves","Gargle with warm salt water 3 times a day","Drink warm fluids throughout the day","Rest well and sleep adequately","Use honey-ginger mix for throat soothing"],
      avoid: ["Cold water, cold beverages, ice cream","Smoking or dusty environments","AC/fan directly on your body","Skipping meals or sleep"],
      food: ["Turmeric milk (haldi doodh)","Ginger-tulsi tea","Warm dal soup, khichdi","Honey with warm water (1 tsp each morning)","Chicken soup or vegetable broth"],
      doctor: "See a doctor if cough lasts more than 2 weeks, you cough up blood, or breathing becomes difficult."
    },
    hi: {
      about: "सर्दी और खांसी आमतौर पर ऊपरी श्वसन तंत्र के वायरल संक्रमण से होती है। यह बहुत आम है और अधिकांश लोग 7-10 दिनों में ठीक हो जाते हैं।",
      do: ["रोज दो बार तुलसी या विक्स से भाप लें","दिन में 3 बार गर्म नमक के पानी से गरारे करें","पूरे दिन गर्म पेय पिएं","अच्छी तरह आराम करें और पर्याप्त नींद लें","गले को शांत करने के लिए शहद-अदरक मिश्रण लें"],
      avoid: ["ठंडा पानी, ठंडे पेय, आइसक्रीम","धूम्रपान या धूल भरे वातावरण","सीधे AC या पंखे की हवा","खाना या नींद न छोड़ें"],
      food: ["हल्दी वाला दूध","अदरक-तुलसी की चाय","गर्म दाल का सूप, खिचड़ी","सुबह शहद-गर्म पानी (1 चम्मच)","चिकन सूप या सब्जी का शोरबा"],
      doctor: "डॉक्टर से मिलें यदि खांसी 2 सप्ताह से अधिक रहे, खांसी में खून आए, या सांस लेने में कठिनाई हो।"
    },
    mr: {
      about: "सर्दी आणि खोकला सामान्यतः वरच्या श्वसनमार्गाच्या विषाणूजन्य संसर्गामुळे होतो. हे फार सामान्य आहे आणि बहुतेक लोक 7-10 दिवसांत बरे होतात.",
      do: ["दिवसातून दोनदा तुळशी किंवा Vicks ने वाफ घ्या","दिवसातून 3 वेळा कोमट मिठाच्या पाण्याने गुळण्या करा","दिवसभर कोमट द्रव प्या","चांगली विश्रांती घ्या आणि पुरेशी झोप घ्या","मध-आल्याचे मिश्रण घशाला आराम देते"],
      avoid: ["थंड पाणी, थंड पेय, आइस्क्रीम","धूम्रपान किंवा धुळीचे वातावरण","थेट AC किंवा पंख्याची हवा","जेवण किंवा झोप टाळू नका"],
      food: ["हळदीचे दूध (हळद दूध)","आल्या-तुळशीचा चहा","गरम डाळ सूप, खिचडी","सकाळी मध-कोमट पाणी (1 चमचा)","चिकन सूप किंवा भाजीचा सूप"],
      doctor: "डॉक्टरांना भेट द्या जर खोकला 2 आठवड्यांपेक्षा जास्त राहिल्यास, खोकल्यात रक्त येत असल्यास, किंवा श्वास घेण्यास त्रास होत असल्यास."
    }
  },

  // ── HEADACHE ─────────────────────────────────────────────────────────────
  "headache": {
    danger: false,
    keywords: {
      en: ["headache","head pain","head ache","migraine","head hurts","my head"],
      hi: ["सिरदर्द","सिर में दर्द","माइग्रेन","सिर दर्द","सर दर्द"],
      mr: ["डोकेदुखी","डोके दुखत आहे","मायग्रेन","डोके दुखणे"]
    },
    en: {
      about: "Headaches are extremely common and can result from stress, dehydration, eye strain, sleep deprivation, or tension. Most headaches resolve with simple measures.",
      do: ["Rest in a quiet, dark room","Drink 2 glasses of water immediately — dehydration is a top cause","Apply a cold or warm compress on your forehead","Take paracetamol or ibuprofen as needed","Practice deep breathing or light neck stretches"],
      avoid: ["Bright screens and loud noise","Skipping meals (low blood sugar triggers headaches)","Alcohol and excessive caffeine","Stress and sleep deprivation"],
      food: ["Watermelon, cucumber (high water content)","Almonds — natural pain reliever (magnesium)","Ginger tea — anti-inflammatory","Banana — potassium replenishment","Warm milk before sleep"],
      doctor: "Seek immediate help if headache is sudden and extremely severe (thunderclap), comes with fever + stiff neck, vision changes, vomiting, or weakness on one side of the body."
    },
    hi: {
      about: "सिरदर्द बहुत आम है और तनाव, निर्जलीकरण, आंखों पर जोर, नींद की कमी, या तनाव से हो सकता है। साधारण उपायों से अधिकांश सिरदर्द ठीक हो जाते हैं।",
      do: ["शांत, अंधेरे कमरे में आराम करें","तुरंत 2 गिलास पानी पिएं — निर्जलीकरण मुख्य कारण है","माथे पर ठंडा या गर्म कपड़ा लगाएं","जरूरत पड़ने पर पैरासिटामोल या इबुप्रोफेन लें","गहरी सांस लें या हल्की गर्दन की स्ट्रेचिंग करें"],
      avoid: ["तेज स्क्रीन और शोर से बचें","खाना न छोड़ें (कम ब्लड शुगर सिरदर्द का कारण बनता है)","शराब और अधिक कैफीन से बचें","तनाव और नींद की कमी से बचें"],
      food: ["तरबूज, खीरा (उच्च जल सामग्री)","बादाम — प्राकृतिक दर्द निवारक (मैग्नीशियम)","अदरक की चाय — सूजन रोधी","केला — पोटेशियम की कमी पूरी करता है","सोने से पहले गर्म दूध"],
      doctor: "तुरंत मदद लें यदि सिरदर्द अचानक और अत्यंत तेज हो, बुखार + गर्दन में अकड़न हो, आंखों में बदलाव, उल्टी, या शरीर के एक तरफ कमजोरी हो।"
    },
    mr: {
      about: "डोकेदुखी अत्यंत सामान्य आहे आणि ताण, निर्जलीकरण, डोळ्यांवरील ताण, झोपेची कमतरता, किंवा तणावामुळे होऊ शकते. साध्या उपायांनी बहुतेक डोकेदुखी बरी होते.",
      do: ["शांत, अंधाऱ्या खोलीत विश्रांती घ्या","लगेच 2 ग्लास पाणी प्या — निर्जलीकरण हे मुख्य कारण आहे","कपाळावर थंड किंवा गरम कापड लावा","आवश्यकतेनुसार पॅरासिटामोल किंवा आयबुप्रोफेन घ्या","खोल श्वास घ्या किंवा हलकी मान स्ट्रेचिंग करा"],
      avoid: ["तेजस्वी स्क्रीन आणि आवाजापासून टाळा","जेवण सोडू नका (कमी रक्तशर्करा डोकेदुखी कारणीभूत होते)","दारू आणि जास्त कॅफिन टाळा","ताण आणि झोपेची कमतरता टाळा"],
      food: ["टरबूज, काकडी (उच्च पाण्याचे प्रमाण)","बदाम — नैसर्गिक वेदनाशामक (मॅग्नेशियम)","आल्याचा चहा — दाहविरोधी","केळी — पोटॅशियमची पूर्तता","झोपण्यापूर्वी गरम दूध"],
      doctor: "तत्काळ मदत घ्या जर डोकेदुखी अचानक आणि अत्यंत तीव्र असेल, ताप + मानेत जड वाटत असेल, दृष्टीत बदल, उलटी, किंवा शरीराच्या एका बाजूला कमजोरी असेल."
    }
  },

  // ── RUNNY NOSE ───────────────────────────────────────────────────────────
  "runny nose": {
    danger: false,
    keywords: {
      en: ["runny nose","blocked nose","stuffy nose","nose dripping","nasal congestion","sneezing"],
      hi: ["नाक बहना","नाक बंद","नाक से पानी", "छींकें","नाक जाम"],
      mr: ["नाक वाहणे","नाक बंद","नाकातून पाणी","शिंका","नाक चोंदणे"]
    },
    en: {
      about: "A runny or blocked nose is usually caused by a cold, allergies, or sinus irritation. Steam inhalation and saline rinses are highly effective home treatments.",
      do: ["Inhale steam with a towel over your head for 10 minutes twice daily","Use saline nasal drops or spray","Sleep with head elevated (extra pillow)","Drink warm fluids like herbal tea","Gently blow your nose — one nostril at a time"],
      avoid: ["Cold air, AC directly on face","Alcohol and smoking","Dairy products (can increase mucus)","Dusty and polluted environments"],
      food: ["Warm water with honey and lemon","Ginger soup or broth","Turmeric milk at night","Spicy foods can help open nasal passages naturally"],
      doctor: "See a doctor if symptoms last more than 10 days, nasal discharge is yellow/green and thick, or you have severe facial pain/pressure."
    },
    hi: {
      about: "नाक बहना या बंद नाक आमतौर पर सर्दी, एलर्जी, या साइनस की जलन के कारण होता है। भाप लेना और नमकीन पानी से कुल्ला बहुत प्रभावी घरेलू उपाय हैं।",
      do: ["दिन में दो बार तौलिए से सिर ढककर 10 मिनट भाप लें","नमकीन नाक की बूंदें या स्प्रे का उपयोग करें","सिर उठाकर सोएं (एक्स्ट्रा तकिया)","हर्बल चाय जैसे गर्म पेय पिएं","धीरे से नाक साफ करें — एक नथुने से एक बार"],
      avoid: ["ठंडी हवा, AC सीधे चेहरे पर","शराब और धूम्रपान","डेयरी उत्पाद (बलगम बढ़ सकता है)","धूल भरे और प्रदूषित वातावरण से बचें"],
      food: ["शहद और नींबू के साथ गर्म पानी","अदरक का सूप या शोरबा","रात में हल्दी वाला दूध","मसालेदार भोजन नाक के मार्ग खोलने में मदद कर सकता है"],
      doctor: "डॉक्टर से मिलें यदि लक्षण 10 दिनों से अधिक रहें, नाक से पीला/हरा और गाढ़ा स्राव आए, या चेहरे में तेज दर्द/दबाव हो।"
    },
    mr: {
      about: "नाक वाहणे किंवा बंद नाक सामान्यतः सर्दी, ऍलर्जी, किंवा सायनसच्या जळजळीमुळे होते. वाफ घेणे आणि मिठाच्या पाण्याने नाक स्वच्छ करणे हे अत्यंत प्रभावी घरगुती उपाय आहेत.",
      do: ["दिवसातून दोनदा टॉवेलने डोके झाकून 10 मिनिटे वाफ घ्या","मिठाचे नाकाचे थेंब किंवा स्प्रे वापरा","डोके उंचावून झोपा (जादा उशी)","औषधी चहासारखे कोमट द्रव प्या","हळुवारपणे नाक साफ करा — एका वेळी एक नाकपुडी"],
      avoid: ["थंड हवा, थेट AC","दारू आणि धूम्रपान","दुग्धजन्य पदार्थ (श्लेष्मा वाढू शकतो)","धुळीचे आणि प्रदूषित वातावरण"],
      food: ["मध आणि लिंबूसह कोमट पाणी","आल्याचे सूप किंवा शोरबा","रात्री हळदीचे दूध","मसालेदार अन्न नाकाचे मार्ग नैसर्गिकरित्या उघडण्यास मदत करते"],
      doctor: "डॉक्टरांना भेट द्या जर लक्षणे 10 दिवसांपेक्षा जास्त राहिल्यास, नाकातून पिवळा/हिरवा आणि घट्ट स्राव येत असल्यास, किंवा चेहऱ्यात तीव्र वेदना/दाब असल्यास."
    }
  },

  // ── WEAKNESS ─────────────────────────────────────────────────────────────
  "weakness": {
    danger: false,
    keywords: {
      en: ["weakness","weak","fatigue","tired","no energy","exhausted","lethargy","dizziness"],
      hi: ["कमजोरी","थकान","कमज़ोर","ऊर्जा नहीं","थका हुआ","चक्कर","सुस्ती"],
      mr: ["कमजोरी","थकवा","अशक्तपणा","ऊर्जा नाही","चक्कर","सुस्ती"]
    },
    en: {
      about: "General weakness or fatigue is often caused by poor sleep, low iron levels (anemia), dehydration, poor nutrition, stress, or minor illness. It is rarely a sign of something serious.",
      do: ["Get 7-9 hours of quality sleep per night","Drink 8-10 glasses of water daily","Eat iron-rich foods and take a multivitamin","Light exercise like walking 20 minutes","Manage stress through breathing or meditation"],
      avoid: ["Skipping meals or eating junk food","Excessive caffeine or energy drinks","Physical overexertion when feeling weak","Alcohol and smoking"],
      food: ["Spinach, beetroot, pomegranate (iron-rich)","Bananas, dates, dry fruits","Boiled eggs, chicken, dal for protein","Nuts: almonds, walnuts","Milk, curd, paneer"],
      doctor: "See a doctor if weakness is sudden and severe, persists for more than 2 weeks, comes with weight loss, or is accompanied by breathlessness or chest pain."
    },
    hi: {
      about: "सामान्य कमजोरी या थकान अक्सर खराब नींद, आयरन की कमी (एनीमिया), निर्जलीकरण, खराब पोषण, तनाव, या हल्की बीमारी के कारण होती है। यह शायद ही कभी किसी गंभीर बात का संकेत होती है।",
      do: ["रात में 7-9 घंटे की गुणवत्तापूर्ण नींद लें","रोज 8-10 गिलास पानी पिएं","आयरन युक्त भोजन खाएं और मल्टीविटामिन लें","20 मिनट की हल्की सैर जैसे व्यायाम करें","सांस लेने या ध्यान से तनाव कम करें"],
      avoid: ["खाना छोड़ना या जंक फूड खाना","अत्यधिक कैफीन या एनर्जी ड्रिंक","कमजोरी में अत्यधिक शारीरिक परिश्रम","शराब और धूम्रपान"],
      food: ["पालक, चुकंदर, अनार (आयरन युक्त)","केला, खजूर, सूखे मेवे","उबले अंडे, चिकन, दाल (प्रोटीन)","बादाम, अखरोट","दूध, दही, पनीर"],
      doctor: "डॉक्टर से मिलें यदि कमजोरी अचानक और गंभीर हो, 2 सप्ताह से अधिक रहे, वजन कम हो रहा हो, या सांस फूलना या सीने में दर्द हो।"
    },
    mr: {
      about: "सामान्य अशक्तपणा किंवा थकवा सहसा खराब झोप, लोहाची कमतरता (अशक्तपणा), निर्जलीकरण, खराब पोषण, ताण, किंवा किरकोळ आजारामुळे होतो.",
      do: ["रात्री 7-9 तासांची दर्जेदार झोप घ्या","रोज 8-10 ग्लास पाणी प्या","लोहयुक्त अन्न खा आणि मल्टीव्हिटामिन घ्या","20 मिनिट चालणे यासारखा हलका व्यायाम करा","श्वासोच्छवास किंवा ध्यानाने ताण कमी करा"],
      avoid: ["जेवण सोडणे किंवा जंक फूड खाणे","जास्त कॅफिन किंवा एनर्जी ड्रिंक","अशक्तपणात जास्त शारीरिक श्रम","दारू आणि धूम्रपान"],
      food: ["पालक, बीटरूट, डाळिंब (लोहयुक्त)","केळी, खजूर, सुकामेवा","उकडलेली अंडी, चिकन, डाळ (प्रथिने)","बदाम, अक्रोड","दूध, दही, पनीर"],
      doctor: "डॉक्टरांना भेट द्या जर अशक्तपणा अचानक आणि तीव्र असेल, 2 आठवड्यांपेक्षा जास्त राहिल्यास, वजन कमी होत असल्यास, किंवा श्वास लागणे किंवा छातीत दुखत असल्यास."
    }
  },

  // ── NAUSEA ───────────────────────────────────────────────────────────────
  "nausea": {
    danger: false,
    keywords: {
      en: ["nausea","nauseous","feel like vomiting","vomiting","upset stomach","queasy","throwing up"],
      hi: ["मतली","उल्टी","जी मिचलाना","उबकाई","जी घबराना","उल्टियां"],
      mr: ["मळमळ","उलटी","जी मळमळणे","उलटी होणे","पोटात मळमळ"]
    },
    en: {
      about: "Nausea is a feeling of discomfort in the stomach that may come with an urge to vomit. Common causes: food poisoning, indigestion, motion sickness, pregnancy, or viral infection.",
      do: ["Sip small amounts of plain water or ginger ale frequently","Lie down with head elevated","Try ginger tea or ginger biscuits — ginger reduces nausea","Eat small light meals: crackers, toast, banana","Breathe fresh air and avoid strong smells"],
      avoid: ["Fatty, greasy, or spicy food","Strong smells like perfume or cooking odors","Large heavy meals","Alcohol"],
      food: ["Plain crackers or dry toast","Boiled rice or khichdi","Ginger tea, saunf (fennel) water","Banana, apple, watermelon","BRAT diet: Banana, Rice, Applesauce, Toast"],
      doctor: "See a doctor if vomiting persists for more than 24 hours, there is blood in vomit, severe stomach pain is present, or you show signs of dehydration."
    },
    hi: {
      about: "मतली पेट में बेचैनी की भावना है जिसके साथ उल्टी की इच्छा हो सकती है। सामान्य कारण: फूड पॉइजनिंग, अपच, मोशन सिकनेस, गर्भावस्था, या वायरल संक्रमण।",
      do: ["बार-बार थोड़ा-थोड़ा सादा पानी या अदरक का पानी पिएं","सिर ऊंचा करके लेट जाएं","अदरक की चाय या अदरक की बिस्किट लें — अदरक मतली कम करता है","छोटे हल्के भोजन खाएं: क्रैकर, टोस्ट, केला","ताजी हवा में सांस लें और तेज गंध से बचें"],
      avoid: ["चिकनाई युक्त, तैलीय, या मसालेदार भोजन","परफ्यूम या खाना बनाने की तेज गंध","भारी भोजन","शराब"],
      food: ["सादे क्रैकर या सूखा टोस्ट","उबला हुआ चावल या खिचड़ी","अदरक की चाय, सौंफ का पानी","केला, सेब, तरबूज","BRAT आहार: केला, चावल, सेब की चटनी, टोस्ट"],
      doctor: "डॉक्टर से मिलें यदि 24 घंटे से अधिक उल्टी हो, उल्टी में खून हो, पेट में तेज दर्द हो, या निर्जलीकरण के संकेत दिखें।"
    },
    mr: {
      about: "मळमळ म्हणजे पोटात अस्वस्थपणाची भावना जी उलटी येण्याच्या इच्छेसह असू शकते. सामान्य कारणे: अन्न विषबाधा, अपचन, मोशन सिकनेस, गर्भधारणा, किंवा विषाणूजन्य संसर्ग.",
      do: ["वारंवार थोडे-थोडे साधे पाणी किंवा आल्याचे पाणी प्या","डोके उंचावून झोपा","आल्याचा चहा किंवा आल्याचे बिस्किट घ्या — आले मळमळ कमी करते","लहान हलके जेवण खा: क्रॅकर, टोस्ट, केळी","ताज्या हवेत श्वास घ्या आणि तीव्र वासांपासून टाळा"],
      avoid: ["चिकट, तेलकट किंवा मसालेदार अन्न","परफ्यूम किंवा स्वयंपाकाचा तीव्र वास","जड जेवण","दारू"],
      food: ["साधे क्रॅकर किंवा कोरडा टोस्ट","उकडलेला तांदूळ किंवा खिचडी","आल्याचा चहा, बडीशेपचे पाणी","केळी, सफरचंद, टरबूज","BRAT आहार: केळी, तांदूळ, सफरचंद मिश्रण, टोस्ट"],
      doctor: "डॉक्टरांना भेट द्या जर 24 तासांपेक्षा जास्त उलटी होत असल्यास, उलटीत रक्त असल्यास, तीव्र पोटदुखी असल्यास, किंवा निर्जलीकरणाची चिन्हे दिसल्यास."
    }
  },

  // ── DIARRHEA ─────────────────────────────────────────────────────────────
  "diarrhea": {
    danger: false,
    keywords: {
      en: ["diarrhea","loose motions","loose stool","loose stools","watery stool","frequent bathroom"],
      hi: ["दस्त","दस्त हो रहे","पेट खराब","लूज मोशन","पानी जैसा मल"],
      mr: ["जुलाब","जास्त शौचास","पातळ शौच","पोट जुलाब","लूज मोशन"]
    },
    en: {
      about: "Diarrhea — frequent loose or watery stools — is usually caused by viral or bacterial infections, food poisoning, or stress. Most cases resolve within 2–3 days with proper care.",
      do: ["Drink ORS (Oral Rehydration Solution) every hour — most important step","Sip plain water, coconut water, or rice water frequently","Eat small, bland meals frequently","Take probiotics (curd/yogurt) to restore good gut bacteria","Rest and avoid heavy activity"],
      avoid: ["Dairy products except plain curd","Oily, spicy, or fried food","Fruit juices with high sugar","Caffeine and alcohol","Raw vegetables"],
      food: ["ORS (Oral Rehydration Solution)","Plain boiled rice with salt","Curd (plain, not flavored)","Banana — helps firm up stool (pectin)","Coconut water — hydration","Boiled potatoes"],
      doctor: "Seek medical attention immediately if diarrhea contains blood, lasts more than 3 days, causes severe stomach cramps, or you show signs of dehydration (dry mouth, no urination)."
    },
    hi: {
      about: "दस्त — बार-बार ढीला या पानी जैसा मल — आमतौर पर वायरल या बैक्टीरियल संक्रमण, फूड पॉइजनिंग, या तनाव के कारण होता है। उचित देखभाल से अधिकांश मामले 2-3 दिनों में ठीक हो जाते हैं।",
      do: ["हर घंटे ORS (ओरल रिहाइड्रेशन सॉल्यूशन) पिएं — सबसे जरूरी","सादा पानी, नारियल पानी, या चावल का पानी बार-बार पिएं","बार-बार थोड़ा-थोड़ा हल्का खाना खाएं","अच्छे आंत बैक्टीरिया को बहाल करने के लिए प्रोबायोटिक्स (दही) लें","आराम करें और भारी गतिविधि से बचें"],
      avoid: ["डेयरी उत्पाद (सादी दही छोड़कर)","तैलीय, मसालेदार, या तले हुए खाने","अधिक चीनी वाले फलों के रस","कैफीन और शराब","कच्ची सब्जियां"],
      food: ["ORS (ओरल रिहाइड्रेशन सॉल्यूशन)","नमक के साथ सादा उबला हुआ चावल","सादी दही (स्वाद रहित)","केला — पेक्टिन से मल को ठोस बनाता है","नारियल पानी — हायड्रेशन","उबले हुए आलू"],
      doctor: "तुरंत चिकित्सा सहायता लें यदि दस्त में खून हो, 3 दिनों से अधिक रहे, पेट में तेज ऐंठन हो, या निर्जलीकरण के लक्षण दिखें।"
    },
    mr: {
      about: "जुलाब — वारंवार पातळ किंवा पाण्यासारखी शौच — सामान्यतः विषाणूजन्य किंवा जीवाणूजन्य संसर्ग, अन्न विषबाधा, किंवा ताणामुळे होतो. योग्य काळजीने बहुतेक प्रकरणे 2-3 दिवसांत बरी होतात.",
      do: ["दर तासाला ORS (ओरल रिहायड्रेशन सोल्यूशन) प्या — सर्वात महत्त्वाचे","साधे पाणी, नारळ पाणी किंवा तांदळाचे पाणी वारंवार प्या","वारंवार थोडे-थोडे हलके जेवण खा","चांगल्या आतड्यातील जीवाणूंसाठी प्रोबायोटिक्स (दही) घ्या","विश्रांती घ्या आणि जड काम टाळा"],
      avoid: ["दुग्धजन्य पदार्थ (साधे दही वगळता)","तेलकट, मसालेदार किंवा तळलेले अन्न","जास्त साखर असलेले फळांचे रस","कॅफिन आणि दारू","कच्च्या भाज्या"],
      food: ["ORS (ओरल रिहायड्रेशन सोल्यूशन)","मिठासह साध्या उकडलेल्या तांदळाचा भात","साधे दही (चव नसलेले)","केळी — पेक्टिनने शौच घट्ट होते","नारळ पाणी — हायड्रेशन","उकडलेले बटाटे"],
      doctor: "तत्काळ वैद्यकीय मदत घ्या जर जुलाबात रक्त असल्यास, 3 दिवसांपेक्षा जास्त राहिल्यास, तीव्र पोटदुखी असल्यास, किंवा निर्जलीकरणाची चिन्हे दिसल्यास."
    }
  },

  // ── ACIDITY ──────────────────────────────────────────────────────────────
  "acidity": {
    danger: false,
    keywords: {
      en: ["acidity","heartburn","acid reflux","gerd","burning stomach","sour belching","gas","bloating"],
      hi: ["एसिडिटी","खट्टी डकार","एसिड रिफ्लक्स","पेट में जलन","गैस","पेट फूलना","छाती में जलन"],
      mr: ["आम्लपित्त","छातीत जळजळ","ऍसिड रिफ्लक्स","पोटात जळजळ","गॅस","पोट फुगणे"]
    },
    en: {
      about: "Acidity occurs when the stomach produces too much acid, causing a burning sensation. Triggered by spicy food, stress, lying down after meals, or skipping meals.",
      do: ["Eat small frequent meals — never skip","Sleep with head elevated (6-8 inches higher)","Drink cold milk or buttermilk for instant relief","Chew fennel seeds (saunf) after meals","Walk 10-15 minutes after eating"],
      avoid: ["Lying down immediately after meals","Spicy, oily, and fried food","Tea, coffee, alcohol, carbonated drinks","Citrus fruits on empty stomach","Smoking"],
      food: ["Cold milk or buttermilk (chaas)","Banana — natural antacid","Coconut water","Boiled rice, khichdi, oatmeal","Curd (plain)","Cucumber, watermelon"],
      doctor: "See a doctor if acidity is very frequent (more than 2 times a week), you have difficulty swallowing, or experience unexplained weight loss."
    },
    hi: {
      about: "एसिडिटी तब होती है जब पेट बहुत अधिक एसिड बनाता है, जिससे जलन का अहसास होता है। मसालेदार भोजन, तनाव, खाने के बाद लेटना, या भोजन छोड़ना इसे ट्रिगर करता है।",
      do: ["छोटे-छोटे भोजन बार-बार खाएं — कभी न छोड़ें","सिर ऊंचा करके सोएं (6-8 इंच ऊंचा)","तत्काल राहत के लिए ठंडा दूध या छाछ पिएं","भोजन के बाद सौंफ चबाएं","खाने के बाद 10-15 मिनट चलें"],
      avoid: ["खाने के तुरंत बाद लेटना","मसालेदार, तैलीय, और तले हुए खाने","चाय, कॉफी, शराब, कार्बोनेटेड पेय","खाली पेट खट्टे फल","धूम्रपान"],
      food: ["ठंडा दूध या छाछ","केला — प्राकृतिक एंटासिड","नारियल पानी","उबला चावल, खिचड़ी, दलिया","दही (सादा)","खीरा, तरबूज"],
      doctor: "डॉक्टर से मिलें यदि एसिडिटी बहुत बार होती है (सप्ताह में 2 बार से अधिक), निगलने में कठिनाई हो, या अस्पष्टीकृत वजन कम हो।"
    },
    mr: {
      about: "आम्लपित्त तेव्हा होते जेव्हा पोट जास्त ऍसिड तयार करते, ज्यामुळे जळजळ होते. मसालेदार अन्न, ताण, जेवणानंतर लगेच झोपणे, किंवा जेवण सोडणे हे ट्रिगर आहेत.",
      do: ["लहान-लहान जेवण वारंवार खा — कधीही सोडू नका","डोके उंचावून झोपा (6-8 इंच उंच)","तत्काळ आरामासाठी थंड दूध किंवा ताक प्या","जेवणानंतर बडीशेप चावा","जेवणानंतर 10-15 मिनिटे चाला"],
      avoid: ["जेवणानंतर लगेच झोपणे","मसालेदार, तेलकट आणि तळलेले अन्न","चहा, कॉफी, दारू, कार्बोनेटेड पेय","रिकाम्या पोटी लिंबूवर्गीय फळे","धूम्रपान"],
      food: ["थंड दूध किंवा ताक","केळी — नैसर्गिक अँटासिड","नारळ पाणी","उकडलेला तांदूळ, खिचडी, ओटमील","दही (साधे)","काकडी, टरबूज"],
      doctor: "डॉक्टरांना भेट द्या जर आम्लपित्त खूप वारंवार होत असल्यास (आठवड्यातून 2 पेक्षा जास्त वेळा), गिळण्यात अडचण असल्यास, किंवा अस्पष्ट वजन कमी होत असल्यास."
    }
  },

  // ── CHEST PAIN ──────────────────────────────────────────────────────────
  "chest pain": {
    danger: true,
    keywords: {
      en: ["chest pain","chest tightness","chest pressure","heart attack","cardiac","chest hurts","pain in chest","crushing chest"],
      hi: ["सीने में दर्द","छाती में दर्द","सीने में जकड़न","हार्ट अटैक","दिल का दौरा","सीने में तकलीफ"],
      mr: ["छातीत दुखणे","छातीत जड","छातीत दाब","हृदयविकाराचा झटका","छातीत वेदना"]
    },
    en: {
      about: "⚠️ Chest pain is a potentially serious symptom that should not be ignored. It can range from acid reflux to heart attack. Any new, unexplained chest pain requires medical evaluation.",
      do: ["🚨 Call 108 (Emergency) immediately if pain is severe, crushing, or spreading to the arm/jaw","Sit upright or in a position that reduces pain","Loosen tight clothing","Do NOT drive yourself to the hospital","Chew an aspirin (325mg) if available and not allergic"],
      avoid: ["Exertion or physical activity","Ignoring the pain or delaying care","Smoking","Lying flat if it worsens pain"],
      food: ["Do not eat heavy food if chest pain is active","Sip water slowly if needed"],
      doctor: "🚨 EMERGENCY — Go to the hospital or call 108 immediately. Do not wait. Chest pain + sweating, jaw pain, or left arm pain = possible heart attack."
    },
    hi: {
      about: "⚠️ सीने में दर्द एक संभावित गंभीर लक्षण है जिसे नजरअंदाज नहीं किया जाना चाहिए। यह एसिड रिफ्लक्स से लेकर हार्ट अटैक तक हो सकता है। किसी भी नए, अस्पष्ट सीने के दर्द के लिए चिकित्सा मूल्यांकन जरूरी है।",
      do: ["🚨 यदि दर्द गंभीर है, या हाथ/जबड़े में फैल रहा है तो तुरंत 108 पर कॉल करें","सीधे बैठें या ऐसी स्थिति में बैठें जिससे दर्द कम हो","तंग कपड़े ढीले करें","खुद अस्पताल न जाएं","यदि उपलब्ध हो और एलर्जी न हो तो एस्पिरिन (325mg) चबाएं"],
      avoid: ["परिश्रम या शारीरिक गतिविधि","दर्द को नजरअंदाज करना या देरी करना","धूम्रपान","यदि दर्द बढ़े तो पीठ के बल न लेटें"],
      food: ["सीने का दर्द सक्रिय होने पर भारी खाना न खाएं","जरूरत पड़ने पर धीरे-धीरे पानी पिएं"],
      doctor: "🚨 आपातकाल — तुरंत अस्पताल जाएं या 108 पर कॉल करें। प्रतीक्षा न करें। सीने में दर्द + पसीना, जबड़े में दर्द, या बाएं हाथ में दर्द = संभावित हार्ट अटैक।"
    },
    mr: {
      about: "⚠️ छातीत दुखणे हे एक संभाव्य गंभीर लक्षण आहे जे दुर्लक्षित करू नये. हे ऍसिड रिफ्लक्सपासून हृदयविकाराच्या झटक्यापर्यंत असू शकते.",
      do: ["🚨 जर वेदना तीव्र असेल किंवा हात/जबड्यात पसरत असेल तर लगेच 108 वर कॉल करा","सरळ बसा किंवा अशा स्थितीत बसा ज्यामुळे वेदना कमी होईल","घट्ट कपडे सैल करा","स्वतः हॉस्पिटलला जाऊ नका","उपलब्ध असल्यास आणि ऍलर्जी नसल्यास ऍस्पिरिन (325mg) चावा"],
      avoid: ["शारीरिक श्रम किंवा हालचाल","वेदना दुर्लक्षित करणे किंवा उशीर करणे","धूम्रपान","वेदना वाढल्यास पाठीवर झोपू नका"],
      food: ["छातीत दुखणे सक्रिय असताना जड अन्न खाऊ नका","आवश्यकतेनुसार हळूहळू पाणी प्या"],
      doctor: "🚨 आणीबाणी — तत्काळ हॉस्पिटलला जा किंवा 108 वर कॉल करा. प्रतीक्षा करू नका. छातीत दुखणे + घाम, जबड्यात दुखणे किंवा डाव्या हातात दुखणे = शक्यतो हृदयविकाराचा झटका."
    }
  },

  // ── STROKE ───────────────────────────────────────────────────────────────
  "stroke": {
    danger: true,
    keywords: {
      en: ["stroke","brain stroke","face drooping","speech difficulty","arm weakness sudden","sudden weakness","paralysis","cannot speak"],
      hi: ["स्ट्रोक","ब्रेन स्ट्रोक","चेहरा टेढ़ा","बोलने में दिक्कत","अचानक कमजोरी","लकवा","अर्धांगवायू"],
      mr: ["स्ट्रोक","ब्रेन स्ट्रोक","चेहरा वाकडा","बोलण्यात अडचण","अचानक कमजोरी","अर्धांगवायू","फेफरे"]
    },
    en: {
      about: "🚨 A stroke is a medical emergency where blood supply to the brain is blocked or a blood vessel ruptures. Every minute matters — brain cells die rapidly without blood flow.",
      do: ["🚨 Call 108 IMMEDIATELY — do not delay even a minute","Remember FAST: Face drooping, Arm weakness, Speech difficulty, Time to call 108","Lay the person on their side if unconscious","Do NOT give food, water, or any medication","Note the exact time symptoms started"],
      avoid: ["Any delay in calling for help","Giving food or water to the patient","Leaving the patient alone","Do not let them sleep it off"],
      food: ["No food/water during active stroke — aspiration risk"],
      doctor: "🚨 EMERGENCY — Call 108 NOW. Stroke treatment is most effective within 4.5 hours (golden window). Every minute of delay = 2 million brain cells lost."
    },
    hi: {
      about: "🚨 स्ट्रोक एक चिकित्सा आपातस्थिति है जिसमें मस्तिष्क को रक्त की आपूर्ति बाधित होती है। हर मिनट महत्वपूर्ण है — रक्त प्रवाह के बिना मस्तिष्क कोशिकाएं तेजी से मर जाती हैं।",
      do: ["🚨 तुरंत 108 पर कॉल करें — एक मिनट भी देरी न करें","FAST याद करें: Face (चेहरा टेढ़ा), Arm (हाथ कमजोर), Speech (बोलने में दिक्कत), Time (108 पर कॉल)","यदि बेहोश हो तो व्यक्ति को करवट से लिटाएं","खाना, पानी, या कोई दवा न दें","लक्षण शुरू होने का सटीक समय नोट करें"],
      avoid: ["मदद बुलाने में कोई देरी","मरीज को खाना या पानी देना","मरीज को अकेला छोड़ना","उन्हें सोने मत दें"],
      food: ["सक्रिय स्ट्रोक के दौरान कोई खाना/पानी नहीं — श्वासावरोध का खतरा"],
      doctor: "🚨 आपातकाल — अभी 108 पर कॉल करें। स्ट्रोक उपचार 4.5 घंटों के भीतर सबसे प्रभावी है। हर मिनट की देरी = 20 लाख मस्तिष्क कोशिकाएं नष्ट।"
    },
    mr: {
      about: "🚨 स्ट्रोक ही एक वैद्यकीय आणीबाणी आहे ज्यामध्ये मेंदूला रक्तपुरवठा खंडित होतो. प्रत्येक मिनिट महत्त्वाचा आहे — रक्त प्रवाहाशिवाय मेंदूच्या पेशी वेगाने मृत होतात.",
      do: ["🚨 लगेच 108 वर कॉल करा — एक मिनिटही उशीर करू नका","FAST लक्षात ठेवा: Face (चेहरा वाकडा), Arm (हात कमजोर), Speech (बोलण्यात अडचण), Time (108 वर कॉल)","बेशुद्ध असल्यास व्यक्तीला कुशीवर झोपवा","अन्न, पाणी किंवा कोणतीही औषधे देऊ नका","लक्षणे सुरू झाल्याची अचूक वेळ नोंद करा"],
      avoid: ["मदत मागण्यास कोणताही विलंब","रुग्णाला अन्न किंवा पाणी देणे","रुग्णाला एकटे सोडणे","त्यांना झोपू देऊ नका"],
      food: ["सक्रिय स्ट्रोक दरम्यान अन्न/पाणी नाही — श्वासावरोधाचा धोका"],
      doctor: "🚨 आणीबाणी — आत्ता 108 वर कॉल करा. स्ट्रोक उपचार 4.5 तासांच्या आत सर्वात प्रभावी असतो. प्रत्येक मिनिटाचा विलंब = 20 लाख मेंदूच्या पेशी नष्ट."
    }
  },

  // ── DEPRESSION ───────────────────────────────────────────────────────────
  "depression": {
    danger: false,
    keywords: {
      en: ["depression","depressed","feeling hopeless","feel empty","lost hope","no motivation","wanting to die","suicidal","cant get out of bed"],
      hi: ["अवसाद","डिप्रेशन","निराश","उम्मीद नहीं","खाली महसूस","मरना चाहता","जीने की इच्छा नहीं"],
      mr: ["नैराश्य","डिप्रेशन","निराश","आशा नाही","रिकाम वाटणे","मरायचे आहे","जगण्याची इच्छा नाही"]
    },
    en: {
      about: "Depression is a serious mental health condition — not a weakness or a choice. It causes persistent sadness, loss of interest, energy, and hope. It is very treatable with proper support.",
      do: ["💙 You are not alone — help is available and recovery is real","Talk to someone you trust — a friend, family member, or counselor","Maintain basic routine: sleep, meals, light activity","Reach out to iCall (9152987821) or Vandrevala Foundation (1860-2662-345)","Avoid isolation — connect with supportive people"],
      avoid: ["Isolating yourself completely","Alcohol and drugs — they worsen depression","Making major life decisions when feeling very low","Ignoring persistent symptoms hoping they go away"],
      food: ["Omega-3 rich: walnuts, flaxseeds, fatty fish","Dark leafy greens: spinach, broccoli","Fruits: banana, blueberries (mood-boosting)","Complex carbs: oats, whole grains","Probiotic foods: curd, fermented foods (gut-brain connection)"],
      doctor: "Please see a psychiatrist or psychologist if sadness persists for more than 2 weeks, you lose interest in everything, have thoughts of self-harm, or cannot function daily. This is treatable."
    },
    hi: {
      about: "अवसाद एक गंभीर मानसिक स्वास्थ्य स्थिति है — कोई कमजोरी या चुनाव नहीं। यह लगातार उदासी, रुचि की हानि, ऊर्जा और आशा का कारण बनता है। उचित सहायता से यह बहुत उपचार योग्य है।",
      do: ["💙 आप अकेले नहीं हैं — मदद उपलब्ध है और ठीक होना संभव है","किसी विश्वसनीय व्यक्ति से बात करें — दोस्त, परिवार, या काउंसलर","बुनियादी दिनचर्या बनाए रखें: नींद, भोजन, हल्की गतिविधि","iCall (9152987821) या Vandrevala Foundation (1860-2662-345) से संपर्क करें","अलगाव से बचें — सहयोगी लोगों से जुड़ें"],
      avoid: ["पूरी तरह से खुद को अलग कर लेना","शराब और नशीली दवाएं — ये अवसाद को बढ़ाती हैं","बहुत नीचे महसूस करते समय बड़े फैसले लेना","लगातार लक्षणों को अनदेखा करना"],
      food: ["ओमेगा-3 युक्त: अखरोट, अलसी, फैटी फिश","गहरे हरे पत्ते: पालक, ब्रोकोली","फल: केला, ब्लूबेरी (मूड बूस्टिंग)","जटिल कार्ब्स: ओट्स, गेहूं का आटा","प्रोबायोटिक: दही, किण्वित खाने"],
      doctor: "कृपया मनोचिकित्सक या मनोवैज्ञानिक से मिलें यदि 2 सप्ताह से अधिक उदासी रहे, हर चीज में रुचि समाप्त हो, या खुद को नुकसान पहुंचाने के विचार आएं। यह उपचार योग्य है।"
    },
    mr: {
      about: "नैराश्य ही एक गंभीर मानसिक आरोग्य स्थिती आहे — कमकुवतपणा किंवा निवड नाही. यामुळे सतत दुःख, रस कमी होणे, ऊर्जा आणि आशा नाहीशी होते. योग्य मदतीने हे खूप उपचारयोग्य आहे.",
      do: ["💙 तुम्ही एकटे नाही आहात — मदत उपलब्ध आहे आणि बरे होणे शक्य आहे","एखाद्या विश्वासू व्यक्तीशी बोला — मित्र, कुटुंब किंवा समुपदेशक","मूलभूत दिनचर्या ठेवा: झोप, जेवण, हलकी हालचाल","iCall (9152987821) किंवा Vandrevala Foundation (1860-2662-345) शी संपर्क करा","एकटेपणा टाळा — आधार देणाऱ्या लोकांशी जुळा"],
      avoid: ["स्वतःला पूर्णपणे वेगळे करणे","दारू आणि अंमली पदार्थ — ते नैराश्य वाढवतात","खूप खाली वाटत असताना मोठे निर्णय घेणे","सतत लक्षणे दुर्लक्षित करणे"],
      food: ["ओमेगा-3 युक्त: अक्रोड, जवस, फॅटी फिश","गडद हिरव्या पालेभाज्या: पालक, ब्रोकोली","फळे: केळी, ब्लूबेरी (मूड बूस्टिंग)","जटिल कार्ब: ओट्स, गव्हाचे पीठ","प्रोबायोटिक: दही, आंबवलेले अन्न"],
      doctor: "कृपया मनोचिकित्सक किंवा मानसोपचारतज्ज्ञांना भेट द्या जर 2 आठवड्यांपेक्षा जास्त दुःख राहिल्यास, प्रत्येक गोष्टीत रस नाहीसा झाल्यास, किंवा स्वतःला इजा करण्याचे विचार येत असल्यास."
    }
  },

  // ── ANXIETY ──────────────────────────────────────────────────────────────
  "anxiety": {
    danger: false,
    keywords: {
      en: ["anxiety","anxious","panic attack","panic","nervous","worry","overthinking","fear","heart racing","sweating nervously"],
      hi: ["चिंता","घबराहट","पैनिक अटैक","बेचैनी","डर","अत्यधिक सोचना","दिल तेज धड़कना","घबराना"],
      mr: ["चिंता","घाबरणे","पॅनिक अटॅक","बेचैनी","भीती","जास्त विचार","हृदय जोरात धडधडणे"]
    },
    en: {
      about: "Anxiety is your body's natural stress response — but when it becomes overwhelming or frequent, it affects daily life. It is one of the most common and treatable mental health conditions.",
      do: ["💙 Practice 4-7-8 breathing: inhale 4s, hold 7s, exhale 8s","Ground yourself: name 5 things you see, 4 you hear, 3 you touch","Regular exercise (30 min daily) significantly reduces anxiety","Talk to a therapist or counselor","Reduce caffeine intake — it worsens anxiety"],
      avoid: ["Caffeine and alcohol","Avoiding feared situations (increases anxiety long-term)","Sleep deprivation","Doomscrolling and excessive news consumption"],
      food: ["Chamomile tea — natural calming effect","Dark chocolate (small pieces) — mood booster","Magnesium-rich: almonds, spinach, avocado","Complex carbs: oats, bananas — stabilize blood sugar","Avoid caffeine: switch to herbal tea"],
      doctor: "See a psychiatrist or therapist if anxiety interferes with work or relationships, comes with physical symptoms daily, or you have panic attacks frequently."
    },
    hi: {
      about: "चिंता आपके शरीर की प्राकृतिक तनाव प्रतिक्रिया है — लेकिन जब यह अत्यधिक या बार-बार हो जाती है, तो यह दैनिक जीवन को प्रभावित करती है। यह सबसे आम और उपचार योग्य मानसिक स्वास्थ्य स्थिति है।",
      do: ["💙 4-7-8 श्वास लें: 4 सेकंड सांस लें, 7 सेकंड रोकें, 8 सेकंड छोड़ें","ग्राउंडिंग: 5 चीजें जो देख रहे, 4 जो सुन रहे, 3 जो छू रहे उन्हें नाम दें","नियमित व्यायाम (रोज 30 मिनट) चिंता को काफी कम करता है","किसी थेरेपिस्ट या काउंसलर से बात करें","कैफीन का सेवन कम करें — यह चिंता बढ़ाता है"],
      avoid: ["कैफीन और शराब","भयभीत स्थितियों से बचना (दीर्घकालिक चिंता बढ़ाता है)","नींद की कमी","अत्यधिक न्यूज और सोशल मीडिया"],
      food: ["कैमोमाइल चाय — प्राकृतिक शांत प्रभाव","डार्क चॉकलेट (छोटे टुकड़े) — मूड बूस्टर","मैग्नीशियम युक्त: बादाम, पालक, एवोकाडो","जटिल कार्ब्स: ओट्स, केला — ब्लड शुगर स्थिर","कैफीन से बचें: हर्बल चाय लें"],
      doctor: "मनोचिकित्सक या थेरेपिस्ट से मिलें यदि चिंता काम या रिश्तों में बाधा बनती है, रोज शारीरिक लक्षण आते हों, या बार-बार पैनिक अटैक हों।"
    },
    mr: {
      about: "चिंता ही तुमच्या शरीराची नैसर्गिक ताण प्रतिक्रिया आहे — परंतु जेव्हा ती अत्यधिक किंवा वारंवार होते, तेव्हा ती दैनंदिन जीवनावर परिणाम करते. ही सर्वात सामान्य आणि उपचारयोग्य मानसिक आरोग्य स्थिती आहे.",
      do: ["💙 4-7-8 श्वास घ्या: 4 सेकंद श्वास घ्या, 7 सेकंद धरा, 8 सेकंद सोडा","ग्राउंडिंग: 5 गोष्टी जे दिसतात, 4 जे ऐकू येतात, 3 जे स्पर्श होतात त्यांना नाव द्या","नियमित व्यायाम (रोज 30 मिनिट) चिंता लक्षणीयरीत्या कमी करतो","थेरपिस्ट किंवा समुपदेशकाशी बोला","कॅफिनचे सेवन कमी करा — ते चिंता वाढवते"],
      avoid: ["कॅफिन आणि दारू","भयभीत परिस्थिती टाळणे (दीर्घकाळासाठी चिंता वाढवते)","झोपेची कमतरता","जास्त बातम्या आणि सोशल मीडिया"],
      food: ["कॅमोमाइल चहा — नैसर्गिक शांत प्रभाव","डार्क चॉकलेट (लहान तुकडे) — मूड बूस्टर","मॅग्नेशियमयुक्त: बदाम, पालक, एवोकाडो","जटिल कार्ब: ओट्स, केळी — रक्तशर्करा स्थिर करतात","कॅफिन टाळा: औषधी चहा घ्या"],
      doctor: "मनोचिकित्सक किंवा थेरपिस्टला भेट द्या जर चिंता काम किंवा नात्यांमध्ये अडथळा निर्माण करत असल्यास, रोज शारीरिक लक्षणे येत असल्यास, किंवा वारंवार पॅनिक अटॅक येत असल्यास."
    }
  },

  // ── PCOS ─────────────────────────────────────────────────────────────────
  "pcos": {
    danger: false,
    keywords: {
      en: ["pcos","pcod","polycystic","irregular periods","hormonal imbalance","women health","missed period","heavy period"],
      hi: ["पीसीओएस","पीसीओडी","पॉलीसिस्टिक","अनियमित माहवारी","हार्मोनल असंतुलन","माहवारी न आना","भारी माहवारी"],
      mr: ["पीसीओएस","पीसीओडी","पॉलीसिस्टिक","अनियमित मासिक","हार्मोनल असंतुलन","मासिक न येणे","जास्त रक्तस्राव"]
    },
    en: {
      about: "PCOS (Polycystic Ovary Syndrome) is a hormonal disorder common in women of reproductive age. It causes irregular periods, excess androgen, and small cysts on the ovaries. It is manageable with lifestyle changes and medical support.",
      do: ["Maintain a healthy weight — even 5-10% reduction helps significantly","Exercise regularly: yoga, walking, swimming (30 min daily)","Track your menstrual cycle using an app","Consult a gynecologist for proper diagnosis and treatment","Manage stress — cortisol disrupts hormonal balance"],
      avoid: ["Refined sugar and sugary drinks","Processed and junk food","Sedentary lifestyle","Skipping meals (causes blood sugar spikes)","Self-medicating with hormonal pills"],
      food: ["Anti-inflammatory: turmeric, ginger, cinnamon","High fiber: fruits, vegetables, whole grains","Lean protein: eggs, chicken, legumes","Omega-3: flaxseeds, walnuts, fish","Avoid: white rice, maida, sweets, dairy excess"],
      doctor: "See a gynecologist if you have irregular periods, unexplained weight gain, acne or excessive hair growth, or are having difficulty conceiving. Early treatment prevents complications."
    },
    hi: {
      about: "पीसीओएस (पॉलीसिस्टिक ओवरी सिंड्रोम) प्रजनन आयु की महिलाओं में एक सामान्य हार्मोनल विकार है। यह अनियमित माहवारी, अधिक एंड्रोजन, और अंडाशय पर छोटे सिस्ट का कारण बनता है।",
      do: ["स्वस्थ वजन बनाए रखें — 5-10% कमी भी काफी मदद करती है","नियमित व्यायाम: योग, चलना, तैराकी (रोज 30 मिनट)","ऐप से अपने मासिक धर्म चक्र को ट्रैक करें","उचित निदान और उपचार के लिए स्त्री रोग विशेषज्ञ से मिलें","तनाव प्रबंधन — कोर्टिसोल हार्मोनल संतुलन बिगाड़ता है"],
      avoid: ["परिष्कृत चीनी और मीठे पेय","प्रसंस्कृत और जंक फूड","गतिहीन जीवनशैली","भोजन छोड़ना (ब्लड शुगर स्पाइक्स का कारण)","हार्मोनल गोलियों से स्व-चिकित्सा"],
      food: ["सूजन रोधी: हल्दी, अदरक, दालचीनी","उच्च फाइबर: फल, सब्जियां, साबुत अनाज","दुबला प्रोटीन: अंडे, चिकन, दालें","ओमेगा-3: अलसी, अखरोट, मछली","बचें: सफेद चावल, मैदा, मिठाई, अत्यधिक डेयरी"],
      doctor: "स्त्री रोग विशेषज्ञ से मिलें यदि अनियमित माहवारी, अस्पष्ट वजन बढ़ना, मुंहासे या अत्यधिक बाल उगना, या गर्भधारण में कठिनाई हो। जल्दी उपचार जटिलताओं को रोकता है।"
    },
    mr: {
      about: "पीसीओएस (पॉलीसिस्टिक ओव्हरी सिंड्रोम) हा प्रजनन वयाच्या महिलांमध्ये एक सामान्य हार्मोनल विकार आहे. यामुळे अनियमित मासिक, जास्त एंड्रोजन आणि अंडाशयावर लहान गाठी होतात.",
      do: ["निरोगी वजन ठेवा — 5-10% कमी देखील लक्षणीय मदत करते","नियमित व्यायाम: योग, चालणे, पोहणे (रोज 30 मिनिट)","ऍपद्वारे तुमचे मासिक धर्म चक्र ट्रॅक करा","योग्य निदान आणि उपचारांसाठी स्त्रीरोग तज्ज्ञांना भेट द्या","ताण व्यवस्थापन — कॉर्टिसोल हार्मोनल संतुलन बिघडवते"],
      avoid: ["परिष्कृत साखर आणि गोड पेय","प्रक्रिया केलेले आणि जंक फूड","बैठ्या जीवनशैली","जेवण सोडणे (रक्तशर्करा वाढवते)","हार्मोनल गोळ्यांनी स्वत:वर उपचार करणे"],
      food: ["दाहविरोधी: हळद, आले, दालचिनी","उच्च फायबर: फळे, भाज्या, संपूर्ण धान्य","दुबळे प्रथिने: अंडी, चिकन, शेंगा","ओमेगा-3: जवस, अक्रोड, मासे","टाळा: पांढरा तांदूळ, मैदा, मिठाई, जास्त डेअरी"],
      doctor: "स्त्रीरोग तज्ज्ञांना भेट द्या जर अनियमित मासिक, अस्पष्ट वजन वाढणे, पुरळ किंवा जास्त केस येणे, किंवा गर्भधारणेत अडचण येत असल्यास."
    }
  },

  // ── NECK PAIN ────────────────────────────────────────────────────────────
  "neck pain": {
    danger: false,
    keywords: {
      en: ["neck pain","stiff neck","neck ache","sore neck","cervical","neck stiffness","back of neck"],
      hi: ["गर्दन दर्द","गर्दन में अकड़न","गर्दन अकड़","सर्वाइकल","गर्दन की दर्द"],
      mr: ["मान दुखणे","मान ताठ","मानेत कडकपणा","सर्व्हायकल","गळ्याच्या मागे दुखणे"]
    },
    en: {
      about: "Neck pain is extremely common and usually caused by poor posture, prolonged screen use, sleeping in an awkward position, or muscle tension. Most cases resolve in 3-7 days.",
      do: ["Apply warm compress or heating pad for 15-20 minutes","Gentle neck stretches: tilt head slowly side to side","Correct your screen height — monitor should be at eye level","Use a supportive pillow while sleeping","Take paracetamol or ibuprofen for pain relief"],
      avoid: ["Looking down at the phone for long periods","Sleeping on your stomach","Carrying heavy bags on one shoulder","Remaining in one position for too long without breaks"],
      food: ["Anti-inflammatory: turmeric milk, ginger tea","Calcium-rich: milk, curd, green leafy vegetables","Magnesium-rich: almonds, dark chocolate","Vitamin D: sunlight, fortified foods","Adequate water intake"],
      doctor: "See a doctor if neck pain is accompanied by fever + stiff neck (meningitis warning), radiates down the arm, causes numbness/weakness in hands, or follows an injury."
    },
    hi: {
      about: "गर्दन दर्द बहुत सामान्य है और आमतौर पर खराब मुद्रा, लंबे समय तक स्क्रीन उपयोग, असुविधाजनक स्थिति में सोना, या मांसपेशियों के तनाव से होता है। अधिकांश मामले 3-7 दिनों में ठीक हो जाते हैं।",
      do: ["15-20 मिनट गर्म सेंक या हीटिंग पैड लगाएं","हल्की गर्दन की स्ट्रेचिंग: सिर को धीरे-धीरे बाएं-दाएं झुकाएं","स्क्रीन की ऊंचाई सही करें — मॉनिटर आंखों के स्तर पर हो","सोते समय सहायक तकिया का उपयोग करें","दर्द के लिए पैरासिटामोल या इबुप्रोफेन लें"],
      avoid: ["देर तक फोन की ओर झुक कर देखना","पेट के बल सोना","एक कंधे पर भारी बैग उठाना","बिना ब्रेक के एक स्थिति में बहुत देर तक रहना"],
      food: ["सूजन रोधी: हल्दी दूध, अदरक की चाय","कैल्शियम युक्त: दूध, दही, हरी पत्तेदार सब्जियां","मैग्नीशियम युक्त: बादाम, डार्क चॉकलेट","विटामिन D: धूप, फोर्टिफाइड खाना","पर्याप्त पानी पिएं"],
      doctor: "डॉक्टर से मिलें यदि गर्दन दर्द के साथ बुखार + गर्दन में जकड़न हो, हाथ में दर्द फैले, हाथों में सुन्नपन/कमजोरी हो, या चोट के बाद हो।"
    },
    mr: {
      about: "मान दुखणे अत्यंत सामान्य आहे आणि सामान्यतः खराब मुद्रा, दीर्घकाळ स्क्रीन वापर, चुकीच्या स्थितीत झोपणे, किंवा स्नायूंच्या तणावामुळे होते. बहुतेक प्रकरणे 3-7 दिवसांत बरी होतात.",
      do: ["15-20 मिनिटे गरम शेक किंवा हीटिंग पॅड लावा","हलकी मान स्ट्रेचिंग: डोके हळूहळू बाजूला झुकवा","स्क्रीनची उंची बरोबर करा — मॉनिटर डोळ्याच्या पातळीवर असावा","झोपताना आधार देणारी उशी वापरा","वेदनेसाठी पॅरासिटामोल किंवा आयबुप्रोफेन घ्या"],
      avoid: ["दीर्घकाळ फोनकडे वाकून पाहणे","पोटावर झोपणे","एका खांद्यावर जड पिशवी घेणे","विश्रांतीशिवाय एका स्थितीत खूप वेळ राहणे"],
      food: ["दाहविरोधी: हळदीचे दूध, आल्याचा चहा","कॅल्शियमयुक्त: दूध, दही, हिरव्या पालेभाज्या","मॅग्नेशियमयुक्त: बदाम, डार्क चॉकलेट","व्हिटॅमिन D: सूर्यप्रकाश, फोर्टिफाइड अन्न","पुरेसे पाणी प्या"],
      doctor: "डॉक्टरांना भेट द्या जर मान दुखण्यासोबत ताप + मानेत कडकपणा (मेंदूज्वराचा इशारा), हातात दुखणे पसरत असल्यास, हातात सुन्नता/कमजोरी असल्यास, किंवा दुखापतीनंतर असल्यास."
    }
  },

  // ── OCD ──────────────────────────────────────────────────────────────────
  "ocd": {
    danger: false,
    keywords: {
      en: ["ocd","obsessive","compulsive","intrusive thoughts","checking compulsion","washing hands repeatedly","rituals","cannot stop thinking"],
      hi: ["ओसीडी","जुनूनी","बाध्यकारी","घुसपैठिया विचार","बार-बार हाथ धोना","अनुष्ठान","सोचना बंद नहीं"],
      mr: ["ओसीडी","वेड","सक्तीचे वागणे","घुसखोर विचार","वारंवार हात धुणे","विधी","विचार थांबत नाही"]
    },
    en: {
      about: "OCD (Obsessive-Compulsive Disorder) involves unwanted, recurring thoughts (obsessions) and repetitive behaviors (compulsions) performed to ease anxiety. It is a recognized mental health condition that responds well to therapy.",
      do: ["Seek help from a psychiatrist — OCD responds very well to CBT therapy and medication","Practice Exposure and Response Prevention (ERP) with a therapist","Mindfulness: observe thoughts without acting on them","Join a support group — knowing you're not alone helps enormously","Reduce stress and maintain regular sleep schedule"],
      avoid: ["Giving in to every compulsion (temporarily relieves but worsens OCD long-term)","Alcohol and recreational drugs","Stigma — OCD is a medical condition, not a personality flaw","Avoiding all triggers (worsens fears)"],
      food: ["Omega-3: walnuts, flaxseeds, fish (reduces anxiety)","Magnesium: almonds, spinach (relaxes nervous system)","Whole grains: stable blood sugar helps mental health","Probiotic: curd (gut-brain connection)","Avoid excess caffeine"],
      doctor: "Please see a psychiatrist if OCD thoughts interfere with daily life, take more than 1 hour daily, or cause significant distress. OCD is very treatable with proper care."
    },
    hi: {
      about: "OCD (जुनूनी-बाध्यकारी विकार) में अनचाहे, बार-बार आने वाले विचार (जुनून) और उन्हें कम करने के लिए दोहराव वाला व्यवहार (मजबूरी) शामिल हैं। यह एक मान्यता प्राप्त मानसिक स्वास्थ्य स्थिति है।",
      do: ["एक मनोचिकित्सक से मदद लें — OCD CBT थेरेपी और दवाओं से बहुत अच्छी तरह से ठीक होती है","एक थेरेपिस्ट के साथ ERP (Exposure and Response Prevention) करें","माइंडफुलनेस: विचारों पर काम किए बिना उन्हें देखें","सपोर्ट ग्रुप में शामिल हों — आप अकेले नहीं हैं","तनाव कम करें और नियमित नींद बनाए रखें"],
      avoid: ["हर बाध्यता को पूरा करना (अस्थायी राहत लेकिन दीर्घकालिक OCD खराब होती है)","शराब और नशीली दवाएं","कलंक — OCD एक चिकित्सा स्थिति है, व्यक्तित्व दोष नहीं","सभी ट्रिगर से बचना (डर बढ़ाता है)"],
      food: ["ओमेगा-3: अखरोट, अलसी, मछली (चिंता कम करता है)","मैग्नीशियम: बादाम, पालक (तंत्रिका तंत्र को आराम)","साबुत अनाज: स्थिर ब्लड शुगर मानसिक स्वास्थ्य में मदद","प्रोबायोटिक: दही (आंत-मस्तिष्क संबंध)","अत्यधिक कैफीन से बचें"],
      doctor: "कृपया मनोचिकित्सक से मिलें यदि OCD विचार दैनिक जीवन में बाधा डालते हैं, रोज 1 घंटे से अधिक समय लेते हैं, या बहुत तकलीफ देते हैं।"
    },
    mr: {
      about: "OCD (वेडाच्या-सक्तीच्या विकार) मध्ये अनावश्यक, पुनरावृत्ती होणारे विचार (वेड) आणि ते कमी करण्यासाठी पुनरावृत्ती वर्तन (सक्ती) यांचा समावेश होतो. ही एक ओळखली जाणारी मानसिक आरोग्य स्थिती आहे.",
      do: ["मनोचिकित्सकाची मदत घ्या — OCD CBT थेरपी आणि औषधांना खूप चांगला प्रतिसाद देते","थेरपिस्टसह ERP (Exposure and Response Prevention) करा","माइंडफुलनेस: विचारांवर कृती न करता त्यांचे निरीक्षण करा","सपोर्ट ग्रुपमध्ये सामील व्हा — तुम्ही एकटे नाही","ताण कमी करा आणि नियमित झोप ठेवा"],
      avoid: ["प्रत्येक सक्तीला बघणे (तात्पुरता दिलासा पण दीर्घकाळासाठी OCD खराब)","दारू आणि अंमली पदार्थ","कलंक — OCD ही वैद्यकीय स्थिती आहे, व्यक्तिमत्त्व दोष नाही","सर्व ट्रिगर टाळणे (भीती वाढवते)"],
      food: ["ओमेगा-3: अक्रोड, जवस, मासे (चिंता कमी करते)","मॅग्नेशियम: बदाम, पालक (मज्जासंस्था शिथिल करते)","संपूर्ण धान्य: स्थिर रक्तशर्करा मानसिक आरोग्यास मदत","प्रोबायोटिक: दही (आंत-मेंदू संबंध)","जास्त कॅफिन टाळा"],
      doctor: "कृपया मनोचिकित्सकांना भेट द्या जर OCD विचार दैनंदिन जीवनात अडथळा निर्माण करत असल्यास, रोज 1 तासापेक्षा जास्त वेळ घेत असल्यास, किंवा मोठा त्रास होत असल्यास."
    }
  }
};

// ══════════════════════════════════════════════════════════════════════════════
// 🌍 MULTILINGUAL STRINGS
// ══════════════════════════════════════════════════════════════════════════════
const STRINGS = {
  en: {
    greeting_morning:   "Good Morning! 🌅",
    greeting_afternoon: "Good Afternoon! ☀️",
    greeting_evening:   "Good Evening! 🌙",
    welcome:            "Hello! I'm NiroSync AI, your intelligent Medical Voice Assistant. 💙\n\nTell me your symptoms or tap a suggestion below. I'll give you structured medical guidance instantly.",
    symptom_ask:        "Please tell me your symptom. For example: fever, headache, cold, chest pain…",
    more_info:          "Here is more detail about",
    book_q:             "Would you like to book an appointment with a doctor?",
    book_confirm:       "✅ Booking your appointment now. Redirecting…",
    book_decline:       "Understood. Monitor your symptoms closely. Call 108 immediately if they worsen.",
    end_words:          ["end","stop","thank you","thanks","bye","goodbye","exit","quit","done","close"],
    goodbye:            "Thank you for using NiroSync AI. Take care and stay healthy! 💙",
    typing:             "Analysing…",
    emergency_note:     "⚠️ EMERGENCY — Call 108 immediately!",
    btn_more:           "📖 Tell me more",
    btn_food:           "🍲 What to eat",
    btn_avoid:          "❌ What to avoid",
    btn_doctor:         "👨‍⚕️ When to see doctor",
    btn_book:           "📅 Book Appointment",
    btn_new:            "🔄 New Symptom",
    cat_labels:         ["Common","Heart & Lungs","Hormonal","Digestive","Brain & Nerves","Skin & Eyes","Women's Health","Emergency"],
    emotional_responses: [
      "I'm here with you 💙\nYou don't have to face this alone. What's been on your mind?",
      "I'm listening. Take your time — there's no rush. What would you like to share?",
      "You're not alone in this. I care and I'm here. Tell me what you're going through.",
    ],
    lonely_responses: [
      "I hear you 💙 Feeling lonely is harder than people realize. Would you like to talk about it?",
      "You reached out — that takes courage. I'm here and I'm listening.",
    ]
  },
  hi: {
    greeting_morning:   "सुप्रभात! 🌅",
    greeting_afternoon: "शुभ दोपहर! ☀️",
    greeting_evening:   "शुभ संध्या! 🌙",
    welcome:            "नमस्ते! मैं NiroSync AI हूँ, आपका बुद्धिमान चिकित्सा सहायक। 💙\n\nअपने लक्षण बताएं या नीचे से चुनें। मैं आपको तुरंत संरचित चिकित्सा मार्गदर्शन दूंगा।",
    symptom_ask:        "कृपया अपना लक्षण बताएं। उदाहरण: बुखार, सिरदर्द, सर्दी, सीने में दर्द…",
    more_info:          "यहाँ और जानकारी है:",
    book_q:             "क्या आप डॉक्टर का अपॉइंटमेंट बुक करना चाहते हैं?",
    book_confirm:       "✅ आपका अपॉइंटमेंट बुक हो रहा है। रीडायरेक्ट हो रहा है…",
    book_decline:       "ठीक है। अपने लक्षणों पर ध्यान दें। यदि बिगड़ें तो 108 पर कॉल करें।",
    end_words:          ["समाप्त","रुको","धन्यवाद","बंद","अलविदा","exit","बाय","बाय-बाय"],
    goodbye:            "NiroSync AI का उपयोग करने के लिए धन्यवाद। स्वस्थ रहें! 💙",
    typing:             "विश्लेषण हो रहा है…",
    emergency_note:     "⚠️ आपातकाल — तुरंत 108 पर कॉल करें!",
    btn_more:           "📖 और जानें",
    btn_food:           "🍲 क्या खाएं",
    btn_avoid:          "❌ क्या न करें",
    btn_doctor:         "👨‍⚕️ कब डॉक्टर से मिलें",
    btn_book:           "📅 अपॉइंटमेंट बुक करें",
    btn_new:            "🔄 नया लक्षण",
    cat_labels:         ["सामान्य","हृदय व फेफड़े","हार्मोनल","पाचन","मस्तिष्क व नसें","त्वचा व आँखें","महिला स्वास्थ्य","आपातकाल"],
    emotional_responses: [
      "मैं आपके साथ हूँ 💙\nआपको अकेले इसका सामना नहीं करना है। आपके मन में क्या चल रहा है?",
      "मैं सुन रहा हूँ। आराम से बताइए — कोई जल्दी नहीं। क्या साझा करना चाहते हैं?",
      "आप इसमें अकेले नहीं हैं। मैं यहाँ हूँ। मुझे बताएं आप क्या महसूस कर रहे हैं।",
    ],
    lonely_responses: [
      "मैं सुन रहा हूँ 💙 अकेलापन जितना लोग समझते हैं उससे कहीं ज़्यादा कठिन होता है। क्या इसके बारे में बात करना चाहेंगे?",
      "आपने संपर्क किया — यह साहस का काम है। मैं यहाँ हूँ और सुन रहा हूँ।",
    ]
  },
  mr: {
    greeting_morning:   "सुप्रभात! 🌅",
    greeting_afternoon: "शुभ दुपार! ☀️",
    greeting_evening:   "शुभ संध्याकाळ! 🌙",
    welcome:            "नमस्कार! मी NiroSync AI आहे, तुमचा बुद्धिमान वैद्यकीय सहाय्यक। 💙\n\nतुमची लक्षणे सांगा किंवा खाली निवडा. मी तुम्हाला लगेच संरचित वैद्यकीय मार्गदर्शन देईन.",
    symptom_ask:        "कृपया तुमचे लक्षण सांगा. उदाहरण: ताप, डोकेदुखी, सर्दी, छातीत दुखणे…",
    more_info:          "येथे अधिक माहिती आहे:",
    book_q:             "तुम्हाला डॉक्टरांची भेट बुक करायची आहे का?",
    book_confirm:       "✅ तुमची भेट बुक होत आहे. रीडायरेक्ट होत आहे…",
    book_decline:       "समजले. लक्षणांवर लक्ष ठेवा. जर बिघडले तर 108 ला कॉल करा.",
    end_words:          ["संपव","थांब","धन्यवाद","बंद","निरोप","exit","बाय"],
    goodbye:            "NiroSync AI वापरल्याबद्दल धन्यवाद. निरोगी राहा! 💙",
    typing:             "विश्लेषण होत आहे…",
    emergency_note:     "⚠️ आणीबाणी — लगेच 108 वर कॉल करा!",
    btn_more:           "📖 अधिक जाणा",
    btn_food:           "🍲 काय खावे",
    btn_avoid:          "❌ काय टाळावे",
    btn_doctor:         "👨‍⚕️ डॉक्टरांना कधी भेट द्यावी",
    btn_book:           "📅 भेट बुक करा",
    btn_new:            "🔄 नवीन लक्षण",
    cat_labels:         ["सामान्य","हृदय व फुफ्फुस","हार्मोनल","पचन","मेंदू व नसा","त्वचा व डोळे","महिला आरोग्य","आणीबाणी"],
    emotional_responses: [
      "मी तुमच्यासोबत आहे 💙\nतुम्हाला एकट्याने हे सहन करण्याची गरज नाही. तुमच्या मनात काय आहे?",
      "मी ऐकतो. हळूहळू सांगा — घाई नाही. काय सांगायचे आहे?",
      "तुम्ही यात एकटे नाही. मी येथे आहे. मला सांगा तुम्हाला काय वाटत आहे.",
    ],
    lonely_responses: [
      "मी ऐकतो 💙 एकटेपणा लोकांना वाटतो त्यापेक्षा खूप कठीण असतो. यावर बोलायचे आहे का?",
      "तुम्ही संपर्क केलात — हे धाडसाचे काम आहे. मी येथे आहे आणि ऐकतो.",
    ]
  }
};

// ══════════════════════════════════════════════════════════════════════════════
// 🎯 SYMPTOM CHIPS (8 categories × 3 languages)
// ══════════════════════════════════════════════════════════════════════════════
const CHIP_CATEGORIES = {
  en: [
    ["Fever","Cold & Cough","Headache","Body ache","Fatigue","Runny Nose","Nausea","Diarrhea","Weakness","Acidity"],
    ["Chest pain","Shortness of breath","Palpitations","High blood pressure","Ankle swelling","Wheezing"],
    ["Thyroid problem","Diabetes symptoms","Weight gain","Excessive thirst","Frequent urination","PCOS symptoms"],
    ["Stomach pain","Bloating","Constipation","Acidity","Jaundice","Food poisoning"],
    ["Severe headache","Migraine","Dizziness","Seizure","Depression","Anxiety","OCD"],
    ["Skin rash","Itching","Eye redness","Eye discharge","Eczema","Wound not healing"],
    ["Irregular periods","Heavy bleeding","Missed period","PCOS","Pelvic pain","Breast pain"],
    ["Chest pain + sweating","Cannot breathe","Stroke symptoms","Unconscious person","Severe bleeding","High fever 104+"],
  ],
  hi: [
    ["बुखार","सर्दी और खांसी","सिरदर्द","बदन दर्द","थकान","नाक बहना","मतली","दस्त","कमजोरी","एसिडिटी"],
    ["सीने में दर्द","सांस फूलना","दिल धड़कना","उच्च रक्तचाप","पैरों में सूजन","घरघराहट"],
    ["थायरॉइड समस्या","मधुमेह के लक्षण","वजन बढ़ना","अत्यधिक प्यास","बार-बार पेशाब","PCOS लक्षण"],
    ["पेट दर्द","पेट फूलना","कब्ज","एसिडिटी","पीलिया","फूड पॉइजनिंग"],
    ["तेज सिरदर्द","माइग्रेन","चक्कर","दौरा","अवसाद","चिंता","OCD"],
    ["त्वचा पर दाने","खुजली","आंखें लाल","आँख से डिस्चार्ज","एक्जिमा","घाव न भरना"],
    ["अनियमित माहवारी","भारी रक्तस्राव","माहवारी न आना","PCOS","पेड़ू दर्द","स्तन दर्द"],
    ["सीने में दर्द + पसीना","सांस न आना","स्ट्रोक के लक्षण","बेहोश व्यक्ति","गंभीर रक्तस्राव","104+ बुखार"],
  ],
  mr: [
    ["ताप","सर्दी खोकला","डोकेदुखी","अंगदुखी","थकवा","नाक वाहणे","मळमळ","जुलाब","कमजोरी","आम्लपित्त"],
    ["छातीत दुखणे","श्वास लागणे","हृदय गती","उच्च रक्तदाब","पायांना सूज","श्वासनलिका आवाज"],
    ["थायरॉईड","मधुमेह","वजन वाढणे","खूप तहान","वारंवार लघवी","PCOS लक्षणे"],
    ["पोटदुखी","पोट फुगणे","बद्धकोष्ठता","आम्लपित्त","कावीळ","अन्न विषबाधा"],
    ["तीव्र डोकेदुखी","मायग्रेन","चक्कर","फेफरे","नैराश्य","चिंता","OCD"],
    ["त्वचेवर पुरळ","खाज","डोळे लाल","डोळ्यातून स्राव","एक्झिमा","जखम न भरणे"],
    ["अनियमित मासिक","जास्त रक्तस्राव","मासिक न येणे","PCOS","ओटीपोट दुखणे","स्तन दुखणे"],
    ["छातीत दुखणे + घाम","श्वास घेता येत नाही","स्ट्रोक लक्षणे","बेशुद्ध व्यक्ती","तीव्र रक्तस्राव","104+ ताप"],
  ]
};

// ══════════════════════════════════════════════════════════════════════════════
// 🧠 INTENT DETECTION (PRIORITY BASED)
// ══════════════════════════════════════════════════════════════════════════════
function detectIntent(text) {
  const t = text.toLowerCase();

  // BOOKING intent
  if (/appoint|book|doctor|डॉक्टर|अपॉइंटमेंट|बुक|डॉक्टरांना|भेट बुक|appointment/.test(t))
    return "booking";

  // FOLLOW-UP: More info
  if (/tell me more|more info|और बताओ|और जानें|अधिक सांगा|अधिक जाणा|more about/.test(t))
    return "more";

  // FOLLOW-UP: Food
  if (/\bfood\b|eat|diet|खाए|खाना|क्या खाए|काय खावे|what to eat|खाण्यासाठी/.test(t))
    return "food";

  // FOLLOW-UP: Avoid
  if (/avoid|avoids|न करे|टाळา|क्या न|what not|टाळणे/.test(t))
    return "avoid";

  // FOLLOW-UP: Doctor when
  if (/when.*doctor|doctor.*when|डॉक्टर.*कब|कब.*डॉक्टर|डॉक्टर.*कधी|कधी.*डॉक्टर/.test(t))
    return "doctor_when";

  // EMOTIONAL / MENTAL HEALTH support
  if (/lonely|alone|sad|depressed|hopeless|scared|suicid|help me|अकेला|उदास|निराश|एकटा|एकटेपणा|नैराश्य|भीती|मरना|मरायचे/.test(t))
    return "emotional";

  // DEFAULT: disease detection
  return "disease";
}

// ══════════════════════════════════════════════════════════════════════════════
// 🔍 DISEASE MATCHING
// ══════════════════════════════════════════════════════════════════════════════
function matchDisease(text) {
  const t = text.toLowerCase();
  for (const [key, data] of Object.entries(DISEASE_DB)) {
    const kws = data.keywords[state.lang] || data.keywords.en;
    if (kws.some(kw => t.includes(kw.toLowerCase()))) {
      return key;
    }
  }
  return null;
}

// ══════════════════════════════════════════════════════════════════════════════
// 🧾 RESPONSE BUILDERS
// ══════════════════════════════════════════════════════════════════════════════
function buildFullGuidance(diseaseKey) {
  const d = DISEASE_DB[diseaseKey];
  const lang = state.lang;
  const data = d[lang] || d.en;

  const doList  = data.do.map(i => `<li>✅ ${i}</li>`).join('');
  const avoList = data.avoid.map(i => `<li>❌ ${i}</li>`).join('');
  const foodList= data.food.map(i => `<li>🍲 ${i}</li>`).join('');

  const labels = {
    en: { about:'About', do:'What to do', avoid:'What to avoid', food:'What to eat', doctor:'When to see a doctor' },
    hi: { about:'जानकारी', do:'क्या करें', avoid:'क्या न करें', food:'क्या खाएं', doctor:'डॉक्टर कब मिलें' },
    mr: { about:'माहिती', do:'काय करावे', avoid:'काय टाळावे', food:'काय खावे', doctor:'डॉक्टरांना कधी भेट द्यावी' }
  }[lang];

  const diseaseName = diseaseKey.replace(/\b\w/g, l => l.toUpperCase());
  const emjMap = {
    "fever":"🌡️","cold & cough":"🤧","headache":"💆","runny nose":"👃","weakness":"💪",
    "nausea":"🤢","diarrhea":"🚽","acidity":"🔥","chest pain":"❤️‍🩹","stroke":"🧠",
    "depression":"💙","anxiety":"🌀","pcos":"🌸","neck pain":"🦴","ocd":"🔄"
  };
  const emj = emjMap[diseaseKey] || "🩺";

  let html = `
    <div class="guidance-card">
      <div class="guidance-title">${emj} ${diseaseName}</div>
      <div class="guidance-section"><strong>📋 ${labels.about}:</strong><br>${data.about}</div>
      <div class="guidance-section"><strong>✅ ${labels.do}:</strong><ul>${doList}</ul></div>
      <div class="guidance-section"><strong>❌ ${labels.avoid}:</strong><ul>${avoList}</ul></div>
      <div class="guidance-section"><strong>🍲 ${labels.food}:</strong><ul>${foodList}</ul></div>
      <div class="guidance-section doctor-warn"><strong>⚠️ ${labels.doctor}:</strong><br>${data.doctor}</div>
    </div>`;

  if (d.danger) {
    const emgLabel = { en: STRINGS.en.emergency_note, hi: STRINGS.hi.emergency_note, mr: STRINGS.mr.emergency_note }[lang];
    html = `<div class="emergency-banner">${emgLabel}</div>` + html;
  }

  return html;
}

function buildMoreInfo(diseaseKey) {
  const d   = DISEASE_DB[diseaseKey];
  const lang = state.lang;
  const data = d[lang] || d.en;
  return `<div class="guidance-card"><strong>${STRINGS[lang].more_info} <em>${diseaseKey}</em>:</strong><br><br>${data.about}</div>`;
}

function buildFoodInfo(diseaseKey) {
  const d   = DISEASE_DB[diseaseKey];
  const lang = state.lang;
  const data = d[lang] || d.en;
  const label = { en:'🍲 Recommended Foods', hi:'🍲 अनुशंसित खाना', mr:'🍲 शिफारस केलेले अन्न' }[lang];
  const list  = data.food.map(i => `<li>${i}</li>`).join('');
  return `<div class="guidance-card"><strong>${label}:</strong><ul>${list}</ul></div>`;
}

function buildAvoidInfo(diseaseKey) {
  const d   = DISEASE_DB[diseaseKey];
  const lang = state.lang;
  const data = d[lang] || d.en;
  const label = { en:'❌ What to Avoid', hi:'❌ क्या न करें', mr:'❌ काय टाळावे' }[lang];
  const list  = data.avoid.map(i => `<li>${i}</li>`).join('');
  return `<div class="guidance-card"><strong>${label}:</strong><ul>${list}</ul></div>`;
}

function buildDoctorInfo(diseaseKey) {
  const d   = DISEASE_DB[diseaseKey];
  const lang = state.lang;
  const data = d[lang] || d.en;
  const label = { en:'⚠️ When to See a Doctor', hi:'⚠️ डॉक्टर कब मिलें', mr:'⚠️ डॉक्टरांना कधी भेट द्यावी' }[lang];
  return `<div class="guidance-card doctor-warn"><strong>${label}:</strong><br>${data.doctor}</div>`;
}

// ══════════════════════════════════════════════════════════════════════════════
// 🔊 SPEAK (STRICT LANGUAGE ENFORCEMENT)
// ══════════════════════════════════════════════════════════════════════════════
let voicesLoaded = [];
if (window.speechSynthesis) {
  voicesLoaded = window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    voicesLoaded = window.speechSynthesis.getVoices();
  };
}

function getBestVoice(lang) {
  const prefs = { mr:['mr-IN','mr'], hi:['hi-IN','hi'], en:['en-IN','en-US','en-GB','en'] };
  const voices = window.speechSynthesis.getVoices();
  for (const pref of (prefs[lang] || prefs.en)) {
    const found = voices.find(v => v.lang.toLowerCase().startsWith(pref.toLowerCase()));
    if (found) return found;
  }
  return null;
}

function speak(text) {
  if (!state.ttsEnabled || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  state.isAISpeaking = false;

  // Strip HTML tags for speech
  const clean = text.replace(/<[^>]*>/g, ' ').replace(/[*#🌡️🤧💆👃💪🤢🚽🔥❤️🧠💙🌀🌸🦴🔄🩺✅❌🍲⚠️📋🚨💡📅🔄📖]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return;

  const utt = new SpeechSynthesisUtterance(clean);
  utt.lang  = LANG_MAP[state.lang] || 'en-US';
  utt.rate  = 0.88;
  utt.pitch = 1.0;

  const voice = getBestVoice(state.lang);
  if (voice) {
    utt.voice = voice;
    utt.lang  = voice.lang;
  } else if (state.lang === 'mr') {
    // Fallback to Hindi voice for Marathi if mr-IN not available
    const hiFallback = getBestVoice('hi');
    if (hiFallback) { utt.voice = hiFallback; utt.lang = 'hi-IN'; }
  }

  utt.onstart = () => { state.isAISpeaking = true; };
  utt.onend   = () => { state.isAISpeaking = false; };
  utt.onerror = () => { state.isAISpeaking = false; };
  window.speechSynthesis.speak(utt);
}

// ══════════════════════════════════════════════════════════════════════════════
// 💬 CONTEXT-AWARE ACTION BUTTONS
// ══════════════════════════════════════════════════════════════════════════════
function showActionButtons() {
  const existing = document.getElementById('actionButtons');
  if (existing) existing.remove();

  const s = STRINGS[state.lang];
  const d = state.currentDisease ? DISEASE_DB[state.currentDisease] : null;
  const isEmergency = d && d.danger;

  const wrap = document.createElement('div');
  wrap.id = 'actionButtons';
  wrap.className = 'action-buttons';

  const buttons = [
    { label: s.btn_more,   action: "sendAction('more')" },
    { label: s.btn_food,   action: "sendAction('food')" },
    { label: s.btn_avoid,  action: "sendAction('avoid')" },
    { label: s.btn_doctor, action: "sendAction('doctor_when')" },
    { label: s.btn_new,    action: "sendAction('new')" },
  ];

  if (isEmergency) {
    buttons.unshift({ label: s.btn_book, action: "handleBookingIntent()", cls: 'btn-emergency' });
  }

  buttons.forEach(b => {
    const btn = document.createElement('button');
    btn.className = 'action-btn' + (b.cls ? ' ' + b.cls : '');
    btn.innerHTML = b.label;
    btn.setAttribute('onclick', b.action);
    wrap.appendChild(btn);
  });

  $('chatBody').appendChild(wrap);
  $('chatBody').scrollTop = $('chatBody').scrollHeight;
}

function sendAction(actionType) {
  const s = STRINGS[state.lang];

  if (actionType === 'new') {
    state.currentDisease = null;
    state.lastAction = null;
    const old = document.getElementById('actionButtons');
    if (old) old.remove();
    appendMsg(s.symptom_ask, 'ai');
    speak(s.symptom_ask);
    return;
  }

  if (!state.currentDisease) {
    appendMsg(s.symptom_ask, 'ai');
    speak(s.symptom_ask);
    return;
  }

  state.lastAction = actionType;

  let html = '';
  let speakText = '';

  switch (actionType) {
    case 'more':
      html = buildMoreInfo(state.currentDisease);
      speakText = DISEASE_DB[state.currentDisease][state.lang]?.about || DISEASE_DB[state.currentDisease].en.about;
      break;
    case 'food':
      html = buildFoodInfo(state.currentDisease);
      speakText = (DISEASE_DB[state.currentDisease][state.lang]?.food || DISEASE_DB[state.currentDisease].en.food).join('. ');
      break;
    case 'avoid':
      html = buildAvoidInfo(state.currentDisease);
      speakText = (DISEASE_DB[state.currentDisease][state.lang]?.avoid || DISEASE_DB[state.currentDisease].en.avoid).join('. ');
      break;
    case 'doctor_when':
      html = buildDoctorInfo(state.currentDisease);
      speakText = DISEASE_DB[state.currentDisease][state.lang]?.doctor || DISEASE_DB[state.currentDisease].en.doctor;
      break;
  }

  appendMsg(html, 'ai');
  speak(speakText);
}

function handleBookingIntent() {
  document.querySelectorAll('.action-buttons').forEach(e => e.remove());
  const s = STRINGS[state.lang];
  showBookingCard();
}

// ══════════════════════════════════════════════════════════════════════════════
// 📋 BOOKING CARD
// ══════════════════════════════════════════════════════════════════════════════
function showBookingCard() {
  document.querySelectorAll('.book-card').forEach(c => c.remove());
  const s   = STRINGS[state.lang];
  const lang = state.lang;

  const card = document.createElement('div');
  card.className = 'book-card';
  card.innerHTML = `
    <div class="book-card-title">🗓️ ${s.book_q}</div>
    <div class="book-actions">
      <button class="book-btn confirm" onclick="handleBooking(true)">
        ✅ ${lang==='hi' ? 'हाँ, बुक करें' : lang==='mr' ? 'होय, बुक करा' : 'Yes, Book Now'}
      </button>
      <button class="book-btn decline" onclick="handleBooking(false)">
        ${lang==='hi' ? 'नहीं, धन्यवाद' : lang==='mr' ? 'नाही, धन्यवाद' : "No, Thanks"}
      </button>
    </div>`;
  $('chatBody').appendChild(card);
  $('chatBody').scrollTop = $('chatBody').scrollHeight;
  speak(s.book_q);
}

function handleBooking(confirm) {
  document.querySelectorAll('.book-card').forEach(c => c.remove());
  const s = STRINGS[state.lang];
  const msg = confirm ? s.book_confirm : s.book_decline;
  appendMsg(msg, 'ai');
  speak(msg);
  state.awaitingBooking = false;
  if (confirm) {
    setTimeout(() => { window.location.href = 'book-appointment.html'; }, 1500);
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// 🧠 MAIN MESSAGE HANDLER
// ══════════════════════════════════════════════════════════════════════════════
async function sendMessage() {
  const input = $('userInput');
  const text  = input.value.trim();
  if (!text) return;

  input.value = '';
  autoResize(input);

  const s = STRINGS[state.lang];

  // End phrase check
  if (s.end_words.some(w => text.toLowerCase().includes(w.toLowerCase()))) {
    appendMsg(text, 'user');
    appendMsg(s.goodbye, 'ai');
    speak(s.goodbye);
    $('sendBtn').disabled = true;
    $('micBtn').disabled  = true;
    return;
  }

  appendMsg(text, 'user');
  $('headerStatus').textContent = s.typing;
  $('sendBtn').disabled = true;

  // Remove old action buttons
  const old = document.getElementById('actionButtons');
  if (old) old.remove();

  // Show typing animation
  showTyping();
  await new Promise(r => setTimeout(r, 600));
  hideTyping();

  const intent = detectIntent(text);

  // ─────────────────────────────────────────────────────────────────────────
  // PRIORITY 1: BOOKING
  // ─────────────────────────────────────────────────────────────────────────
  if (intent === 'booking') {
    state.currentDisease = null;
    showBookingCard();
    $('headerStatus').textContent = 'Online • Ready to help';
    $('sendBtn').disabled = false;
    return;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PRIORITY 2: EMOTIONAL SUPPORT
  // ─────────────────────────────────────────────────────────────────────────
  if (intent === 'emotional') {
    const tl = text.toLowerCase();
    const resps = (tl.includes('lonely') || tl.includes('alone') || tl.includes('अकेला') || tl.includes('एकटा'))
      ? s.lonely_responses
      : s.emotional_responses;
    const resp = resps[Math.floor(Math.random() * resps.length)];
    appendMsg(resp.replace(/\n/g,'<br>'), 'ai');
    speak(resp);
    $('headerStatus').textContent = 'Online • Ready to help';
    $('sendBtn').disabled = false;
    return;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PRIORITY 3: FOLLOW-UP BUTTON INTENTS (requires currentDisease)
  // ─────────────────────────────────────────────────────────────────────────
  if (['more','food','avoid','doctor_when'].includes(intent) && state.currentDisease) {
    state.lastAction = intent;
    let html = '', speakText = '';
    const d = DISEASE_DB[state.currentDisease];
    const data = d[state.lang] || d.en;

    switch (intent) {
      case 'more':
        html = buildMoreInfo(state.currentDisease);
        speakText = data.about;
        break;
      case 'food':
        html = buildFoodInfo(state.currentDisease);
        speakText = data.food.join('. ');
        break;
      case 'avoid':
        html = buildAvoidInfo(state.currentDisease);
        speakText = data.avoid.join('. ');
        break;
      case 'doctor_when':
        html = buildDoctorInfo(state.currentDisease);
        speakText = data.doctor;
        break;
    }

    appendMsg(html, 'ai');
    speak(speakText);
    showActionButtons();
    $('headerStatus').textContent = 'Online • Ready to help';
    $('sendBtn').disabled = false;
    return;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PRIORITY 4: DISEASE DETECTION
  // ─────────────────────────────────────────────────────────────────────────
  const matched = matchDisease(text);

  if (matched) {
    state.currentDisease = matched;
    state.lastAction     = 'disease';

    const html      = buildFullGuidance(matched);
    const d         = DISEASE_DB[matched];
    const data      = d[state.lang] || d.en;
    const speakText = data.about;

    const bubble = appendMsg(html, 'ai');

    if (d.danger) {
      bubble.classList.add('danger');
      $('dangerBanner').classList.add('visible');
      setTimeout(() => $('dangerBanner').classList.remove('visible'), 10000);
      showBookingCard();
    } else {
      showActionButtons();
    }

    speak(speakText);
    $('headerStatus').textContent = 'Online • Ready to help';
    $('sendBtn').disabled = false;
    return;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // DEFAULT: If still has currentDisease context, re-show guidance
  // ─────────────────────────────────────────────────────────────────────────
  if (state.currentDisease) {
    const html      = buildFullGuidance(state.currentDisease);
    const d         = DISEASE_DB[state.currentDisease];
    const data      = d[state.lang] || d.en;
    appendMsg(html, 'ai');
    speak(data.about);
    showActionButtons();
  } else {
    appendMsg(s.symptom_ask, 'ai');
    speak(s.symptom_ask);
  }

  $('headerStatus').textContent = 'Online • Ready to help';
  $('sendBtn').disabled = false;
}

// ══════════════════════════════════════════════════════════════════════════════
// 🎙️ SPEECH RECOGNITION
// ══════════════════════════════════════════════════════════════════════════════
let recognition = null;

function setupRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;

  const r = new SR();
  r.lang = LANG_MAP[state.lang] || 'en-US';
  r.continuous = false;
  r.interimResults = true;   // Show words as you speak in real-time
  r.maxAlternatives = 1;

  let resultReceived = false; // track if we got any result

  r.onresult = e => {
    resultReceived = true;
    let interim = '';
    let final = '';

    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) {
        final += e.results[i][0].transcript;
      } else {
        interim += e.results[i][0].transcript;
      }
    }

    // Show interim in textarea as live preview
    $('userInput').value = final || interim;
    autoResize($('userInput'));
    console.log('[NiroSync Mic] interim:', interim, '| final:', final);

    // Only send when final result is ready
    if (final.trim()) {
      state.isListening = false;
      $('micBtn').classList.remove('recording');
      $('voiceIndicator').classList.remove('active');
      sendMessage();
    }
  };

  r.onerror = e => {
    console.log('[NiroSync Mic] Error:', e.error);
    stopMic();
    let msg = '';
    switch (e.error) {
      case 'not-allowed':
        msg = '🔒 Microphone blocked. Click the lock icon in Chrome address bar → Allow Microphone → Refresh.';
        break;
      case 'no-speech':
        msg = '🎙️ No speech detected. Please speak louder and closer to the mic.';
        break;
      case 'audio-capture':
        msg = '🎙️ No microphone found. Please connect a mic and try again.';
        break;
      case 'network':
        msg = '🌐 Google Speech API unreachable. Check your internet, or just TYPE your symptoms below.';
        break;
      default:
        msg = `🎙️ Mic error: ${e.error}. Try typing your symptoms instead.`;
    }
    appendMsg(msg, 'ai');
  };

  r.onend = () => {
    if (!resultReceived) {
      // Recognition ended with no result — likely a network issue
      appendMsg('🌐 Voice recognition could not connect. Your internet may be blocking Google Speech API. Please TYPE your symptoms instead.', 'ai');
    }
    stopMic();
  };

  return r;
}



async function micDiagnostic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    return '❌ Your browser does NOT support Speech Recognition. Use Google Chrome.';
  }
  if (location.protocol === 'file:') {
    return '❌ You are opening the file directly (file://). You MUST access via http://127.0.0.1:8000 through Django server.';
  }
  try {
    const perm = await navigator.permissions.query({ name: 'microphone' });
    if (perm.state === 'denied') {
      return '❌ Microphone is BLOCKED. Click the 🔒 lock icon → Allow Microphone → Refresh.';
    }
    if (perm.state === 'prompt') {
      return '⚠️ Microphone permission not granted yet. Chrome will ask when you press mic.';
    }
    return '✅ Browser OK + Mic Allowed. Recognition API is available. Trying to start...';
  } catch(e) {
    return '✅ Browser OK. Mic permission status unknown. Trying to start...';
  }
}

function toggleMic() {
  if (state.isListening) { stopMic(); return; }
  if (window.speechSynthesis) { window.speechSynthesis.cancel(); state.isAISpeaking = false; }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    appendMsg('❌ Speech recognition not supported. Please use Google Chrome or Microsoft Edge.', 'ai');
    return;
  }

  // Run diagnostic first, then try to start
  micDiagnostic().then(diagMsg => {
    appendMsg('🔍 Mic Diagnostic: ' + diagMsg, 'ai');

    if (diagMsg.startsWith('❌')) return; // Don't attempt if blocked

    // Always create a fresh recognition instance
    recognition = setupRecognition();
    state.isListening = true;
    $('micBtn').classList.add('recording');
    $('voiceIndicator').classList.add('active');

    try {
      recognition.start();
    } catch(e) {
      stopMic();
      appendMsg('🎙️ Could not start microphone: ' + e.message, 'ai');
    }
  });
}

function stopMic() {
  state.isListening = false;
  $('micBtn').classList.remove('recording');
  $('voiceIndicator').classList.remove('active');
  if (recognition) { try { recognition.stop(); } catch(e) {} recognition = null; }
}

// ══════════════════════════════════════════════════════════════════════════════
// 🌍 LANGUAGE SELECTION
// ══════════════════════════════════════════════════════════════════════════════
function selectLanguage(code, name) {
  state.lang     = code;
  state.langName = name;
  state.currentDisease = null;
  state.lastAction     = null;
  recognition = null;

  $('langBadgeDisplay').textContent = name;
  showScreen('screenChat');

  const s = STRINGS[code];
  const h = new Date().getHours();
  const greeting = h < 12 ? s.greeting_morning : h < 17 ? s.greeting_afternoon : s.greeting_evening;

  setTimeout(() => { appendMsg(greeting, 'ai'); speak(greeting); }, 400);
  setTimeout(() => { appendMsg(s.welcome.replace(/\n/g,'<br>'), 'ai'); speak(s.welcome); }, 1300);
  setTimeout(() => showChips(), 2200);
}

// ══════════════════════════════════════════════════════════════════════════════
// 🗂️ SYMPTOM CHIP PANEL
// ══════════════════════════════════════════════════════════════════════════════
function showChips() {
  const old = document.getElementById('chipPanel');
  if (old) old.remove();

  const cats   = CHIP_CATEGORIES[state.lang];
  const labels = STRINGS[state.lang].cat_labels;

  const panel = document.createElement('div');
  panel.id = 'chipPanel';
  panel.className = 'chip-panel';

  const tabBar = document.createElement('div');
  tabBar.className = 'chip-tabs';
  labels.forEach((label, i) => {
    const tab = document.createElement('button');
    tab.className = 'chip-tab' + (i === 0 ? ' active' : '');
    tab.textContent = label;
    if (i === 7) tab.classList.add('emergency-tab');
    tab.onclick = () => switchChipCategory(panel, i);
    tabBar.appendChild(tab);
  });
  panel.appendChild(tabBar);

  const chipsWrap = document.createElement('div');
  chipsWrap.className = 'chip-grid';
  chipsWrap.id = 'chipGrid';
  cats[0].forEach(chip => chipsWrap.appendChild(makeChip(chip)));
  panel.appendChild(chipsWrap);

  $('chatBody').appendChild(panel);
  $('chatBody').scrollTop = $('chatBody').scrollHeight;
}

function switchChipCategory(panel, idx) {
  panel.querySelectorAll('.chip-tab').forEach((t, i) => t.classList.toggle('active', i === idx));
  const grid = panel.querySelector('#chipGrid');
  grid.innerHTML = '';
  CHIP_CATEGORIES[state.lang][idx].forEach(chip => grid.appendChild(makeChip(chip)));
  $('chatBody').scrollTop = $('chatBody').scrollHeight;
}

function makeChip(text) {
  const btn = document.createElement('button');
  btn.className = 'chip';
  btn.textContent = text;
  btn.onclick = () => {
    $('userInput').value = text;
    autoResize($('userInput'));
    sendMessage();
  };
  return btn;
}

// ══════════════════════════════════════════════════════════════════════════════
// 📄 PDF REPORT
// ══════════════════════════════════════════════════════════════════════════════
function generatePDF() {
  if (typeof window.jspdf === 'undefined') {
    alert('PDF library loading. Please try again in a moment.');
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc  = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' });
  const W    = 210;
  const M    = 20;
  const cW   = W - M * 2;
  let y      = 20;

  function sf(style='normal', size=10, color=[0,0,0]) {
    doc.setFont('helvetica', style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
  }
  function pb(n=15) { if (y + n > 280) { doc.addPage(); y = 20; } }

  sf('bold',16,[15,23,42]);
  doc.text('AI MEDICAL SUMMARY REPORT', W/2, y, {align:'center'});
  y += 6;
  sf('normal',10,[100,116,139]);
  doc.text('Generated by NiroSync AI • Health in Sync', W/2, y, {align:'center'});
  y += 12;
  doc.setDrawColor(200,200,200);
  doc.line(M, y, W-M, y);
  y += 8;

  const now = new Date();
  const userMsgs = [];
  const aiMsgs   = [];
  document.querySelectorAll('.msg-row').forEach(row => {
    const isUser = row.classList.contains('user');
    const txt    = row.querySelector('.bubble')?.innerText?.trim() || '';
    if (txt && !txt.match(/^(Good|सुप्रभात|नमस्ते|नमस्कार|शुभ)/)) {
      (isUser ? userMsgs : aiMsgs).push(txt);
    }
  });

  const symptomList = userMsgs.join(' | ') || 'Not specified';
  const diseaseInfo = state.currentDisease ? state.currentDisease.replace(/\b\w/g,l=>l.toUpperCase()) : 'Under evaluation';
  const hasDanger   = document.querySelectorAll('.bubble.danger').length > 0;
  const severity    = hasDanger ? 'High Risk' : 'Moderate / Low Risk';

  const points = [
    {title:'1. Patient Information:', lines:[`• Session ID: ${state.sessionId}`, `• Date & Time: ${now.toLocaleString('en-IN')}`, `• Language Used: ${state.langName}`]},
    {title:'2. Reported Symptoms:', lines:[`• ${symptomList}`]},
    {title:'3. Possible Condition:', lines:[`• ${diseaseInfo}`]},
    {title:'4. Severity Level:', lines:[`• ${severity}`]},
    {title:'5. Emergency Flag:', lines:[`• ${hasDanger ? 'YES — Seek immediate medical care' : 'NO'}`]},
    {title:'6. Next Step:', lines:[hasDanger ? '• CALL 108 IMMEDIATELY' : '• Monitor symptoms. See a doctor if worsening.']},
    {title:'7. Closing Note:', lines:['• Share this report with your healthcare provider for accurate diagnosis.']},
  ];

  points.forEach(pt => {
    pb(15);
    sf('bold',11,[15,23,42]);
    doc.text(pt.title, M, y); y += 6;
    sf('normal',10,[51,65,85]);
    pt.lines.forEach(line => {
      const split = doc.splitTextToSize(line, cW - 4);
      pb(split.length * 5);
      doc.text(split, M+4, y); y += split.length * 5;
    });
    y += 2;
  });

  pb(30); y += 5;
  doc.setFillColor(241,245,249);
  doc.rect(M, y, cW, 20, 'F');
  sf('bold',9,[100,116,139]);
  doc.text('MEDICAL DISCLAIMER', M+4, y+6);
  sf('normal',8,[100,116,139]);
  doc.text('This AI Summary does NOT constitute a medical diagnosis. In case of emergency, call 108.', M+4, y+11);
  doc.text('Consult a qualified healthcare professional for accurate diagnosis and treatment.', M+4, y+16);

  const fname = `NiroSync_${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}.pdf`;
  doc.save(fname);
}

// ══════════════════════════════════════════════════════════════════════════════
// 🔧 DOM HELPERS
// ══════════════════════════════════════════════════════════════════════════════
const $ = id => document.getElementById(id);

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
}

function formatTime() {
  return new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
}

function appendMsg(text, role) {
  const body = $('chatBody');
  const row  = document.createElement('div');
  row.className = `msg-row ${role}`;

  const av = document.createElement('div');
  av.className = `msg-avatar ${role}`;
  av.textContent = role === 'ai' ? '🤖' : '🧑';

  const wrap = document.createElement('div');
  wrap.style.cssText = `display:flex;flex-direction:column;${role==='user'?'align-items:flex-end':''}`;

  const bubble = document.createElement('div');
  bubble.className = `bubble ${role}`;
  bubble.innerHTML = text;

  const t = document.createElement('div');
  t.className = 'bubble-time';
  t.textContent = formatTime();

  wrap.appendChild(bubble);
  wrap.appendChild(t);
  if (role === 'ai') { row.appendChild(av); row.appendChild(wrap); }
  else               { row.appendChild(wrap); row.appendChild(av); }
  body.appendChild(row);
  body.scrollTop = body.scrollHeight;
  return bubble;
}

function showTyping() {
  const body = $('chatBody');
  const row  = document.createElement('div');
  row.id = 'typingRow'; row.className = 'msg-row ai';
  const av = document.createElement('div');
  av.className = 'msg-avatar ai'; av.textContent = '🤖';
  const b = document.createElement('div'); b.className = 'typing-bubble';
  b.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
  row.appendChild(av); row.appendChild(b);
  body.appendChild(row); body.scrollTop = body.scrollHeight;
}
function hideTyping() { const r = $('typingRow'); if (r) r.remove(); }

function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
}
function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

function resetSession() {
  if (window.speechSynthesis) { window.speechSynthesis.cancel(); state.isAISpeaking = false; }
  stopMic();
  state.sessionId      = 'nirosync_' + Date.now();
  state.awaitingBooking= false;
  state.isListening    = false;
  state.currentDisease = null;
  state.lastAction     = null;
  $('chatBody').innerHTML = '<div class="chat-date-sep"><span>Today</span></div>';
  $('dangerBanner').classList.remove('visible');
  $('userInput').value = '';
  $('sendBtn').disabled = false;
  $('micBtn').disabled  = false;
  showScreen('screenLang');
}

// ── Init ───────────────────────────────────────────────────────────────────
showScreen('screenLang');
