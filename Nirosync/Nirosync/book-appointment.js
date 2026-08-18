(() => {
  'use strict';

  const IMG_BASE = '/img';

  // Required sequence (first card must be General Physician)
  const DOCTORS = [
    { id: 'gen',  file: 'gen.png',  spec: 'General Physician', desc: 'Primary care for common illnesses and general health concerns.' },
    { id: 'ped',  file: 'ped.png',  spec: 'Pediatrician',      desc: 'Children’s health, development, and vaccinations.' },
    { id: 'der',  file: 'der.png',  spec: 'Dermatologist',     desc: 'Skin, hair, and nail concerns like acne and rashes.' },
    { id: 'car',  file: 'car.png',  spec: 'Cardiologist',      desc: 'Heart and blood pressure concerns and cardiac symptoms.' },
    { id: 'neu',  file: 'neu.png',  spec: 'Neurologist',       desc: 'Brain and nerve concerns like migraines and dizziness.' },
    { id: 'gyn',  file: 'gyn.png',  spec: 'Gynecologist',      desc: 'Women’s reproductive health, hormones, and pregnancy care.' },
    { id: 'orth', file: 'orth.png', spec: 'Orthopedist',       desc: 'Bone, joint, and muscle pain or injuries.' },
    { id: 'psy',  file: 'psy.png',  spec: 'Psychologist',      desc: 'Mental wellbeing support for stress, anxiety, and mood.' },
    { id: 'nut',  file: 'nut.png',  spec: 'Nutritionist',      desc: 'Diet planning for weight, diabetes, and healthy living.' },
    { id: 'den',  file: 'den.png',  spec: 'Dentist',           desc: 'Teeth, gums, cavities, and oral hygiene care.' },
    { id: 'oph',  file: 'oph.png',  spec: 'Ophthalmologist',   desc: 'Eye health, vision issues, infections, and cataracts.' },
    { id: 'oto',  file: 'oto.png',  spec: 'ENT Specialist',    desc: 'Ear, nose, and throat concerns like sinus and hearing.' },
  ];

  const STEPS = [
    {
      id: 'symptoms',
      q: 'What symptoms are you facing?',
      hint: 'Write your symptoms clearly (pain, fever, cough, etc.).',
      type: 'textarea',
      placeholder: 'e.g. Sore throat, fever, and dry cough…',
      validate: (v) => v.trim().length >= 5,
    },
    {
      id: 'since',
      q: 'Since when are you experiencing this?',
      hint: 'Choose the closest timeframe.',
      type: 'chips',
      options: ['Today', '2–3 days', '1 week', '2–4 weeks', '1–3 months', '3+ months'],
      validate: (v) => !!v,
    },
    {
      id: 'severity',
      q: 'How severe is it?',
      hint: 'This helps the doctor understand urgency.',
      type: 'severity',
      options: [
        { value: 'mild',     label: 'Mild',     sub: 'Manageable' },
        { value: 'moderate', label: 'Moderate', sub: 'Affects routine' },
        { value: 'severe',   label: 'Severe',   sub: 'Hard to function' },
      ],
      validate: (v) => !!v,
    },
    {
      id: 'history',
      q: 'Any previous medical history?',
      hint: 'Mention conditions, allergies, or ongoing medicines (optional).',
      type: 'textarea',
      placeholder: 'e.g. Diabetes, BP meds, allergy to penicillin…',
      validate: () => true,
    },
  ];

  const elGrid = document.getElementById('doctorGrid');
  const elDocCount = document.getElementById('docCount');
  const elModalOverlay = document.getElementById('modalOverlay');
  const elModalClose = document.getElementById('modalCloseBtn');
  const elModalBody = document.getElementById('modalBody');
  const elModalDocImg = document.getElementById('modalDocImg');
  const elModalDocSpec = document.getElementById('modalDocSpec');
  const elProgressFill = document.getElementById('progressFill');
  const elProgressLabel = document.getElementById('progressLabel');
  const elBtnBack = document.getElementById('btnBack');
  const elBtnNext = document.getElementById('btnNext');

  const elSuccessOverlay = document.getElementById('successOverlay');
  const elSuccessDocName = document.getElementById('successDocName');
  const elSuccessSummary = document.getElementById('successSummary');
  const elBtnBookAnother = document.getElementById('btnBookAnother');
  const elBtnCloseSuccess = document.getElementById('btnCloseSuccess');

  let selectedDoctor = null;
  let stepIndex = 0;
  const answers = {};

  function imgSrc(file) {
    return `${IMG_BASE}/${file}`;
  }

  function escapeHtml(s) {
    return String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function renderDoctors() {
    elGrid.innerHTML = '';
    DOCTORS.forEach((d) => {
      const card = document.createElement('article');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-media">
          <img alt="${escapeHtml(d.spec)}" src="${imgSrc(d.file)}" loading="lazy" />
          <div class="img-fallback" hidden aria-hidden="true">🩺</div>
        </div>
        <div class="card-body">
          <div class="spec">${escapeHtml(d.spec)}</div>
          <div class="desc" title="${escapeHtml(d.desc)}">${escapeHtml(d.desc)}</div>
        </div>
        <div class="card-actions">
          <button class="btn primary" type="button" data-doctor="${escapeHtml(d.id)}">Start Consultation</button>
        </div>
      `;

      const img = card.querySelector('img');
      const fb = card.querySelector('.img-fallback');
      img.addEventListener('error', () => {
        img.hidden = true;
        fb.hidden = false;
      });

      card.querySelector('button[data-doctor]').addEventListener('click', () => openModal(d.id));
      elGrid.appendChild(card);
    });

    elDocCount.textContent = `${DOCTORS.length} doctors`;
  }

  function openModal(doctorId) {
    selectedDoctor = DOCTORS.find((d) => d.id === doctorId) ?? null;
    if (!selectedDoctor) return;

    stepIndex = 0;
    for (const k of Object.keys(answers)) delete answers[k];

    elModalDocImg.src = imgSrc(selectedDoctor.file);
    elModalDocImg.alt = selectedDoctor.spec;
    elModalDocSpec.textContent = selectedDoctor.spec;

    elModalOverlay.classList.add('open');
    elModalOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    renderStep();
  }

  function closeModal() {
    elModalOverlay.classList.remove('open');
    elModalOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function renderStep() {
    const step = STEPS[stepIndex];
    const total = STEPS.length;
    const pct = Math.round(((stepIndex + 1) / total) * 100);

    elProgressFill.style.width = `${pct}%`;
    elProgressLabel.textContent = `Step ${stepIndex + 1} of ${total}`;

    elModalBody.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'step';

    wrap.innerHTML = `
      <div class="q">${escapeHtml(step.q)}</div>
      <div class="hint">${escapeHtml(step.hint)}</div>
    `;

    if (step.type === 'textarea') {
      const ta = document.createElement('textarea');
      ta.className = 'textarea';
      ta.placeholder = step.placeholder ?? '';
      ta.value = answers[step.id] ?? '';
      ta.addEventListener('input', () => {
        answers[step.id] = ta.value;
        syncNextButton();
      });
      wrap.appendChild(ta);
    }

    if (step.type === 'chips') {
      const row = document.createElement('div');
      row.className = 'chip-row';
      step.options.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.textContent = opt;
        if ((answers[step.id] ?? '') === opt) b.classList.add('selected');
        b.addEventListener('click', () => {
          answers[step.id] = opt;
          renderStep();
        });
        row.appendChild(b);
      });
      wrap.appendChild(row);
    }

    if (step.type === 'severity') {
      const grid = document.createElement('div');
      grid.className = 'severity';
      step.options.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sev';
        if ((answers[step.id] ?? '') === opt.value) b.classList.add('selected');
        b.innerHTML = `<strong>${escapeHtml(opt.label)}</strong><small>${escapeHtml(opt.sub)}</small>`;
        b.addEventListener('click', () => {
          answers[step.id] = opt.value;
          renderStep();
        });
        grid.appendChild(b);
      });
      wrap.appendChild(grid);
    }

    elModalBody.appendChild(wrap);

    elBtnBack.textContent = stepIndex === 0 ? 'Cancel' : 'Back';
    elBtnNext.textContent = stepIndex === total - 1 ? 'Submit' : 'Continue';

    syncNextButton();
    focusFirstInput();
  }

  function focusFirstInput() {
    const focusable = elModalBody.querySelector('textarea, button');
    if (focusable) focusable.focus();
  }

  function syncNextButton() {
    const step = STEPS[stepIndex];
    const val = answers[step.id] ?? '';
    elBtnNext.disabled = !step.validate(val);
  }

  function goNext() {
    if (elBtnNext.disabled) return;
    if (stepIndex < STEPS.length - 1) {
      stepIndex += 1;
      renderStep();
      return;
    }
    submitConsultation();
  }

  function goBack() {
    if (stepIndex === 0) {
      closeModal();
      return;
    }
    stepIndex -= 1;
    renderStep();
  }

  function getCSRFToken() {
    const name = 'csrftoken';
    let cookieValue = '';
    if (document.cookie && document.cookie !== '') {
      const cookies = document.cookie.split(';');
      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i].trim();
        if (cookie.substring(0, name.length + 1) === (name + '=')) {
          cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
          break;
        }
      }
    }
    return cookieValue || document.querySelector('input[name="csrfmiddlewaretoken"]')?.value || document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
  }

  const SPEC_MAP = {
    gen: 'general',
    ped: 'pediatrician',
    der: 'dermatologist',
    car: 'cardiologist',
    neu: 'neurologist',
    gyn: 'gynecologist',
    orth: 'orthopedic',
    psy: 'psychiatrist',
    nut: 'endocrinologist',
    den: 'general',
    oph: 'general',
    oto: 'general'
  };

  async function submitConsultation() {
    elBtnNext.disabled = true;
    const originalBtnText = elBtnNext.textContent;
    elBtnNext.textContent = 'Submitting…';

    const specKey = SPEC_MAP[selectedDoctor?.id] || selectedDoctor?.spec?.toLowerCase() || 'general';
    const payload = {
      specialization: specKey,
      symptoms: answers.symptoms || '',
      duration: answers.since || '',
      priority: answers.severity || 'moderate',
      history: answers.history || ''
    };

    try {
      const token = getCSRFToken();
      const response = await fetch('/book-appointment/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': token
        },
        body: JSON.stringify(payload)
      });

      if (response.status === 401 || response.status === 403) {
        alert('Please log in as a patient to book an appointment.');
        window.location.href = '/login/';
        return;
      }

      const data = await response.json().catch(() => ({ success: false, message: 'Invalid response from server' }));

      if (data.success) {
        closeModal();

        const sevLabel = {
          mild: 'Mild',
          moderate: 'Moderate',
          severe: 'Severe',
        }[answers.severity] ?? '—';

        elSuccessDocName.textContent = selectedDoctor?.spec ?? 'the doctor';
        elSuccessSummary.innerHTML = `
          <div class="row"><div class="k">Specialist</div><div class="v">${escapeHtml(selectedDoctor?.spec ?? '—')}</div></div>
          <div class="row"><div class="k">Symptoms</div><div class="v">${escapeHtml(String(answers.symptoms ?? '—').slice(0, 60))}${String(answers.symptoms ?? '').length > 60 ? '…' : ''}</div></div>
          <div class="row"><div class="k">Since</div><div class="v">${escapeHtml(answers.since ?? '—')}</div></div>
          <div class="row"><div class="k">Severity</div><div class="v">${escapeHtml(sevLabel)}</div></div>
          <div class="row"><div class="k">History</div><div class="v">${escapeHtml(String(answers.history ?? '—').slice(0, 60))}${String(answers.history ?? '').length > 60 ? '…' : ''}</div></div>
        `;

        elSuccessOverlay.classList.add('open');
        elSuccessOverlay.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      } else {
        alert('Booking Failed: ' + (data.message || 'Unable to complete appointment. Please try again.'));
      }
    } catch (err) {
      console.error('Network or server error during appointment booking:', err);
      alert('Network error: Unable to reach server. Please check your connection.');
    } finally {
      elBtnNext.disabled = false;
      elBtnNext.textContent = originalBtnText;
    }
  }

  function closeSuccess() {
    elSuccessOverlay.classList.remove('open');
    elSuccessOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // Events
  elBtnNext.addEventListener('click', goNext);
  elBtnBack.addEventListener('click', goBack);
  elModalClose.addEventListener('click', closeModal);
  elModalOverlay.addEventListener('click', (e) => {
    if (e.target === elModalOverlay) closeModal();
  });

  elBtnBookAnother.addEventListener('click', () => {
    closeSuccess();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  elBtnCloseSuccess.addEventListener('click', closeSuccess);
  elSuccessOverlay.addEventListener('click', (e) => {
    if (e.target === elSuccessOverlay) closeSuccess();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (elSuccessOverlay.classList.contains('open')) closeSuccess();
    if (elModalOverlay.classList.contains('open')) closeModal();
  });

  // Init
  document.addEventListener('DOMContentLoaded', () => {
    renderDoctors();
  });
})();
