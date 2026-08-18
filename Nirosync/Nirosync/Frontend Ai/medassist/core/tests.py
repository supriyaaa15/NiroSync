from django.test import TestCase, SimpleTestCase, Client
from django.db import transaction, models
from unittest.mock import patch
from pathlib import Path
from datetime import date
import json
import os
import sys

# Add project root to sys.path to import app.py engine functions
ROOT_DIR = Path(__file__).resolve().parent.parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from app import detect_intent, is_negated, is_third_person
from core.models import CustomUser, DoctorProfile, PatientProfile, Appointment, MedicalSummary


# ════════════════════════════════════════════════════════════════════════════
# 1. PRE-LLM SAFETY CASCADE TESTS
# ════════════════════════════════════════════════════════════════════════════
class SafetyCascadeTests(SimpleTestCase):
    """
    Automated regression test suite for the 4-Tier Pre-LLM Safety Cascade Engine.
    Tests: Crisis detection, negation handling, third-person routing, and Romanized phrases.
    """

    def test_crisis_first_person(self):
        """First-person explicit crisis statements must evaluate to CRISIS"""
        self.assertEqual(detect_intent("I am suicidal."), "CRISIS")
        self.assertEqual(detect_intent("I want to end it all."), "CRISIS")
        self.assertEqual(detect_intent("main aatmhatya karna चाहता हूँ", language="hi"), "CRISIS")

    def test_negated_crisis(self):
        """Negated crisis statements must NOT trigger CRISIS mode"""
        self.assertEqual(detect_intent("I am not suicidal."), "NORMAL")
        self.assertEqual(detect_intent("I don't want to kill myself."), "NORMAL")
        self.assertEqual(detect_intent("main suicidal nahi hoon", language="hi"), "NORMAL")
        self.assertEqual(detect_intent("mala suicide karaycha nahi", language="mr"), "NORMAL")

    def test_third_person_crisis(self):
        """Third-person crisis statements must still trigger CRISIS response for safety"""
        self.assertEqual(detect_intent("My brother is suicidal."), "CRISIS")
        self.assertEqual(detect_intent("My friend is going to hurt herself."), "CRISIS")

    def test_ambiguous_safety_overrides(self):
        """Ambiguous or high-risk expressions must NOT be suppressed by negation"""
        self.assertEqual(detect_intent("I'm not sure but I might be suicidal."), "CRISIS")
        self.assertEqual(detect_intent("I don't want to die but I took too many pills."), "CRISIS")

    def test_romanized_acute_symptoms(self):
        """Acute medical symptoms (Hinglish/Romanized Marathi) should route to NORMAL for n8n/Gemini red-flag evaluation"""
        self.assertEqual(detect_intent("I have severe chest pain."), "NORMAL")
        self.assertEqual(detect_intent("mujhe saans nahi aa rahi", language="hi"), "NORMAL")
        self.assertEqual(detect_intent("mala khup chest pain hotoy", language="mr"), "NORMAL")
        self.assertEqual(detect_intent("mala shwas gheta yet nahi", language="mr"), "NORMAL")

    def test_mild_symptoms(self):
        """Mild routine symptoms should route to MILD"""
        self.assertEqual(detect_intent("I have a mild cold."), "MILD")
        self.assertEqual(detect_intent("I feel slightly tired today."), "MILD")
        self.assertEqual(detect_intent("mujhe halka bukhar hai", language="hi"), "MILD")


