import { $, $all, debounce, safeText, commaListToArray, toLines, clamp } from './utils.js';
import { initializeFirebase, authStateListener, signInUser, signUpUser, signOutUser, getCurrentUser, fetchResumesForUser, createResumeForUser, updateResumeForUser, deleteResumeForUser, loadResumeById } from './firebase.js';
import { analyzeATS } from './ats.js';
import { aiGenerateSummary, aiSuggestSkills, aiImproveResume, aiKeywordOptimization } from './ai.js';
import { downloadPdf } from './pdf.js';

const STORE_KEY = 'resume_builder_ai_state_v1';

const defaults = {
  fullName: '',
  headline: '',
  email: '',
  phone: '',
  address: '',
  linkedin: '',
  portfolio: '',
  professionalSummary: '',
  skills: '',
  education: '',
  experience: '',
  projects: '',
  certifications: '',
  languages: '',
  selectedTemplate: 'modern',
  jobKeywords: '',
};

const state = {
  ...defaults,
  user: null,
  resumes: [],
  activeResumeId: null,
  templateHtml: null,
};

function setTheme(theme){
  document.documentElement.setAttribute('data-theme', theme);
}

function showToast(html, type='ok'){
  const root = $('#toastRoot');
  if(!root) return;
  const el = document.createElement('div');
  el.className = `toast-item t ${type}`;
  el.innerHTML = html;
  root.appendChild(el);
  setTimeout(()=>{
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(()=>el.remove(), 240);
  }, 2600);
}

function setBusy(btn, busy){
  if(!btn) return;
  btn.disabled = !!busy;
  btn.dataset.busy = busy ? '1' : '0';
}

function toResumeJson(){
  // Canonical resume shape used by templates + ATS.
  return {
    fullName: state.fullName,
    headline: state.headline,
    email: state.email,
    phone: state.phone,
    address: state.address,
    linkedin: state.linkedin,
    portfolio: state.portfolio,

    // Template field name
    professionalSummary: state.professionalSummary,

    // ATS expects `summary`
    summary: state.professionalSummary,

    skills: state.skills,
    education: state.education,
    experience: state.experience,
    projects: state.projects,
    certifications: state.certifications,
    languages: state.languages,

    contact: contactBlock(),
    updatedAt: new Date().toISOString(),
  };
}


function parseResumeJson(r){
  return {
    fullName: r?.fullName ?? '',
    headline: r?.headline ?? '',
    email: r?.email ?? '',
    phone: r?.phone ?? '',
    address: r?.address ?? '',
    linkedin: r?.linkedin ?? '',
    portfolio: r?.portfolio ?? '',
    professionalSummary: r?.professionalSummary ?? '',
    skills: r?.skills ?? '',
    education: r?.education ?? '',
    experience: r?.experience ?? '',
    projects: r?.projects ?? '',
    certifications: r?.certifications ?? '',
    languages: r?.languages ?? '',
  };
}

function resumeStateFromForm(){
  state.fullName = $('#fullName').value;
  state.headline = $('#headline').value;
  state.email = $('#email').value;
  state.phone = $('#phone').value;
  state.address = $('#address').value;
  state.linkedin = $('#linkedin').value;
  state.portfolio = $('#portfolio').value;
  state.professionalSummary = $('#professionalSummary').value;
  state.skills = $('#skills').value;
  state.education = $('#education').value;
  state.experience = $('#experience').value;
  state.projects = $('#projects').value;
  state.certifications = $('#certifications').value;
  state.languages = $('#languages').value;
  state.selectedTemplate = $('#templateSelect').value;
  state.jobKeywords = $('#jobKeywords').value;
}

function updateInputsFromState(){
  $('#fullName').value = state.fullName;
  $('#headline').value = state.headline;
  $('#email').value = state.email;
  $('#phone').value = state.phone;
  $('#address').value = state.address;
  $('#linkedin').value = state.linkedin;
  $('#portfolio').value = state.portfolio;
  $('#professionalSummary').value = state.professionalSummary;
  $('#skills').value = state.skills;
  $('#education').value = state.education;
  $('#experience').value = state.experience;
  $('#projects').value = state.projects;
  $('#certifications').value = state.certifications;
  $('#languages').value = state.languages;
  $('#templateSelect').value = state.selectedTemplate;
  $('#jobKeywords').value = state.jobKeywords;
}

