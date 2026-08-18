from django.db import models
from django.contrib.auth.models import AbstractUser
from django.db import models

class CustomUser(AbstractUser):
    ROLE_CHOICES = (
        ('patient', 'Patient'),
        ('doctor', 'Doctor'),
    )
    
    role = models.CharField(max_length=10, choices=ROLE_CHOICES)

    def __str__(self):
        return self.username


class PatientProfile(models.Model):
    GENDER_CHOICES = (
        ('M', 'Male'),
        ('F', 'Female'),
        ('NB', 'Non-binary'),
        ('PNS', 'Prefer not to say'),
    )
    
    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='patient_profile')
    date_of_birth = models.DateField(null=True, blank=True)
    age = models.PositiveIntegerField(null=True, blank=True, help_text="Age in years")
    gender = models.CharField(max_length=3, choices=GENDER_CHOICES, null=True, blank=True)
    blood_group = models.CharField(max_length=5, null=True, blank=True)
    height = models.IntegerField(null=True, blank=True, help_text="Height in cm")
    weight = models.IntegerField(null=True, blank=True, help_text="Weight in kg")
    phone = models.CharField(max_length=15, null=True, blank=True, help_text="Contact phone number")
    address = models.TextField(null=True, blank=True)
    medical_conditions = models.TextField(null=True, blank=True, help_text="Comma-separated conditions")
    allergies = models.TextField(null=True, blank=True, help_text="Comma-separated allergies")
    bmi = models.FloatField(null=True, blank=True, help_text="Body Mass Index")
    profile_completed = models.BooleanField(default=False, help_text="True if user has completed the profile modal")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.first_name} - Patient Profile"

    class Meta:
        verbose_name = "Patient Profile"
        verbose_name_plural = "Patient Profiles"


class Medication(models.Model):
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE, related_name='medications')
    name = models.CharField(max_length=255)
    dosage = models.CharField(max_length=100, help_text="e.g., 100mcg")
    frequency = models.CharField(max_length=100, help_text="e.g., As needed, Once daily")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.dosage}"

    class Meta:
        verbose_name = "Medication"
        verbose_name_plural = "Medications"


class EmergencyContact(models.Model):
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE, related_name='emergency_contacts')
    name = models.CharField(max_length=255)
    relationship = models.CharField(max_length=100, help_text="e.g., Father, Mother, Sibling")
    phone = models.CharField(max_length=15)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.relationship})"

    class Meta:
        verbose_name = "Emergency Contact"
        verbose_name_plural = "Emergency Contacts"


class DoctorProfile(models.Model):
    SPECIALIZATION_CHOICES = (
        ('general', 'General Physician'),
        ('cardiologist', 'Cardiologist'),
        ('dermatologist', 'Dermatologist'),
        ('gynecologist', 'Gynecologist'),
        ('neurologist', 'Neurologist'),
        ('psychiatrist', 'Psychiatrist'),
        ('orthopedic', 'Orthopedic Surgeon'),
        ('pediatrician', 'Pediatrician'),
        ('endocrinologist', 'Endocrinologist'),
        ('gastroenterologist', 'Gastroenterologist'),
    )

    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='doctor_profile')
    specialization = models.CharField(max_length=20, choices=SPECIALIZATION_CHOICES)
    license_number = models.CharField(max_length=50, unique=True)
    experience_years = models.PositiveIntegerField()
    hospital_name = models.CharField(max_length=255)
    phone = models.CharField(max_length=15)
    email = models.EmailField()
    address = models.TextField()
    consultation_fee = models.DecimalField(max_digits=8, decimal_places=2, default=500.00)
    available_days = models.CharField(max_length=100, help_text="Comma-separated days: Mon,Tue,Wed,Thu,Fri,Sat,Sun")
    available_hours = models.CharField(max_length=50, help_text="e.g., 9:00 AM - 5:00 PM")
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Dr. {self.user.first_name} {self.user.last_name} - {self.get_specialization_display()}"

    class Meta:
        verbose_name = "Doctor Profile"
        verbose_name_plural = "Doctor Profiles"


class Appointment(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('no_show', 'No Show'),
    )

    PRIORITY_CHOICES = (
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    )

    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE, related_name='appointments')
    doctor = models.ForeignKey(DoctorProfile, on_delete=models.CASCADE, related_name='appointments')
    appointment_date = models.DateField()
    appointment_time = models.TimeField()
    symptoms = models.TextField(help_text="Symptoms described by patient")
    duration = models.CharField(max_length=50, help_text="How long symptoms have been present")
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='medium')
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    notes = models.TextField(blank=True, null=True, help_text="Additional notes from doctor")
    ai_recommendation = models.TextField(blank=True, null=True, help_text="AI's medical assessment")
    sentiment_analysis = models.CharField(max_length=20, blank=True, null=True, help_text="Patient's emotional state")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.patient.user.first_name} - {self.doctor.user.first_name} ({self.appointment_date})"

    class Meta:
        verbose_name = "Appointment"
        verbose_name_plural = "Appointments"
        ordering = ['-appointment_date', '-appointment_time']


