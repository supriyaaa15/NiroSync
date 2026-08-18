with open('core/templates/voice_assistant.html', 'r', encoding='utf-8') as f:
    c = f.read()

checks = {
    'CHIP_KEY_MAP defined':           'const CHIP_KEY_MAP' in c,
    'CHIP_KEY_MAP in matchDisease':   'if (CHIP_KEY_MAP[t]) return CHIP_KEY_MAP[t]' in c,
    'matchDisease: exact key check':  'if (DISEASE_DB[t]) return t' in c,
    'matchDisease: partial key scan': 'if (t.includes(key) || key.includes(t)) return key' in c,
    'Disease match FIRST in handler': c.find('Step 1: Try disease match FIRST') < c.find('Step 2: Intent detection'),
    'Pill sends lowercase':           'const key = symptom.toLowerCase()' in c,
    'Pill calls handleMessage(key)':  'handleMessage(key)' in c,
    'No bare doctor booking trigger': 'appoint|book|doctor' not in c,
    'pelvic pain -> pcos':            '"pelvic pain":"pcos"' in c,
    'body ache -> weakness':          '"body ache":"weakness"' in c,
    'cold & cough keyword fix':       '"cold & cough"' in c,
    'stroke symptoms -> stroke':      '"stroke symptoms":"stroke"' in c,
    'knee pain -> back pain':         '"knee pain":"back pain"' in c,
    'disease index click still works': 'handleDiseaseIndexClick' in c,
}

print('=== VALIDATION RESULTS ===')
all_pass = True
for name, result in checks.items():
    status = 'PASS' if result else 'FAIL'
    if not result:
        all_pass = False
    print(f'  [{status}] {name}')

print()
print('Total lines:', c.count('\n') + 1)
print('Total bytes:', len(c.encode('utf-8')))
print()
print('=== OVERALL:', 'ALL PASS' if all_pass else 'SOME FAILURES ===')