function contactBlock(){
  const lines = [
    state.email,
    state.phone,
    state.address,
    state.linkedin,
    state.portfolio,
  ].map(x => (x ?? '').toString().trim()).filter(Boolean);
  return lines.join('\n');
}

function renderTemplate(html, resumeJson){
  const placeholders = {
    '{{name}}': resumeJson.fullName || 'Your Name',
    '{{role}}': resumeJson.headline || 'Your Role',
    '{{headline}}': resumeJson.headline || 'Your Headline',
    '{{contact}}': contactBlock(),
    '{{summary}}': resumeJson.professionalSummary || 'A short professional summary.',
    '{{skills}}': formatSkills(resumeJson.skills),
    '{{education}}': resumeJson.education || '',
    '{{experience}}': resumeJson.experience || '',
    '{{projects}}': resumeJson.projects || '',
    '{{certifications}}': resumeJson.certifications || '',
    '{{languages}}': resumeJson.languages || '',
  };

  let out = html;
  for(const [k,v] of Object.entries(placeholders)){
    out = out.split(k).join(v);
  }
  return out;
}

function formatSkills(skillsRaw){
  const arr = commaListToArray(skillsRaw);
  if(!arr.length) return 'Add your skills';
  // Produce HTML chunks (chips) but templates decide how to style.
  // We output as comma-separated by default; modern template uses {{skills}} inside .t-chips.
  return arr.map(s=>s.trim()).filter(Boolean).map(s=>`<span class="chip">${escapeHtml(s)}</span>`).join('');
}

function escapeHtml(str=''){
  return (str ?? '').toString()
    .replaceAll('&','&amp;')
    .replaceAll('<','<')
    .replaceAll('>','>')
    .replaceAll('"','"')
    .replaceAll("'",'&#039;');
}

async function loadTemplateHtml(name){
  const res = await fetch(`templates/${encodeURIComponent(name)}.html`, { cache: 'no-store' });
  if(!res.ok) throw new Error(`Template load failed: ${res.status}`);
  return await res.text();
}

async function renderPreview(){
  const previewRoot = $('#resumePreview');
  if(!previewRoot) return;

  try{
    const resumeJson = toResumeJson();
    if(!state.templateHtml || state.templateHtml.__template !== state.selectedTemplate){
      const html = await loadTemplateHtml(state.selectedTemplate);
      state.templateHtml = Object.assign(new String(html), { __template: state.selectedTemplate });
    }

    const html = renderTemplate(state.templateHtml.toString(), resumeJson);
    previewRoot.innerHTML = html;

    // Re-run ATS
    const ats = analyzeATS(resumeJson, state.jobKeywords);
    renderATS(ats);

    // If ATS page is open, render ATS-friendly preview there too
    const pageATS = $('#pageATS');
    const atsPreviewRoot = pageATS ? $('#pageATS #resumePreview') : null;
    if(atsPreviewRoot && pageATS && !pageATS.classList.contains('hidden')){
      atsPreviewRoot.innerHTML = html;
    }
  }catch(e){
    console.error(e);
    previewRoot.innerHTML = `<div class="card">Template/render error: ${escapeHtml(e.message || 'unknown')}</div>`;
  }
}