class MedicalSummary(models.Model):
    appointment = models.OneToOneField(Appointment, on_delete=models.CASCADE, related_name='medical_summary')
    patient_name = models.CharField(max_length=255)
    symptoms = models.TextField()
    duration = models.CharField(max_length=100)
    ai_observations = models.TextField()
    suggested_doctor = models.CharField(max_length=100)
    priority_level = models.CharField(max_length=20)
    sentiment_detected = models.CharField(max_length=50, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    email_sent = models.BooleanField(default=False)
    email_sent_at = models.DateTimeField(blank=True, null=True)

    def __str__(self):
        return f"Summary for {self.patient_name} - {self.created_at.date()}"

    class Meta:
        verbose_name = "Medical Summary"
        verbose_name_plural = "Medical Summaries"


class ChatSession(models.Model):
    session_id = models.CharField(max_length=100, unique=True)
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE, related_name='chat_sessions')
    language = models.CharField(max_length=10, default='en')
    started_at = models.DateTimeField(auto_now_add=True)
    last_activity = models.DateTimeField(auto_now=True)
    total_messages = models.PositiveIntegerField(default=0)
    sentiment_overall = models.CharField(max_length=20, blank=True, null=True)

    def __str__(self):
        return f"Chat {self.session_id} - {self.patient.user.username}"

    class Meta:
        verbose_name = "Chat Session"
        verbose_name_plural = "Chat Sessions"


class ChatMessage(models.Model):
    SENDER_CHOICES = (
        ('user', 'User'),
        ('ai', 'AI Assistant'),
    )

    session = models.ForeignKey(ChatSession, on_delete=models.CASCADE, related_name='messages')
    sender = models.CharField(max_length=10, choices=SENDER_CHOICES)
    message = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)
    sentiment = models.CharField(max_length=20, blank=True, null=True)
    is_voice = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.sender}: {self.message[:50]}..."

    class Meta:
        verbose_name = "Chat Message"
        verbose_name_plural = "Chat Messages"
        ordering = ['timestamp']


class Disease(models.Model):
    """
    Multilingual disease database for NiroSync AI Medical Assistant.
    Supports English, Hindi, and Marathi languages.
    """
    # Unique identifier
    name = models.CharField(max_length=100, unique=True, db_index=True, help_text="Disease name in lowercase (e.g., 'diabetes')")
    
    # English content
    name_en = models.CharField(max_length=150, help_text="Disease name in English")
    symptoms_en = models.TextField(help_text="Symptoms description in English")
    causes_en = models.TextField(help_text="Causes description in English")
    treatment_en = models.TextField(help_text="Treatment guidance in English")
    prevention_en = models.TextField(help_text="Prevention tips in English")
    
    # Hindi content
    name_hi = models.CharField(max_length=150, blank=True, help_text="Disease name in Hindi")
    symptoms_hi = models.TextField(blank=True, help_text="Symptoms description in Hindi")
    causes_hi = models.TextField(blank=True, help_text="Causes description in Hindi")
    treatment_hi = models.TextField(blank=True, help_text="Treatment guidance in Hindi")
    prevention_hi = models.TextField(blank=True, help_text="Prevention tips in Hindi")
    
    # Marathi content
    name_mr = models.CharField(max_length=150, blank=True, help_text="Disease name in Marathi")
    symptoms_mr = models.TextField(blank=True, help_text="Symptoms description in Marathi")
    causes_mr = models.TextField(blank=True, help_text="Causes description in Marathi")
    treatment_mr = models.TextField(blank=True, help_text="Treatment guidance in Marathi")
    prevention_mr = models.TextField(blank=True, help_text="Prevention tips in Marathi")
    
    # Metadata
    severity = models.CharField(
        max_length=20,
        choices=[('low', 'Low'), ('medium', 'Medium'), ('high', 'High'), ('emergency', 'Emergency')],
        default='medium',
        help_text="Severity level of the disease"
    )
    recommended_specialist = models.CharField(max_length=100, blank=True, help_text="Recommended specialist (e.g., 'Cardiologist')")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.name} ({self.name_en})"
    
    def get_content(self, language_code='en'):
        """Get disease content in specified language (en, hi, mr)"""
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
                'name': self.name_en,
                'symptoms': self.symptoms_en,
                'causes': self.causes_en,
                'treatment': self.treatment_en,
                'prevention': self.prevention_en,
                'language': 'en'
            }
    
    class Meta:
        verbose_name = "Disease"
        verbose_name_plural = "Diseases"
        ordering = ['name']
        indexes = [models.Index(fields=['name']), models.Index(fields=['severity'])]
