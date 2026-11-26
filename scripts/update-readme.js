#!/usr/bin/env node

/**
 * scripts/update-readme.js
 * Script de mise à jour automatique du README.md en fonction des dossiers,
 * des classes dérivées de Vehicle et des comportements de pilotage détectés.
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const README_PATH = path.join(ROOT_DIR, 'README.md');

const IGNORED_DIRS = new Set([
  '.git',
  '.gemini',
  'node_modules',
  'scripts',
  'docs',
  'brain',
  '.vscode',
  '.idea'
]);

const KNOWN_BEHAVIORS = [
  'seek',
  'flee',
  'pursue',
  'evade',
  'offsetPursuit',
  'arrive',
  'wander',
  'avoidObstacles',
  'obstacleAvoidance',
  'pathFollowing',
  'wallFollowing',
  'containment',
  'flowField',
  'collisionAvoidance',
  'separation',
  'cohesion',
  'align',
  'alignment',
  'flock',
  'leaderFollowing',
  'queueing',
  'queuing'
];

function scanProjects() {
  const entries = fs.readdirSync(ROOT_DIR, { withFileTypes: true });
  const projectDirs = entries
    .filter(dirent => dirent.isDirectory() && !IGNORED_DIRS.has(dirent.name) && !dirent.name.startsWith('.'))
    .map(dirent => dirent.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

  const modules = [];

  for (const dir of projectDirs) {
    const dirPath = path.join(ROOT_DIR, dir);
    const files = fs.readdirSync(dirPath);

    const hasIndexHtml = files.includes('index.html');
    const hasSketch = files.includes('sketch.js');
    const jsFiles = files.filter(f => f.endsWith('.js') && f !== 'sketch.js' && !f.includes('.min.'));

    if (!hasIndexHtml && !hasSketch && jsFiles.length === 0) {
      continue;
    }

    const classes = [];
    const behaviorsFound = new Set();
    let hasDebug = false;

    // Scan all JS files in module
    for (const file of files.filter(f => f.endsWith('.js'))) {
      const filePath = path.join(dirPath, file);
      const content = fs.readFileSync(filePath, 'utf-8');

      // Detect class definitions
      const classRegex = /class\s+([A-Za-z0-9_]+)(?:\s+extends\s+([A-Za-z0-9_]+))?/g;
      let match;
      while ((match = classRegex.exec(content)) !== null) {
        const className = match[1];
        const superClassName = match[2] || 'Object';
        classes.push({
          name: className,
          superClass: superClassName,
          file: file
        });
      }

      // Detect behaviors
      for (const behavior of KNOWN_BEHAVIORS) {
        const regex = new RegExp(`\\b${behavior}\\s*\\(`, 'i');
        if (regex.test(content)) {
          behaviorsFound.add(behavior.toLowerCase());
        }
      }

      if (content.includes('Vehicle.debug') || content.includes('debug')) {
        hasDebug = true;
      }
    }

    modules.push({
      dir,
      hasIndexHtml,
      hasSketch,
      classes,
      behaviors: Array.from(behaviorsFound).sort(),
      hasDebug,
      jsFilesCount: files.filter(f => f.endsWith('.js')).length
    });
  }

  return modules;
}

function generateDashboardMarkdown(modules) {
  const now = new Date();
  const dateStr = now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';

  let totalClasses = 0;
  const allBehaviors = new Set();

  for (const mod of modules) {
    totalClasses += mod.classes.length;
    for (const b of mod.behaviors) {
      allBehaviors.add(b);
    }
  }

  let table = `| Module / Démo | Fichiers & Classes | Comportements Détectés | Mode Debug |
| :--- | :--- | :--- | :---: |\n`;

  for (const mod of modules) {
    const classLinks = mod.classes.map(c => {
      const inheritance = c.superClass !== 'Object' ? ` *(hérite de \`${c.superClass}\`)*` : '';
      return `\`${c.name}\`${inheritance} ([${c.file}](${mod.dir}/${c.file}))`;
    }).join('<br>') || '*(Classes génériques)*';

    const behaviorsBadges = mod.behaviors.length > 0
      ? mod.behaviors.map(b => `\`${b}\``).join(', ')
      : '*(En cours)*';

    const debugBadge = mod.hasDebug ? '✅ Activé' : '⚪ Standard';

    table += `| **[${mod.dir}](./${mod.dir}/)**<br><sub>(${mod.jsFilesCount} scripts)</sub> | ${classLinks} | ${behaviorsBadges} | ${debugBadge} |\n`;
  }

  return `<!-- AUTO-GENERATED:PROJECT-DASHBOARD:START -->
*Dernière synchronisation automatique : ${dateStr}*

### 📊 Synthèse Globale du Projet
- **Nombre de modules / démos actifs** : ${modules.length}
- **Classes recensées** : ${totalClasses}
- **Comportements Reynolds identifiés** : ${allBehaviors.size} (${Array.from(allBehaviors).sort().join(', ')})

### 🗂️ État Détaillé des Développements
${table}
<!-- AUTO-GENERATED:PROJECT-DASHBOARD:END -->`;
}

function updateReadme() {
  if (!fs.existsSync(README_PATH)) {
    console.error(`Erreur: ${README_PATH} introuvable.`);
    process.exit(1);
  }

  const currentContent = fs.readFileSync(README_PATH, 'utf-8');
  const modules = scanProjects();
  const newDashboard = generateDashboardMarkdown(modules);

  const startMarker = '<!-- AUTO-GENERATED:PROJECT-DASHBOARD:START -->';
  const endMarker = '<!-- AUTO-GENERATED:PROJECT-DASHBOARD:END -->';

  let updatedContent;
  if (currentContent.includes(startMarker) && currentContent.includes(endMarker)) {
    const startIndex = currentContent.indexOf(startMarker);
    const endIndex = currentContent.indexOf(endMarker) + endMarker.length;
    updatedContent = currentContent.substring(0, startIndex) + newDashboard + currentContent.substring(endIndex);
  } else {
    // Append at the end or before a specific section
    updatedContent = currentContent + '\n\n' + newDashboard;
  }

  fs.writeFileSync(README_PATH, updatedContent, 'utf-8');
  console.log(`✅ README.md mis à jour avec succès (${modules.length} modules détectés) !`);
}

if (require.main === module) {
  updateReadme();
}

module.exports = { updateReadme, scanProjects };