function renderATS(ats){
  // Scope to whichever page is visible (avoids duplicate-id collisions).
  const pageATS = $('#pageATS');
  const pageBuilder = $('#pageBuilder');
  const isAtsOpen = pageATS && !pageATS.classList.contains('hidden');
  const isBuilderOpen = pageBuilder && !pageBuilder.classList.contains('hidden');

  const root = isAtsOpen ? pageATS : (isBuilderOpen ? pageBuilder : null);
  if(!root) return;

  const scoreEl = root.querySelector('#atsScoreNum');
  const circleEl = root.querySelector('#atsCircle');
  const cardsEl = root.querySelector('#atsCards');
  const tipsEl = root.querySelector('#atsTips');

  if(!scoreEl || !cardsEl || !tipsEl) return;



  scoreEl.textContent = `${ats.overall}`;
  // Update conic gradient by directly setting style
  circleEl.style.background = `conic-gradient(var(--accent) 0deg, var(--accent) ${ats.overall * 3.6}deg, rgba(255,255,255,.2) ${ats.overall * 3.6}deg, rgba(255,255,255,.12) 360deg)`;

  cardsEl.innerHTML = '';
  for(const p of ats.parts){
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <h4>${escapeHtml(p.label)}</h4>
      <div style="display:flex;align-items:baseline;gap:10px;margin-top:8px;">
        <div style="font-size:26px;font-weight:1000;">${p.value}</div>
        <div style="color:var(--muted);font-size:12.5px;">/ 100</div>
      </div>
      <div style="margin-top:10px;color:var(--muted);font-size:12.5px;line-height:1.45;">
        ${(p.reasons || []).slice(0,2).map(x=>`• ${escapeHtml(x)}`).join('<br/>') || 'Looks good.'}
      </div>
    `;
    cardsEl.appendChild(card);
  }

  tipsEl.innerHTML = '';
  if(ats.improvementTips.length){
    ats.improvementTips.forEach(t=>{
      const li = document.createElement('div');
      li.style.marginTop = '8px';
      li.style.color = 'var(--muted)';
      li.style.fontSize = '13px';
      li.textContent = `• ${t}`;
      tipsEl.appendChild(li);
    });
  }else{
    tipsEl.textContent = 'No major improvements detected.';
  }
}

const autosave = debounce(async () => {
  if(!state.user) return;
  if(!state.activeResumeId) return;

  try{
    await updateResumeForUser(state.activeResumeId, state.user.uid, {
      resume_json: toResumeJson(),
      selected_template: state.selectedTemplate,
      ats_score: computeAtsScoreForSave(),
      updatedAt: new Date().toISOString(),
    });
  }catch(e){
    console.error('Autosave failed', e);
  }
}, 1200);

function computeAtsScoreForSave(){
  // quick approximate: run analyzeATS on current state
  try{
    const ats = analyzeATS(toResumeJson(), state.jobKeywords);
    return ats.overall;
  }catch{
    return null;
  }
}

function setActiveNav(page){
  $all('[data-nav]').forEach(el=>{
    el.classList.toggle('active', el.dataset.nav === page);
  });
}

function showPage(page){
  $('#pageAuth').classList.toggle('hidden', page !== 'auth');
  $('#pageDashboard').classList.toggle('hidden', page !== 'dashboard');
  $('#pageBuilder').classList.toggle('hidden', page !== 'builder');
  $('#pageATS').classList.toggle('hidden', page !== 'ats');
  setActiveNav(page);
}

async function refreshResumes(){
  if(!state.user) return;
  state.resumes = await fetchResumesForUser(state.user.uid) || [];

  const list = $('#resumesList');
  if(!list) return;
  list.innerHTML = '';

  if(!state.resumes.length){
    list.innerHTML = '<div class="card">No resumes saved yet.</div>';
    return;
  }

  for(const r of state.resumes){
    const item = document.createElement('div');
    item.className = 'card';
    item.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;">
        <div>
          <h4>${escapeHtml((r.resume_json?.fullName || '').trim() || 'Untitled Resume')}</h4>
          <div style="margin-top:6px;color:var(--muted);font-size:12.5px;line-height:1.35;">
            Template: <b>${escapeHtml(r.selected_template || 'modern')}</b><br/>
            ATS score: <b>${r.ats_score ?? '-'}</b>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;">
          <button class="primary" data-open="${r.id}">Open</button>
          <button data-delete="${r.id}" class="danger">Delete</button>
        </div>
      </div>
    `;
    list.appendChild(item);
  }

  $all('[data-open]').forEach(b=>{
    b.addEventListener('click', ()=> openResume(b.dataset.open));
  });
  $all('[data-delete]').forEach(b=>{
    b.addEventListener('click', ()=> deleteResume(b.dataset.delete));
  });
}

async function openResume(id){
  let resume = state.resumes.find(x=>String(x.id)===String(id));
  if(!resume){
    resume = await loadResumeById(id, state.user.uid);
    if(resume){
      state.resumes = [resume, ...state.resumes.filter(x=>String(x.id)!==String(id))];
    }
  }
  if(!resume) return;

  state.activeResumeId = id;
  const parsed = parseResumeJson(resume.resume_json);
  Object.assign(state, parsed);
  state.selectedTemplate = resume.selected_template || 'modern';

  updateInputsFromState();
  showPage('builder');
  await renderPreview();
}

