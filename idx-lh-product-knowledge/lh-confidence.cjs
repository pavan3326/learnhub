/**
 * LearnHub AIDLC Confidence Scorer
 * 
 * Evaluates the completeness of the product knowledge base
 * for AI-assisted development readiness.
 * 
 * Usage: node idx-lh-product-knowledge/lh-confidence.cjs
 */

const fs = require('fs');
const path = require('path');

const DOCS_ROOT = path.join(__dirname, 'docs');

// All 21 server modules
const ALL_MODULES = [
  'AUTH', 'ADMIN', 'CMS_AI', 'CMS_ASSESSMENTS', 'CMS_CONTENT',
  'CMS_CREDENTIALS', 'CMS_MEDIA', 'CMS_PATHS', 'CMS_TAXONOMY',
  'CMS_WORKFLOW', 'FEEDBACK', 'FORUMS', 'INSTRUCTOR',
  'LEARNER_CORE', 'LEARNER_ENGAGEMENT', 'LEARNER_PROGRESS',
  'NOTIFICATIONS', 'QUESTIONNAIRES', 'SCORM', 'SIMULATIONS', 'STUDIO'
];

// All 19 journeys referenced in registry
const ALL_JOURNEYS = [
  'journey-learner-enrollment',
  'journey-content-authoring',
  'journey-assessment-lifecycle',
  'journey-credential-issuance',
  'journey-scorm-playback',
  'journey-simulation-creation',
  'journey-forum-discussion',
  'journey-instructor-review',
  'journey-admin-reporting',
  'journey-learning-path',
  'journey-admin-user-org-management',
  'journey-cms-media-taxonomy',
  'journey-ai-content-creation',
  'journey-learner-engagement',
  'journey-platform-configuration',
  'journey-content-workflow',
  'journey-questionnaire-onboarding',
  'journey-auth-session',
  'journey-studio-import'
];

function fileExists(filePath) {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function fileWordCount(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return content.split(/\s+/).filter(w => w.length > 0).length;
  } catch {
    return 0;
  }
}

function scoreArchitecture() {
  const file = path.join(DOCS_ROOT, 'architecture', 'README.md');
  if (!fileExists(file)) return { score: 0, detail: 'Missing architecture/README.md' };
  
  const content = fs.readFileSync(file, 'utf-8');
  let score = 20; // base for existing
  
  if (content.includes('System Diagram') || content.includes('diagram')) score += 20;
  if (content.includes('Dependency') || content.includes('dependency')) score += 15;
  if (content.includes('Data Flow') || content.includes('data flow')) score += 15;
  if (content.includes('Security') || content.includes('security')) score += 10;

  // Bonus: cross-service integration doc
  const integrations = path.join(DOCS_ROOT, 'architecture', 'cross-service-integrations.md');
  if (fileExists(integrations)) score += 20;
  
  return { score: Math.min(score, 100), detail: `${fileWordCount(file)} words` + (fileExists(integrations) ? ', integrations ✓' : '') };
}

function scoreInfrastructure() {
  const file = path.join(DOCS_ROOT, 'infrastructure', 'README.md');
  if (!fileExists(file)) return { score: 0, detail: 'Missing infrastructure/README.md' };
  
  const content = fs.readFileSync(file, 'utf-8');
  let score = 15;
  
  if (content.includes('Docker') || content.includes('docker')) score += 15;
  if (content.includes('Nginx') || content.includes('nginx') || content.includes('proxy')) score += 10;
  if (content.includes('Environment') || content.includes('environment')) score += 10;
  if (content.includes('Build') || content.includes('build')) score += 10;

  // Bonus: error catalog
  const errorCatalog = path.join(DOCS_ROOT, 'infrastructure', 'error-catalog.md');
  if (fileExists(errorCatalog)) score += 20;

  // Bonus: CI/CD pipeline doc
  const cicd = path.join(DOCS_ROOT, 'infrastructure', 'ci-cd-pipeline.md');
  if (fileExists(cicd)) score += 20;
  
  return { score: Math.min(score, 100), detail: `${fileWordCount(file)} words` + (fileExists(errorCatalog) ? ', errors ✓' : '') + (fileExists(cicd) ? ', CI/CD ✓' : '') };
}

function scoreServices() {
  const documented = [];
  const missing = [];
  
  for (const mod of ALL_MODULES) {
    const file = path.join(DOCS_ROOT, 'services', mod, 'README.md');
    if (fileExists(file)) {
      documented.push(mod);
    } else {
      missing.push(mod);
    }
  }
  
  let coverage = (documented.length / ALL_MODULES.length) * 80;

  // Bonus: API registry
  const registry = path.join(DOCS_ROOT, 'services', 'API_REGISTRY.md');
  if (fileExists(registry)) coverage += 20;

  return {
    score: Math.min(Math.round(coverage), 100),
    detail: `${documented.length}/${ALL_MODULES.length} modules documented` + (fileExists(registry) ? ', API registry ✓' : ''),
    documented,
    missing
  };
}