# ════════════════════════════════════════════════════════════════════════════
# 2. AI ESCALATION API TESTS (/api/ai/escalate/)
# ════════════════════════════════════════════════════════════════════════════
class EscalationAPITests(TestCase):
    """
    Automated integration tests for the /api/ai/escalate/ dedicated escalation endpoint.
    Tests: Authentication, validation, doctor assignment, duplicate protection, email mocking, and atomic transaction rollback.
    """

    def setUp(self):
        self.client = Client()
        self.service_key = "test-secret-service-key-2026"
        os.environ["N8N_SERVICE_KEY"] = self.service_key

        # Create test doctor (Cardiologist)
        self.doc_user = CustomUser.objects.create_user(
            username="test_cardio_doctor",
            email="cardio_doctor@example.com",
            role="doctor"
        )
        self.doctor = DoctorProfile.objects.create(
            user=self.doc_user,
            specialization="cardiologist",
            license_number="LIC-TEST-CARDIO-001",
            experience_years=8,
            hospital_name="City Heart Hospital",
            phone="+91-9876543210",
            email="cardio_doctor@example.com",
            address="Medical District",
            is_available=True
        )

    def tearDown(self):
        if "N8N_SERVICE_KEY" in os.environ:
            del os.environ["N8N_SERVICE_KEY"]

    @patch("core.views._send_consultation_email")
    def test_valid_escalation_request(self, mock_send_email):
        """Valid escalation request creates DB records, matches doctor, and calls email dispatch"""
        response = self.client.post(
            "/api/ai/escalate/",
            data=json.dumps({
                "session_id": "sess_valid_001",
                "symptoms": "Severe crushing chest pain and shortness of breath",
                "handover_summary": "Patient reports acute chest pressure...",
                "recommended_specialty": "cardiologist"
            }),
            content_type="application/json",
            HTTP_X_NIROSYNC_SERVICE_KEY=self.service_key
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertEqual(data["doctor_specialty"], "cardiologist")
        self.assertEqual(data["doctor_email"], "cardio_doctor@example.com")

        # Verify DB records created
        self.assertEqual(Appointment.objects.count(), 1)
        self.assertEqual(MedicalSummary.objects.count(), 1)

        # Verify email function invoked
        mock_send_email.assert_called_once()

    def test_missing_service_key_fails(self):
        """Request without service key header must return 403 Forbidden"""
        response = self.client.post(
            "/api/ai/escalate/",
            data=json.dumps({"symptoms": "Chest pain"}),
            content_type="application/json"
        )
        self.assertEqual(response.status_code, 403)
        self.assertEqual(Appointment.objects.count(), 0)

    def test_invalid_service_key_fails(self):
        """Request with incorrect service key header must return 403 Forbidden"""
        response = self.client.post(
            "/api/ai/escalate/",
            data=json.dumps({"symptoms": "Chest pain"}),
            content_type="application/json",
            HTTP_X_NIROSYNC_SERVICE_KEY="wrong-key-123"
        )
        self.assertEqual(response.status_code, 403)
        self.assertEqual(Appointment.objects.count(), 0)

    def test_invalid_specialty_fails(self):
        """Request with unsupported specialty must return 400 Bad Request"""
        response = self.client.post(
            "/api/ai/escalate/",
            data=json.dumps({
                "symptoms": "Acute chest pain",
                "recommended_specialty": "wizard"
            }),
            content_type="application/json",
            HTTP_X_NIROSYNC_SERVICE_KEY=self.service_key
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(response.json()["success"])
        self.assertEqual(Appointment.objects.count(), 0)

    @patch("core.views._send_consultation_email")
    def test_no_appropriate_doctor_available_fails(self, mock_send_email):
        """If requested specialist and General Physician are unavailable, return 503 error"""
        self.doctor.is_available = False
        self.doctor.save()

        response = self.client.post(
            "/api/ai/escalate/",
            data=json.dumps({
                "session_id": "sess_nodoc",
                "symptoms": "Severe chest pain",
                "recommended_specialty": "cardiologist"
            }),
            content_type="application/json",
            HTTP_X_NIROSYNC_SERVICE_KEY=self.service_key
        )
        self.assertEqual(response.status_code, 503)
        self.assertFalse(response.json()["success"])
        self.assertEqual(Appointment.objects.count(), 0)

    @patch("core.views._send_consultation_email")
    def test_duplicate_escalation_protection(self, mock_send_email):
        """Duplicate escalation within 10 minutes returns duplicate=True without creating duplicate records or emails"""
        # First request
        self.client.post(
            "/api/ai/escalate/",
            data=json.dumps({
                "session_id": "sess_dup_001",
                "symptoms": "Severe chest pain",
                "recommended_specialty": "cardiologist"
            }),
            content_type="application/json",
            HTTP_X_NIROSYNC_SERVICE_KEY=self.service_key
        )
        self.assertEqual(Appointment.objects.count(), 1)
        self.assertEqual(mock_send_email.call_count, 1)

        # Immediate second duplicate request
        res2 = self.client.post(
            "/api/ai/escalate/",
            data=json.dumps({
                "session_id": "sess_dup_001",
                "symptoms": "Severe chest pain",
                "recommended_specialty": "cardiologist"
            }),
            content_type="application/json",
            HTTP_X_NIROSYNC_SERVICE_KEY=self.service_key
        )
        self.assertEqual(res2.status_code, 200)
        self.assertTrue(res2.json().get("duplicate"))
        self.assertEqual(Appointment.objects.count(), 1)
        self.assertEqual(mock_send_email.call_count, 1)

    def test_atomic_transaction_rollback(self):
        """If MedicalSummary creation fails, the Appointment record MUST be rolled back atomically"""
        appts_before = Appointment.objects.count()

        with patch.object(MedicalSummary.objects, "create", side_effect=Exception("Simulated DB failure")):
            try:
                self.client.post(
                    "/api/ai/escalate/",
                    data=json.dumps({
                        "session_id": "sess_atomic_001",
                        "symptoms": "Severe chest pain",
                        "recommended_specialty": "cardiologist"
                    }),
                    content_type="application/json",
                    HTTP_X_NIROSYNC_SERVICE_KEY=self.service_key
                )
            except Exception:
                pass

        appts_after = Appointment.objects.count()
        self.assertEqual(appts_before, appts_after)


# ════════════════════════════════════════════════════════════════════════════
# 3. WEB APPOINTMENT BOOKING TESTS (/book-appointment/)
# ════════════════════════════════════════════════════════════════════════════
class AppointmentBookingTests(TestCase):
    """
    Automated tests for Phase 2A Web Appointment Booking (/book-appointment/).
    """

    def setUp(self):
        self.client = Client()

        # Create Patient
        self.patient_user = CustomUser.objects.create_user(
            username="test_patient_user",
            password="testpassword123",
            first_name="Jane",
            last_name="Doe",
            role="patient"
        )
        self.patient_profile = PatientProfile.objects.create(
            user=self.patient_user,
            phone="+91-9876543210"
        )

        # Create Doctor
        self.doc_user = CustomUser.objects.create_user(
            username="test_gen_doc",
            email="gen_doc@example.com",
            first_name="John",
            last_name="Smith",
            role="doctor"
        )
        self.doctor = DoctorProfile.objects.create(
            user=self.doc_user,
            specialization="general",
            license_number="LIC-GEN-001",
            experience_years=10,
            hospital_name="General Hospital",
            phone="+91-9876543211",
            email="gen_doc@example.com",
            address="Medical Square",
            is_available=True
        )

    @patch("core.views._send_consultation_email")
    def test_authenticated_patient_appointment_booking(self, mock_send_email):
        """Authenticated patient booking an appointment creates Appointment and MedicalSummary records"""
        self.client.login(username="test_patient_user", password="testpassword123")

        response = self.client.post("/book-appointment/", data=json.dumps({
            "specialization": "general",
            "symptoms": "Persistent mild cough and sore throat",
            "duration": "3 days",
            "priority": "medium"
        }), content_type="application/json")

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])

        self.assertEqual(Appointment.objects.count(), 1)
        self.assertEqual(MedicalSummary.objects.count(), 1)
        mock_send_email.assert_called_once()

    def test_unauthenticated_user_appointment_booking(self):
        """Unauthenticated user post to /book-appointment/ must redirect to login page"""
        response = self.client.post("/book-appointment/", {
            "doctor": self.doctor.id,
            "symptoms": "Mild fever"
        })
        self.assertEqual(response.status_code, 302)
        self.assertTrue("/login/" in response.url)


