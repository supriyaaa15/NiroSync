# Generated migration for Disease model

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
                ('name', models.CharField(db_index=True, help_text="Disease name in lowercase (e.g., 'diabetes')", max_length=100, unique=True)),
                ('name_en', models.CharField(help_text='Disease name in English', max_length=150)),
                ('symptoms_en', models.TextField(help_text='Symptoms description in English')),
                ('causes_en', models.TextField(help_text='Causes description in English')),
                ('treatment_en', models.TextField(help_text='Treatment guidance in English')),
                ('prevention_en', models.TextField(help_text='Prevention tips in English')),
                ('name_hi', models.CharField(blank=True, help_text='Disease name in Hindi', max_length=150)),
                ('symptoms_hi', models.TextField(blank=True, help_text='Symptoms description in Hindi')),
                ('causes_hi', models.TextField(blank=True, help_text='Causes description in Hindi')),
                ('treatment_hi', models.TextField(blank=True, help_text='Treatment guidance in Hindi')),
                ('prevention_hi', models.TextField(blank=True, help_text='Prevention tips in Hindi')),
                ('name_mr', models.CharField(blank=True, help_text='Disease name in Marathi', max_length=150)),
                ('symptoms_mr', models.TextField(blank=True, help_text='Symptoms description in Marathi')),
                ('causes_mr', models.TextField(blank=True, help_text='Causes description in Marathi')),
                ('treatment_mr', models.TextField(blank=True, help_text='Treatment guidance in Marathi')),
                ('prevention_mr', models.TextField(blank=True, help_text='Prevention tips in Marathi')),
                ('severity', models.CharField(choices=[('low', 'Low'), ('medium', 'Medium'), ('high', 'High'), ('emergency', 'Emergency')], default='medium', help_text='Severity level of the disease', max_length=20)),
                ('recommended_specialist', models.CharField(blank=True, help_text="Recommended specialist (e.g., 'Cardiologist')", max_length=100)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name': 'Disease',
                'verbose_name_plural': 'Diseases',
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
