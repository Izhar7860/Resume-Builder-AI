import { clamp, commaListToArray, toLines } from './utils.js';

function uniq(arr){
  return Array.from(new Set(arr));
}

function normalizeToken(t){
  return t
    .toLowerCase()
    .replace(/[^a-z0-9+.#\-\s]/g,'')
    .trim();
}

function tokenize(text){
  return uniq((text ?? '')
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9+.#\-\s]/g,' ')
    .split(/\s+/)
    .map(normalizeToken)
    .filter(Boolean));
}

function sentenceQuality(summary){
  const s = (summary ?? '').toString().trim();
  if(!s) return { score: 0, reasons: ['Missing professional summary'] };

  const words = s.split(/\s+/).filter(Boolean);
  const hasNumber = /\b\d+(?:\.\d+)?\b/.test(s);
  const hasAction = /(built|led|improved|increased|reduced|designed|delivered|optimized|managed|shipped)/i.test(s);

  let score = 35;
  if(words.length >= 40 && words.length <= 120) score += 25;
  if(words.length > 10 && words.length < 40) score += 15;
  if(hasNumber) score += 20;
  if(hasAction) score += 20;
  score = clamp(score, 0, 100);

  const reasons = [];
  if(!hasAction) reasons.push('Add 1–2 strong action verbs (built, led, improved, optimized).');
  if(!hasNumber) reasons.push('Include measurable impact (%, $, time, scale).');
  if(words.length < 40) reasons.push('Make the summary slightly more detailed (40–120 words).');

  return { score, reasons };
}

function keywordOptimization(resume, jobKeywordsRaw){
  const jobKeywords = uniq(commaListToArray(jobKeywordsRaw).map(normalizeToken));
  if(jobKeywords.length === 0){
    return { score: 50, matched: [], missing: [], reasons: ['Provide job keywords to get targeted ATS scoring.'] };
  }

  const textBlob = [
    resume.fullName,
    resume.headline,
    resume.summary,
    resume.skills,
    resume.experience,
    resume.projects,
    resume.education,
    resume.certifications,
    resume.languages
  ].join('\n');

  const tokens = tokenize(textBlob);
  const matched = [];
  const missing = [];

  for(const kw of jobKeywords){
    if(!kw) continue;
    if(tokens.includes(kw) || textBlob.toLowerCase().includes(kw)) matched.push(kw);
    else missing.push(kw);
  }

  const ratio = matched.length / jobKeywords.length;
  const score = clamp(Math.round(ratio * 100), 0, 100);

  const reasons = [];
  if(matched.length < Math.ceil(jobKeywords.length * 0.6)){
    reasons.push('Incorporate more role-specific keywords from the job description.');
  }
  if(missing.length){
    reasons.push(`Missing keywords: ${missing.slice(0, 8).join(', ')}${missing.length>8?'…':''}`);
  }

  return { score, matched, missing, reasons };
}

function sectionFormatting(resume){
  // Heuristics: presence + minimal length.
  const checks = [
    { key: 'summary', label: 'Summary', ok: (resume.summary ?? '').toString().trim().length >= 60 },
    { key: 'skills', label: 'Skills', ok: (resume.skills ?? '').toString().split(',').map(x=>x.trim()).filter(Boolean).length >= 6 },
    { key: 'experience', label: 'Experience', ok: (resume.experience ?? '').toString().trim().length >= 60 },
    { key: 'education', label: 'Education', ok: (resume.education ?? '').toString().trim().length >= 15 },
    { key: 'projects', label: 'Projects', ok: (resume.projects ?? '').toString().trim().length >= 15 },
  ];

  const hit = checks.filter(c=>c.ok).length;
  const score = clamp(Math.round((hit / checks.length) * 100), 0, 100);

  const reasons = [];
  for(const c of checks){
    if(!c.ok) reasons.push(`${c.label} looks thin or missing. Add more content for ATS readability.`);
  }

  return { score, reasons };
}

function skillHealth(resume){
  const skills = commaListToArray(resume.skills).map(s=>normalizeToken(s));
  const variety = uniq(skills);
  const count = variety.length;

  let score = 0;
  if(count >= 10 && count <= 18) score = 95;
  else if(count >= 7 && count < 10) score = 75;
  else if(count >= 4 && count < 7) score = 55;
  else score = 35;

  // Check for presence of tech-like tokens
  const hasCore = variety.some(s => /(react|typescript|javascript|node|python|java|sql|aws|docker|kubernetes|figma|graphql|next\.js|html|css)/i.test(s));
  if(hasCore) score += 5;

  score = clamp(score, 0, 100);

  const reasons = [];
  if(count < 7) reasons.push('Add more relevant skills (aim for 10–18 keywords).');
  if(!hasCore) reasons.push('Ensure your skills include key technologies for the target role.');

  return { score, reasons };
}

export function analyzeATS(resume, jobKeywordsRaw=''){
  const summary = sentenceQuality(resume.summary);
  const kw = keywordOptimization(resume, jobKeywordsRaw);
  const fmt = sectionFormatting(resume);
  const skills = skillHealth(resume);

  const parts = [
    { key: 'summaryQuality', label: 'Summary quality', value: summary.score, reasons: summary.reasons },
    { key: 'keywordOptimization', label: 'Keyword optimization', value: kw.score, reasons: kw.reasons },
    { key: 'formatting', label: 'Formatting & coverage', value: fmt.score, reasons: fmt.reasons },
    { key: 'skillsHealth', label: 'Skills coverage', value: skills.score, reasons: skills.reasons },
  ];

  const overall = clamp(Math.round(parts.reduce((a,p)=>a+p.value,0) / parts.length), 0, 100);

  const improvementTips = uniq(parts.flatMap(p=>p.reasons))
    .filter(Boolean)
    .slice(0, 10);

  return {
    overall,
    parts,
    improvementTips,
    meta: {
      matchedKeywords: kw.matched,
      missingKeywords: kw.missing
    }
  };
}

export function extractResumeTextForPreview(resume){
  // For future: richer keyword scanning.
  const lines = [
    resume.fullName,
    resume.headline,
    resume.contact,
    resume.summary,
    resume.skills,
    resume.experience,
    resume.projects,
    resume.education,
    resume.certifications,
    resume.languages,
  ];
  return toLines(lines.join('\n')).join('\n');
}