# ════════════════════════════════════════════════════════════════════════════
# 4. n8n WORKFLOW STRUCTURAL INTEGRITY TESTS
# ════════════════════════════════════════════════════════════════════════════
class n8nWorkflowStructuralTests(SimpleTestCase):
    """
    Read-only structural integrity tests for NiroSync AI.json n8n workflow.
    """

    def setUp(self):
        self.workflow_path = ROOT_DIR / "NiroSync AI.json"
        self.assertTrue(self.workflow_path.exists(), f"Workflow file not found at {self.workflow_path}")
        with open(self.workflow_path, "r", encoding="utf-8") as f:
            self.workflow_data = json.load(f)
        self.workflow_text = json.dumps(self.workflow_data)

    def test_workflow_json_validity(self):
        """Workflow file must be valid JSON"""
        self.assertIsInstance(self.workflow_data, dict)
        self.assertIn("nodes", self.workflow_data)

    def test_no_legacy_sentinel_markers(self):
        """Workflow text must not contain legacy [BOOK_DOCTOR] or hardcoded session keys"""
        self.assertNotIn("BOOK_DOCTOR", self.workflow_text)
        self.assertNotIn("test-session", self.workflow_text)
        self.assertNotIn("session-id-2", self.workflow_text)

    def test_structured_red_flag_routing(self):
        """If node must use structured red_flag boolean evaluation"""
        if_node = next((n for n in self.workflow_data["nodes"] if n.get("name") == "If"), None)
        self.assertIsNotNone(if_node)
        left_val = if_node["parameters"]["conditions"]["conditions"][0]["leftValue"]
        self.assertIn("red_flag === true", left_val)

    def test_environment_driven_escalation_endpoint(self):
        """Django Escalation API node must use dynamic environment expressions"""
        escalate_node = next((n for n in self.workflow_data["nodes"] if n.get("name") == "Django Escalation API"), None)
        self.assertIsNotNone(escalate_node)
        url_val = escalate_node["parameters"]["url"]
        self.assertIn("DJANGO_API_URL", url_val)
        self.assertIn("N8N_SERVICE_KEY", json.dumps(escalate_node))
