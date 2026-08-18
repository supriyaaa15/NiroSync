$file = Join-Path $PSScriptRoot "Nirosync\Nirosync\Frontend Ai\medassist\core\templates\voice_assistant.html"
$lines = [System.IO.File]::ReadAllLines($file, [System.Text.Encoding]::UTF8)
$newLines = [System.Collections.Generic.List[string]]::new()

for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($i -eq 562) {
        # Line 563 (0-indexed 562) = "    </div>"  -> keep as is but add closing structure after
        $newLines.Add("    </div>")
        $newLines.Add("</div>")
        $newLines.Add("")
        $newLines.Add("<script>")
        $newLines.Add("document.addEventListener('DOMContentLoaded', () => {")
        $newLines.Add("")
        $newLines.Add("    // SYMPTOM CATEGORY PICKER DATA")
        $newLines.Add("    const SX_CATEGORIES = {")
        $newLines.Add("        common:    ['Fever', 'Cold and Cough', 'Headache', 'Body ache', 'Fatigue', 'Sore throat', 'Runny nose', 'Nausea', 'Vomiting', 'Diarrhea', 'Dehydration', 'Loss of appetite', 'Insomnia'],")
        $newLines.Add("        heart:     ['Chest pain', 'Shortness of breath', 'Wheezing', 'High blood pressure', 'Heart palpitations', 'Asthma attack', 'High cholesterol', 'Blood clot', 'Breathlessness', 'Swollen legs'],")
        $newLines.Add("        hormonal:  ['Thyroid problem', 'Diabetes', 'Low blood sugar', 'PCOS', 'Hair loss', 'Weight gain', 'Obesity', 'Vitamin D deficiency', 'Anemia', 'Fatigue with dizziness'],")
        $newLines.Add("        digestive: ['Stomach pain', 'Acid reflux', 'Acidity', 'Constipation', 'Diarrhea', 'Vomiting', 'Gastritis', 'Food poisoning', 'Jaundice', 'Hepatitis', 'Appendicitis'],")
        $newLines.Add("        brain:     ['Migraine', 'Severe headache', 'Seizure', 'Epilepsy', 'Stroke', 'Memory loss', 'Numbness', 'Dizziness', 'Depression', 'Anxiety', 'Panic attack', 'PTSD', 'OCD'],")
        $newLines.Add("        skin:      ['Acne', 'Eczema', 'Skin rash', 'Psoriasis', 'Fungal infection', 'Hair fall', 'Red eye', 'Blurred vision', 'Eye discharge', 'Itchy skin', 'Ringworm'],")
        $newLines.Add("        womens:    ['PCOS', 'Irregular periods', 'Period pain', 'Heavy period', 'Pregnancy', 'Morning sickness', 'Hormonal imbalance', 'Menstrual cramps', 'Breast pain'],")
        $newLines.Add("        emergency: ['Chest pain', 'Stroke', 'Unconscious', 'Severe bleeding', 'Anaphylaxis', 'Choking', 'Drug overdose', 'Seizure', 'Not breathing', 'Heat stroke', 'Meningitis', 'Poisoning'],")
        $newLines.Add("    };")
        $newLines.Add("")
    } elseif ($i -ge 563 -and $i -le 568) {
        # Skip the 6 corrupted comment lines (0-indexed 563-568)
    } else {
        $newLines.Add($lines[$i])
    }
}

[System.IO.File]::WriteAllLines($file, $newLines, [System.Text.Encoding]::UTF8)
Write-Host "Fixed! Total lines: $($newLines.Count)"
