from django import forms
from django.contrib.auth import get_user_model
from .models import PatientProfile, Medication, EmergencyContact, DoctorProfile, Appointment, MedicalSummary

User = get_user_model()


class PatientProfileForm(forms.ModelForm):
    class Meta:
        model = PatientProfile
        fields = ['date_of_birth', 'gender', 'blood_group', 'height', 'weight', 'phone', 'address', 'medical_conditions', 'allergies']
        widgets = {
            'date_of_birth': forms.DateInput(attrs={'type': 'date', 'class': 'form-control'}),
            'gender': forms.Select(attrs={'class': 'form-control'}),
            'blood_group': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'O+'}),
            'height': forms.NumberInput(attrs={'class': 'form-control', 'placeholder': '160'}),
            'weight': forms.NumberInput(attrs={'class': 'form-control', 'placeholder': '55'}),
            'phone': forms.TextInput(attrs={'class': 'form-control', 'placeholder': '+91 98765 43210'}),
            'address': forms.Textarea(attrs={'class': 'form-control', 'rows': 3, 'placeholder': '42, MG Road, Koramangala, Bangalore'}),
            'medical_conditions': forms.Textarea(attrs={'class': 'form-control', 'rows': 2, 'placeholder': 'Asthma, diabetes'}),
            'allergies': forms.Textarea(attrs={'class': 'form-control', 'rows': 2, 'placeholder': 'Penicillin, peanuts'}),
        }


class MedicationForm(forms.ModelForm):
    class Meta:
        model = Medication
        fields = ['name', 'dosage', 'frequency']
        widgets = {
            'name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Medicine name'}),
            'dosage': forms.TextInput(attrs={'class': 'form-control', 'placeholder': '100mcg'}),
            'frequency': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'As needed'}),
        }


class EmergencyContactForm(forms.ModelForm):
    class Meta:
        model = EmergencyContact
        fields = ['name', 'relationship', 'phone']
        widgets = {
            'name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Name'}),
            'relationship': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Father'}),
            'phone': forms.TextInput(attrs={'class': 'form-control', 'placeholder': '+91 98765 12345'}),
        }


class DoctorProfileForm(forms.ModelForm):
    class Meta:
        model = DoctorProfile
        fields = ['specialization', 'license_number', 'experience_years', 'hospital_name', 'phone', 'email', 'address', 'consultation_fee', 'available_days', 'available_hours']
        widgets = {
            'specialization': forms.Select(attrs={'class': 'form-control'}),
            'license_number': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'MCI123456'}),
            'experience_years': forms.NumberInput(attrs={'class': 'form-control', 'placeholder': '5'}),
            'hospital_name': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'City Hospital'}),
            'phone': forms.TextInput(attrs={'class': 'form-control', 'placeholder': '+91 98765 43210'}),
            'email': forms.EmailInput(attrs={'class': 'form-control', 'placeholder': 'doctor@example.com'}),
            'address': forms.Textarea(attrs={'class': 'form-control', 'rows': 3, 'placeholder': 'Hospital address'}),
            'consultation_fee': forms.NumberInput(attrs={'class': 'form-control', 'step': '0.01', 'placeholder': '500.00'}),
            'available_days': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Mon,Tue,Wed,Thu,Fri'}),
            'available_hours': forms.TextInput(attrs={'class': 'form-control', 'placeholder': '9:00 AM - 5:00 PM'}),
        }


class AppointmentForm(forms.ModelForm):
    class Meta:
        model = Appointment
        fields = ['doctor', 'appointment_date', 'appointment_time', 'symptoms', 'duration', 'priority']
        widgets = {
            'doctor': forms.Select(attrs={'class': 'form-control'}),
            'appointment_date': forms.DateInput(attrs={'type': 'date', 'class': 'form-control'}),
            'appointment_time': forms.TimeInput(attrs={'type': 'time', 'class': 'form-control'}),
            'symptoms': forms.Textarea(attrs={'class': 'form-control', 'rows': 4, 'placeholder': 'Describe your symptoms'}),
            'duration': forms.TextInput(attrs={'class': 'form-control', 'placeholder': '2 days, 1 week, etc.'}),
            'priority': forms.Select(attrs={'class': 'form-control'}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['doctor'].queryset = DoctorProfile.objects.filter(is_available=True)


class MedicalSummaryForm(forms.ModelForm):
    class Meta:
        model = MedicalSummary
        fields = ['patient_name', 'symptoms', 'duration', 'ai_observations', 'suggested_doctor', 'priority_level', 'sentiment_detected']
        widgets = {
            'patient_name': forms.TextInput(attrs={'class': 'form-control', 'readonly': 'readonly'}),
            'symptoms': forms.Textarea(attrs={'class': 'form-control', 'rows': 3, 'readonly': 'readonly'}),
            'duration': forms.TextInput(attrs={'class': 'form-control', 'readonly': 'readonly'}),
            'ai_observations': forms.Textarea(attrs={'class': 'form-control', 'rows': 4, 'readonly': 'readonly'}),
            'suggested_doctor': forms.TextInput(attrs={'class': 'form-control', 'readonly': 'readonly'}),
            'priority_level': forms.TextInput(attrs={'class': 'form-control', 'readonly': 'readonly'}),
            'sentiment_detected': forms.TextInput(attrs={'class': 'form-control', 'readonly': 'readonly'}),
        }
