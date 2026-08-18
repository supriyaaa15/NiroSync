from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser, PatientProfile, Medication, EmergencyContact

class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ("Role Info", {"fields": ("role",)}),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        ("Role Info", {"fields": ("role",)}),
    )


class MedicationInline(admin.TabularInline):
    model = Medication
    extra = 1
    fields = ['name', 'dosage', 'frequency']


class EmergencyContactInline(admin.TabularInline):
    model = EmergencyContact
    extra = 1
    fields = ['name', 'relationship', 'phone']


class PatientProfileAdmin(admin.ModelAdmin):
    list_display = ['user', 'blood_group', 'gender', 'created_at']
    search_fields = ['user__first_name', 'user__username']
    readonly_fields = ['created_at', 'updated_at']
    inlines = [MedicationInline, EmergencyContactInline]
    fieldsets = (
        ('User', {
            'fields': ('user',)
        }),
        ('Personal Information', {
            'fields': ('date_of_birth', 'gender', 'blood_group', 'height', 'weight')
        }),
        ('Contact Information', {
            'fields': ('phone', 'address')
        }),
        ('Medical Information', {
            'fields': ('medical_conditions', 'allergies')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


admin.site.register(CustomUser, CustomUserAdmin)
admin.site.register(PatientProfile, PatientProfileAdmin)
admin.site.register(Medication)
admin.site.register(EmergencyContact)