function scoreDatabases() {
  const file = path.join(DOCS_ROOT, 'databases', 'README.md');
  if (!fileExists(file)) return { score: 0, detail: 'Missing databases/README.md' };
  
  const content = fs.readFileSync(file, 'utf-8');
  let score = 30; // base for existing
  
  // Count table entries (lines starting with | that contain table names)
  const tableLines = content.split('\n').filter(l => l.match(/^\|\s*`?\w+`?\s*\|/));
  if (tableLines.length > 50) score += 30;
  else if (tableLines.length > 20) score += 20;
  else if (tableLines.length > 0) score += 10;
  
  // Check for domain grouping
  if (content.includes('###')) score += 20;
  
  // Check for migration history
  if (content.includes('Migration') || content.includes('migration')) score += 20;
  
  return { score: Math.min(score, 100), detail: `${fileWordCount(file)} words, ~${tableLines.length} tables listed` };
}

function scoreUI() {
  let score = 0;
  let detail = [];
  
  const uiReadme = path.join(DOCS_ROOT, 'ui', 'README.md');
  if (fileExists(uiReadme)) {
    score += 30;
    detail.push('Console overview ✓');
  }
  
  const learnerRoutes = path.join(DOCS_ROOT, 'ui', 'routes', 'learner.md');
  if (fileExists(learnerRoutes)) {
    score += 35;
    detail.push('Learner routes ✓');
  }
  
  const adminRoutes = path.join(DOCS_ROOT, 'ui', 'routes', 'admin-cms-instructor.md');
  if (fileExists(adminRoutes)) {
    score += 35;
    detail.push('Admin/CMS/Instructor routes ✓');
  }
  
  return { score, detail: detail.join(', ') };
}

function scoreJourneys() {
  const documented = [];
  const missing = [];
  
  // Check journey registry
  const registry = path.join(DOCS_ROOT, 'journeys', 'README.md');
  let registryExists = fileExists(registry);
  
  for (const j of ALL_JOURNEYS) {
    const file = path.join(DOCS_ROOT, 'journeys', `${j}.md`);
    if (fileExists(file)) {
      documented.push(j);
    } else {
      missing.push(j);
    }
  }
  
  let score = registryExists ? 20 : 0; // registry base
  score += (documented.length / ALL_JOURNEYS.length) * 80;
  
  return {
    score: Math.round(score),
    detail: `Registry: ${registryExists ? '✓' : '✗'}, ${documented.length}/${ALL_JOURNEYS.length} journeys documented`,
    documented,
    missing
  };
}

function getConfidenceLevel(score) {
  if (score >= 90) return '🟢 Production-ready — AI can implement features autonomously';
  if (score >= 75) return '🟢 High confidence — AI needs minimal human guidance';
  if (score >= 50) return '🟡 Moderate — AI can handle simple changes, complex ones need guidance';
  if (score >= 25) return '🟠 Low — Significant gaps, AI needs heavy human input';
  return '🔴 Insufficient — Knowledge base needs major work';
}

// === Main ===
console.log('═══════════════════════════════════════════════════');
console.log('  LearnHub AIDLC — Knowledge Base Confidence Score');
console.log('═══════════════════════════════════════════════════\n');

const weights = {
  architecture: 15,
  infrastructure: 10,
  services: 25,
  databases: 20,
  ui: 15,
  journeys: 15
};

const results = {
  architecture: scoreArchitecture(),
  infrastructure: scoreInfrastructure(),
  services: scoreServices(),
  databases: scoreDatabases(),
  ui: scoreUI(),
  journeys: scoreJourneys()
};

let weightedTotal = 0;

console.log('Domain Scores:');
console.log('─────────────────────────────────────────────────');

for (const [domain, weight] of Object.entries(weights)) {
  const r = results[domain];
  const weighted = (r.score * weight) / 100;
  weightedTotal += weighted;
  
  const bar = '█'.repeat(Math.round(r.score / 5)) + '░'.repeat(20 - Math.round(r.score / 5));
  console.log(`  ${domain.padEnd(16)} ${bar} ${String(r.score).padStart(3)}%  (weight: ${weight}%)  ${r.detail}`);
}

console.log('─────────────────────────────────────────────────');
console.log(`\n  OVERALL CONFIDENCE: ${Math.round(weightedTotal)}%`);
console.log(`  ${getConfidenceLevel(Math.round(weightedTotal))}\n`);

// Detail: missing services
if (results.services.missing && results.services.missing.length > 0) {
  console.log('Missing Service Docs:');
  results.services.missing.forEach(m => console.log(`  ⬜ services/${m}/README.md`));
  console.log();
}

// Detail: missing journeys
if (results.journeys.missing && results.journeys.missing.length > 0) {
  console.log('Missing Journey Docs:');
  results.journeys.missing.forEach(j => console.log(`  ⬜ journeys/${j}.md`));
  console.log();
}

// Summary
const totalFiles = fs.readdirSync(DOCS_ROOT, { recursive: true })
  .filter(f => f.endsWith('.md')).length;
console.log(`Total knowledge base files: ${totalFiles}`);
console.log(`Generated: ${new Date().toISOString().split('T')[0]}`);
