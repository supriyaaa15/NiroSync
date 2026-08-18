from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='home'),
    path('login/', views.login_view, name='login'),
    path('patient-register/', views.patient_register, name='patient_register'),
    path('patient-dashboard/', views.patient_dashboard, name='patient_dashboard'),
    path('profile/', views.profile_view, name='profile_view'),
    path('profile/edit/', views.edit_profile, name='edit_profile'),
    path('api/profile/update/', views.update_profile_api, name='update_profile_api'),
    path('api/profile/skip/', views.skip_profile_modal_api, name='skip_profile_modal_api'),
    path('doctor-dashboard/', views.doctor_dashboard_view, name='doctor_dashboard'),
    path('doctor/appointments/', views.doctor_appointments, name='doctor_appointments'),
    path('doctor/patients/', views.doctor_patients, name='doctor_patients'),
    path('doctor/reports/', views.doctor_reports, name='doctor_reports'),
    path('doctor/summary/<int:summary_id>/', views.doctor_summary_detail, name='doctor_summary_detail'),
    path('doctor/profile/', views.doctor_profile_page, name='doctor_profile_page'),
    path('voice-assistant/', views.voice_assistant_view, name='voice_assistant'),
    path('book-appointment/', views.book_appointment_view, name='book_appointment'),
    path('medical-records/', views.medical_records, name='medical_records'),
    path('prescriptions/', views.prescriptions_view, name='prescriptions'),
    path('medical-history/', views.medical_history_view, name='medical_history'),
    path('appointments/', views.all_appointments_view, name='all_appointments'),
    path('logout/', views.logout_view, name='logout'),
    path('calm-zone/', views.calm_zone_view, name='calm_zone'),

    # API endpoints
    path('api/chat/', views.chat_api, name='chat_api'),
    path('api/ai/escalate/', views.ai_escalate_api, name='ai_escalate_api'),
    path('api/appointment/<int:appointment_id>/status/', views.update_appointment_status, name='update_appointment_status'),
    path('api/medical-summary/<int:summary_id>/send/', views.send_medical_summary, name='send_medical_summary'),
]