import { commaListToArray } from './utils.js';

// Heuristic "AI" suggestions so the app works without external LLM credentials.
// Hooks are provided for real LLM integration.

function smartSplitBullets(text){
  return (text ?? '').toString().split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
}

export function aiGenerateSummary(resume){
  const name = (resume.fullName ?? '').toString().trim();
  const headline = (resume.headline ?? '').toString().trim();
  const skills = commaListToArray(resume.skills).slice(0, 10);
  const exp = (resume.experience ?? '').toString().trim();

  const hasExp = exp.length > 30;
  const actionVerb = hasExp ? 'built' : 'developed';

  const skillsLine = skills.length ? `Skilled in ${skills.slice(0,6).join(', ')}${skills.length>6?' and others':''}.` : '';
  const impactLine = /\b\d+%\b|\b\d+\b/.test(exp) ? 'Delivered measurable improvements across performance, UX, and reliability.' : 'Focus on measurable improvements in performance, UX, and reliability.';

  const summary = [
    `${headline || 'Product-focused professional'} with a track record of ${actionVerb} high-impact work across web and product experiences.`,
    skillsLine,
    impactLine,
    `Known for clear communication, strong ownership, and turning requirements into maintainable, scalable solutions.`,
  ].filter(Boolean).join(' ');

  // Convert to 2-3 sentences nicely.
  return summary;
}

export function aiSuggestSkills(resume, jobKeywordsRaw=''){ 
  const core = commaListToArray(resume.skills);
  const job = commaListToArray(jobKeywordsRaw);
  const pool = Array.from(new Set([...core, ...job]));

  // Expand with common adjacent keywords
  const expansions = [
    'REST APIs','GraphQL','Unit Testing','Integration Testing','CI/CD','Docker','AWS','SQL',
    'OAuth','Authentication','Performance Optimization','Accessibility','Responsive Design','Design Systems'
  ];

  let out = pool;
  if(job.length){
    out = out.concat(expansions.filter(x=>normalize(x).includes(normalize(job[0] || ''))===false));
  } else {
    out = out.concat(['Communication','Problem Solving','Leadership']);
  }

  out = Array.from(new Set(out));
  return out.slice(0, 18).join(', ');

  function normalize(s){
    return (s ?? '').toString().toLowerCase().replace(/[^a-z0-9]+/g,'');
  }
}

export function aiImproveResume(resume){
  const tips = [];
  if((resume.summary ?? '').toString().trim().length < 80){
    tips.push('Expand your professional summary to ~80–140 words and include 1–2 measurable achievements.');
  }
  const skillCount = commaListToArray(resume.skills).length;
  if(skillCount < 7){
    tips.push('Add more targeted skills (goal: 10–18 keywords) aligned with the target job description.');
  }
  if((resume.experience ?? '').toString().trim().length < 60){
    tips.push('Strengthen experience with 3–5 bullet-style achievements using action + impact (use numbers if possible).');
  }
  if((resume.education ?? '').toString().trim().length === 0){
    tips.push('Add Education details for ATS completeness (degree, school, year).');
  }
  if((resume.projects ?? '').toString().trim().length === 0){
    tips.push('Add 1–3 projects showing tangible outcomes (tech stack + results).');
  }
  return tips.length ? tips : ['Your resume looks strong—keep it targeted to the job keywords.']
}

export function aiKeywordOptimization(resume, jobKeywordsRaw){
  const job = commaListToArray(jobKeywordsRaw);
  if(!job.length) return { updatedSkills: resume.skills, suggestions: ['Provide job keywords to optimize.'] };

  // Ensure some job keywords appear in skills.
  const existing = commaListToArray(resume.skills).map(s=>s.toLowerCase());
  const toAdd = job.filter(k=>!existing.includes(k.toLowerCase())).slice(0, 8);
  const updatedSkillsArr = Array.from(new Set([...commaListToArray(resume.skills), ...toAdd]));

  const suggestions = [
    `Add these target keywords to your Skills/Experience: ${toAdd.slice(0,6).join(', ')}${toAdd.length>6?'…':''}`,
  ];

  return { updatedSkills: updatedSkillsArr.join(', '), suggestions };
}

