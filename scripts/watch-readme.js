#!/usr/bin/env node

/**
 * scripts/watch-readme.js
 * Surveille en temps réel le système de fichiers du projet et met à jour
 * automatiquement le README.md dès qu'un dossier ou fichier JS/HTML est créé ou modifié.
 */

const fs = require('fs');
const path = require('path');
const { updateReadme } = require('./update-readme');

const ROOT_DIR = path.resolve(__dirname, '..');

console.log('👀 Surveillance active du projet pour auto-mise à jour du README.md...');
console.log('Appuyez sur Ctrl+C pour arrêter.');

// Initial run
updateReadme();

let debounceTimer = null;

fs.watch(ROOT_DIR, { recursive: true }, (eventType, filename) => {
  if (!filename) return;

  // Ignore internal/hidden files
  if (
    filename.startsWith('.') ||
    filename.includes('node_modules') ||
    filename.includes('scripts') ||
    filename === 'README.md' ||
    filename.includes('.git')
  ) {
    return;
  }

  if (filename.endsWith('.js') || filename.endsWith('.html')) {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      console.log(`\n🔄 Modification détectée (${filename}) : mise à jour du README...`);
      try {
        updateReadme();
      } catch (err) {
        console.error('Erreur lors de la mise à jour:', err.message);
      }
    }, 400);
  }
});
