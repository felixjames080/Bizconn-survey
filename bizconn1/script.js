javascript
// Basic client-side validation and storage script

const form = document.getElementById('surveyForm');
const formMessage = document.getElementById('formMessage');
const resetBtn = document.getElementById('resetBtn');

// helpers for groups
function atLeastOneChecked(groupName){
  const inputs = Array.from(document.querySelectorAll(`[name="${groupName}"]`));
  return inputs.some(i => i.checked);
}

// enable/disable "Others" text inputs when their checkbox is toggled
[['platformsOthersCB','platformsOthers'], ['challengesOthersCB','challengesOthers'], ['categoriesOthersCB','categoriesOthers']]
.forEach(([cbId, inputId]) => {
  const cb = document.getElementById(cbId);
  const input = document.getElementById(inputId);
  if(cb && input){
    cb.addEventListener('change', () => {
      input.disabled = !cb.checked;
      if(!cb.checked) input.value = '';
    });
  }
});

// Load saved personal details for reuse
function loadPersonal() {
  try{
    const saved = JSON.parse(localStorage.getItem('bizconn_personal') || '{}');
    if(saved.fullName) document.getElementById('fullName').value = saved.fullName;
    if(saved.dataNumber) document.getElementById('dataNumber').value = saved.dataNumber;
    if(saved.location) document.getElementById('location').value = saved.location;
    // set radio values if present
    if(saved.ageRange) {
      const el = document.querySelector(`[name="ageRange"][value="${saved.ageRange}"]`);
      if(el) el.checked = true;
    }
    if(saved.gender){
      const el = document.querySelector(`[name="gender"][value="${saved.gender}"]`);
      if(el) el.checked = true;
    }
  }catch(e){console.warn('Could not load saved personal data',e)}
}

loadPersonal();

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formMessage.textContent = '';

  // validate checkbox groups marked with data-required-group
  const checkboxGroups = document.querySelectorAll('.checkboxes[data-required-group]');
  for(const group of checkboxGroups){
    const groupName = group.getAttribute('data-required-group');
    const checkboxes = group.querySelectorAll('input[type="checkbox"]');
    const anyChecked = Array.from(checkboxes).some(cb => cb.checked);
    if(!anyChecked){
      formMessage.style.color = 'crimson';
      formMessage.textContent = 'Please answer all required questions (select at least one option where asked).';
      group.scrollIntoView({behavior:'smooth', block:'center'});
      return;
    }
  }

  // HTML5 validity check for required radios/inputs/textarea
  if(!form.reportValidity()){
    formMessage.style.color = 'crimson';
    formMessage.textContent = 'Please fill out all required fields.';
    return;
  }

  // Collect form data
  const data = new FormData(form);
  const obj = {};
  for (const [key, value] of data.entries()){
    // For checkbox groups with multiple values, collect arrays
    if(obj[key]){
      if(Array.isArray(obj[key])) obj[key].push(value);
      else obj[key] = [obj[key], value];
    } else {
      obj[key] = value;
    }
  }

  // Save personal details locally for reuse
  const personal = {
    fullName: obj.fullName || '',
    ageRange: obj.ageRange || '',
    gender: obj.gender || '',
    dataNumber: obj.dataNumber || '',
    location: obj.location || ''
  };
  try{ localStorage.setItem('bizconn_personal', JSON.stringify(personal)); }catch(e){console.warn('Could not save personal info', e)}

  // Submit to backend endpoint (placeholder). Replace URL with your real API.
  formMessage.style.color = 'black';
  formMessage.textContent = 'Submitting...';

  try{
    const response = await fetch('/api/saveSurvey', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(obj)
    });

    if(response.ok){
      formMessage.style.color = 'green';
      formMessage.textContent = 'Thank you — your survey has been submitted successfully.';
      form.reset();
      loadPersonal(); // repopulate personal fields from saved local data
    } else {
      const text = await response.text().catch(()=> 'server error');
      formMessage.style.color = 'crimson';
      formMessage.textContent = 'Submission failed: ' + text;
    }
  }catch(err){
    console.error(err);
    formMessage.style.color = 'crimson';
    formMessage.textContent = 'Could not submit — check your network or server endpoint. (This demo also stores personal details locally.)';
  }
});

resetBtn.addEventListener('click', () => {
  if(confirm('Reset the form?')){
    form.reset();
    formMessage.textContent = '';
  }
});




//  Notes & next steps

// * The JS posts to `/api/saveSurvey` — replace that path with your actual Bizconn backend route and secure it with authentication as needed.
// * Personal details are saved to `localStorage` under the key `bizconn_personal` to be reused the next time the user opens the form. Adjust or remove this behavior if you prefer server-only storage.
// * All questions are enforced as required; checkbox groups require at least one selection. If you want the Full Name field to be optional, remove the `required` attribute from that input in `index.html`.



// *Copy each code block into its own file (`index.html`, `styles.css`, `script.js`) in the same directory to run the survey locally.*