async function deleteResume(id){
  if(!confirm('Delete this resume?')) return;
  try{
    await deleteResumeForUser(id, state.user.uid);
    await refreshResumes();
    state.activeResumeId = null;
  }catch(e){
    console.error(e);
    showToast('Delete failed', 'err');
  }
}

async function createNewResume(){
  if(!state.user) return;
  const empty = {
    ...defaults,
    fullName: state.fullName || 'Your Name',
  };

  const resumeJson = {
    ...parseResumeJson(empty),
    updatedAt: new Date().toISOString(),
  };

  try{
    const docRef = await createResumeForUser(state.user.uid, {
      resume_json: resumeJson,
      selected_template: state.selectedTemplate,
      ats_score: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const data = {
      id: docRef.id,
      userId: state.user.uid,
      resume_json: resumeJson,
      selected_template: state.selectedTemplate,
      ats_score: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    state.activeResumeId = data.id;
    state.resumes = [data, ...state.resumes];

    Object.assign(state, parseResumeJson(data.resume_json));
    updateInputsFromState();
    showPage('builder');
    await renderPreview();
    await refreshResumes();
  }catch(e){
    console.error(e);
    showToast('Create failed', 'err');
  }
}

async function handleAuthInit(){
  initializeFirebase();

  const user = getCurrentUser();
  if(user){
    state.user = user;
    showPage('dashboard');
    await refreshResumes();
  }else{
    showPage('auth');
  }

  return new Promise((resolve) => {
    const unsubscribe = authStateListener(async (authUser) => {
      if(authUser){
        state.user = authUser;
        showPage('dashboard');
        await refreshResumes();
      }else{
        state.user = null;
        state.activeResumeId = null;
        showPage('auth');
      }
      unsubscribe();
      resolve();
    });
  });
}

function bindAuthForm(){
  const loginEmail = $('#loginEmail');
  const loginPassword = $('#loginPassword');
  const signupEmail = $('#signupEmail');
  const signupPassword = $('#signupPassword');
  const btnLogin = $('#btnLogin');
  const btnSignup = $('#btnSignup');
  const btnLogout = $('#btnLogout');

  btnLogin?.addEventListener('click', async () => {
    try{
      setBusy(btnLogin, true);
      await signInUser(loginEmail.value, loginPassword.value);
    }catch(e){
      console.error(e);
      showToast(e.message || 'Login failed', 'err');
    }finally{ setBusy(btnLogin, false); }
  });

  btnSignup?.addEventListener('click', async () => {
    try{
      setBusy(btnSignup, true);
      await signUpUser(signupEmail.value, signupPassword.value);
      showToast('Signup successful. You can now log in with your credentials.', 'ok');
    }catch(e){
      console.error(e);
      showToast(e.message || 'Signup failed', 'err');
    }finally{ setBusy(btnSignup, false); }
  });

  btnLogout?.addEventListener('click', async () => {
    try{
      await signOutUser();
      state.user = null;
      showPage('auth');
    }catch(e){
      console.error(e);
      showToast(e.message || 'Logout failed', 'err');
    }
  });
}

function bindBuilder(){
  const inputs = [
    'fullName','headline','email','phone','address','linkedin','portfolio',
    'professionalSummary','skills','education','experience','projects','certifications','languages',
    'templateSelect','jobKeywords'
  ];

  inputs.forEach(id => {
    const el = $('#'+id);
    if(!el) return;
    el.addEventListener('input', () => {
      resumeStateFromForm();
      autosave();
      renderPreview();
    });
    el.addEventListener('change', () => {
      resumeStateFromForm();
      autosave();
      renderPreview();
    });
  });

  $('#btnNewResume')?.addEventListener('click', createNewResume);
  $('#btnGoATS')?.addEventListener('click', () => showPage('ats'));

  $('#btnApplyAISummary')?.addEventListener('click', async () => {
    try{
      resumeStateFromForm();
      state.professionalSummary = aiGenerateSummary(toResumeJson());
      updateInputsFromState();
      await renderPreview();
      autosave();
    }catch(e){ console.error(e); showToast(e.message || 'AI summary failed', 'err'); }
  });

  $('#btnApplyAISkills')?.addEventListener('click', async () => {
    try{
      resumeStateFromForm();
      const out = aiSuggestSkills(toResumeJson(), state.jobKeywords);
      state.skills = out;
      updateInputsFromState();
      await renderPreview();
      autosave();
    }catch(e){ console.error(e); showToast(e.message || 'AI skills failed', 'err'); }
  });

  $('#btnApplyAIImprovements')?.addEventListener('click', async () => {
    try{
      resumeStateFromForm();
      const tips = aiImproveResume(toResumeJson());
      const box = $('#aiImprovementsBox');
      if(box){
        box.innerHTML = '';
        tips.forEach(t=>{
          const d = document.createElement('div');
          d.textContent = `• ${t}`;
          d.style.marginTop = '8px';
          d.style.color = 'var(--muted)';
          d.style.fontSize = '13px';
          box.appendChild(d);
        });
      }
      showToast('AI suggestions updated', 'ok');
      await renderPreview();
      autosave();
    }catch(e){ console.error(e); showToast(e.message || 'AI improvements failed', 'err'); }
  });

  $('#btnKeywordOptimize')?.addEventListener('click', async () => {
    try{
      resumeStateFromForm();
      const out = aiKeywordOptimization(toResumeJson(), state.jobKeywords);
      state.skills = out.updatedSkills;
      updateInputsFromState();
      $('#keywordOptimizationBox').innerHTML = out.suggestions.map(s=>`<div style="margin-top:8px; color:var(--muted); font-size:13px;">• ${s}</div>`).join('');
      await renderPreview();
      autosave();
    }catch(e){ console.error(e); showToast(e.message || 'Keyword optimization failed', 'err'); }
  });

  $('#btnDownloadPdf')?.addEventListener('click', async () => {
    try{
      resumeStateFromForm();
      const fileName = `${(state.fullName || 'resume').replace(/\s+/g,'_')}.pdf`;
      await renderPreview();
      const el = $('#resumePreview');
      await downloadPdf({ sourceEl: el, fileName });
    }catch(e){
      console.error(e);
      showToast(e.message || 'PDF export failed', 'err');
    }
  });
}

function bindNavigation(){
  $all('[data-nav]').forEach(el=>{
    el.addEventListener('click', ()=> showPage(el.dataset.nav));
  });
}

function restoreFromLocal(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return;
    const parsed = JSON.parse(raw);
    Object.assign(state, parsed);
    state.selectedTemplate = parsed.selectedTemplate || 'modern';
  }catch{
    // ignore
  }
}

function persistToLocal(){
  const toSave = {
    fullName: state.fullName,
    headline: state.headline,
    email: state.email,
    phone: state.phone,
    address: state.address,
    linkedin: state.linkedin,
    portfolio: state.portfolio,
    professionalSummary: state.professionalSummary,
    skills: state.skills,
    education: state.education,
    experience: state.experience,
    projects: state.projects,
    certifications: state.certifications,
    languages: state.languages,
    selectedTemplate: state.selectedTemplate,
    jobKeywords: state.jobKeywords,
  };
  localStorage.setItem(STORE_KEY, JSON.stringify(toSave));
}

function bindAutoLocalSave(){
  const deb = debounce(() => {
    resumeStateFromForm();
    persistToLocal();
  }, 900);

  $all('input, textarea, select').forEach(el => {
    el.addEventListener('input', deb);
    el.addEventListener('change', deb);
  });
}

export async function init(){
  restoreFromLocal();
  setTheme(document.documentElement.getAttribute('data-theme') || 'dark');

  // template default
  $('#templateSelect').value = state.selectedTemplate;
  updateInputsFromState();

  bindNavigation();
  bindAuthForm();
  bindBuilder();
  bindAutoLocalSave();

  // Theme toggle
  $('#btnToggleTheme')?.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    setTheme(cur === 'dark' ? 'light' : 'dark');
  });

  try{
    await handleAuthInit();
  }catch(e){
    console.error(e);
    showToast(e.message || 'Firebase init failed', 'err');
    showPage('auth');
  }

  // After auth restore, render preview if in builder
  if($('#pageBuilder') && !$('#pageBuilder').classList.contains('hidden')){
    await renderPreview();
  }
}

