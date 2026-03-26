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

  // Bonus: quality gates doc
  const qualityGates = path.join(DOCS_ROOT, 'infrastructure', 'quality-gates.md');
  if (fileExists(qualityGates)) score += 15;
  
  return { score: Math.min(score, 100), detail: `${fileWordCount(file)} words` + (fileExists(errorCatalog) ? ', errors ✓' : '') + (fileExists(cicd) ? ', CI/CD ✓' : '') + (fileExists(qualityGates) ? ', quality-gates ✓' : '') };
}

function scoreServices() {
  const documented = [];
  const missing = [];
  const SERVICE_SUBDIRS = ['api', 'architecture', 'screens', 'deployment'];
  let subdirCount = 0;
  let subdirTotal = 0;
  
  for (const mod of ALL_MODULES) {
    const file = path.join(DOCS_ROOT, 'services', mod, 'README.md');
    if (fileExists(file)) {
      documented.push(mod);
    } else {
      missing.push(mod);
    }
    // Check subdirectory structure
    for (const sub of SERVICE_SUBDIRS) {
      subdirTotal++;
      if (fileExists(path.join(DOCS_ROOT, 'services', mod, sub, 'README.md'))) {
        subdirCount++;
      }
    }
  }
  
  // 50% for top-level READMEs, 30% for subdirs, 20% for API registry
  let score = (documented.length / ALL_MODULES.length) * 50;
  score += (subdirCount / subdirTotal) * 30;

  // Bonus: API registry
  const registry = path.join(DOCS_ROOT, 'services', 'API_REGISTRY.md');
  if (fileExists(registry)) score += 20;

  return {
    score: Math.min(Math.round(score), 100),
    detail: `${documented.length}/${ALL_MODULES.length} modules, ${subdirCount}/${subdirTotal} subdirs` + (fileExists(registry) ? ', API registry ✓' : ''),
    documented,
    missing
  };
}

function scoreDatabases() {
  const file = path.join(DOCS_ROOT, 'databases', 'README.md');
  if (!fileExists(file)) return { score: 0, detail: 'Missing databases/README.md' };
  
  const content = fs.readFileSync(file, 'utf-8');
  let score = 20; // base for existing
  
  // Count table entries (lines starting with | that contain table names)
  const tableLines = content.split('\n').filter(l => l.match(/^\|\s*`?\w+`?\s*\|/));
  if (tableLines.length > 50) score += 20;
  else if (tableLines.length > 20) score += 15;
  else if (tableLines.length > 0) score += 5;
  
  // Check for domain grouping
  if (content.includes('###')) score += 10;
  
  // Check for migration history
  if (content.includes('Migration') || content.includes('migration')) score += 10;

  // Check for per-domain schema docs in postgresql/schemas/learnhub/
  const schemaDir = path.join(DOCS_ROOT, 'databases', 'postgresql', 'schemas', 'learnhub');
  const SCHEMA_DOMAINS = [
    'core-lms', 'cms-content', 'cms-assessments', 'cms-taxonomy',
    'credentials', 'org-hierarchy', 'simulations', 'learner-engagement',
    'scorm', 'feedback', 'cms-rbac', 'system'
  ];
  let schemaCount = 0;
  for (const domain of SCHEMA_DOMAINS) {
    if (fileExists(path.join(schemaDir, `${domain}.md`))) schemaCount++;
  }
  // Schema index README
  if (fileExists(path.join(schemaDir, 'README.md'))) score += 10;
  // Per-domain schema docs worth 30%
  score += (schemaCount / SCHEMA_DOMAINS.length) * 30;
  
  return {
    score: Math.min(Math.round(score), 100),
    detail: `${fileWordCount(file)} words, ~${tableLines.length} tables, ${schemaCount}/${SCHEMA_DOMAINS.length} schema docs`
  };
}

function scoreUI() {
  let score = 0;
  let detail = [];
  
  const uiReadme = path.join(DOCS_ROOT, 'ui', 'README.md');
  if (fileExists(uiReadme)) {
    score += 20;
    detail.push('Console overview ✓');
  }
  
  // Legacy route files (still valid)
  const learnerRoutes = path.join(DOCS_ROOT, 'ui', 'routes', 'learner.md');
  if (fileExists(learnerRoutes)) {
    score += 10;
    detail.push('Learner routes ✓');
  }
  
  const adminRoutes = path.join(DOCS_ROOT, 'ui', 'routes', 'admin-cms-instructor.md');
  if (fileExists(adminRoutes)) {
    score += 10;
    detail.push('Admin/CMS/Instructor routes ✓');
  }

  // Per-console screen docs (prescribed structure)
  const CONSOLES = ['learner', 'admin', 'cms', 'instructor'];
  let screenCount = 0;
  let screenshotCount = 0;
  for (const console of CONSOLES) {
    if (fileExists(path.join(DOCS_ROOT, 'ui', 'screens', console, 'README.md'))) screenCount++;
    if (fileExists(path.join(DOCS_ROOT, 'ui', 'screenshots', console, 'README.md'))) screenshotCount++;
  }
  // Screen docs worth 40%
  score += (screenCount / CONSOLES.length) * 40;
  if (screenCount > 0) detail.push(`${screenCount}/${CONSOLES.length} screen docs`);
  // Screenshot placeholders worth 20%
  score += (screenshotCount / CONSOLES.length) * 20;
  if (screenshotCount > 0) detail.push(`${screenshotCount}/${CONSOLES.length} screenshot dirs`);
  
  return { score: Math.round(score), detail: detail.join(', ') };
}

function scoreJourneys() {
  const documented = [];
  const missing = [];
  
  // Check journey registry
  const registry = path.join(DOCS_ROOT, 'journeys', 'README.md');
  let registryExists = fileExists(registry);
  
  // Check journey backlog
  const backlog = path.join(DOCS_ROOT, 'journeys', 'JOURNEY-BACKLOG.md');
  let backlogExists = fileExists(backlog);
  
  for (const j of ALL_JOURNEYS) {
    const file = path.join(DOCS_ROOT, 'journeys', `${j}.md`);
    if (fileExists(file)) {
      documented.push(j);
    } else {
      missing.push(j);
    }
  }
  
  let score = registryExists ? 15 : 0; // registry base
  score += backlogExists ? 10 : 0; // backlog bonus
  score += (documented.length / ALL_JOURNEYS.length) * 75;
  
  return {
    score: Math.round(score),
    detail: `Registry: ${registryExists ? '✓' : '✗'}, Backlog: ${backlogExists ? '✓' : '✗'}, ${documented.length}/${ALL_JOURNEYS.length} journeys documented`,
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
