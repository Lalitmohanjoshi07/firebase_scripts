const fs = require('fs');
const path = require('path');

const dir = './localizations';

function walkDir(d) {
  let results = [];
  const list = fs.readdirSync(d);
  list.forEach(file => {
    file = path.join(d, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walkDir(file));
    } else {
      if (file.endsWith('.json')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walkDir(dir);

let missingTranslations = [];

for (const file of files) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  let modified = false;

  // 1. charging_progress.charging
  if (!data.charging_progress) {
    data.charging_progress = {};
  }
  if (!data.charging_progress.charging) {
    // If it exists in common, use it as it's localized. Otherwise fallback
    if (data.common && data.common.charging) {
      data.charging_progress.charging = data.common.charging;
    } else {
      data.charging_progress.charging = "Charging";
      missingTranslations.push(`${file} -> charging_progress.charging`);
    }
    modified = true;
  }

  // 2. login.log_in_msg
  if (!data.login) {
    data.login = {};
  }
  
  // Special case for en.json to use the smart quote if it exists as straight quote
  if (file.endsWith('/en.json') || file.endsWith('\\en.json')) {
    if (data.login.log_in_msg !== "We’ll send you a code - It keeps your account secure.") {
       data.login.log_in_msg = "We’ll send you a code - It keeps your account secure.";
       modified = true;
    }
  } else if (!data.login.log_in_msg) {
    // Try to get from base locale
    const basename = path.basename(file);
    const baseLocaleName = basename.split('_')[0] + '.json';
    const basePath = path.join(path.dirname(file), baseLocaleName);
    
    let baseMsg = null;
    if (fs.existsSync(basePath)) {
        const baseData = JSON.parse(fs.readFileSync(basePath, 'utf8'));
        if (baseData.login && baseData.login.log_in_msg) {
            baseMsg = baseData.login.log_in_msg;
        }
    }
    
    if (baseMsg) {
        data.login.log_in_msg = baseMsg;
    } else {
        data.login.log_in_msg = "We’ll send you a code - It keeps your account secure.";
        missingTranslations.push(`${file} -> login.log_in_msg`);
    }
    modified = true;
  }

  if (modified) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  }
}

console.log("Missing exact translations (used fallback or base):");
console.log(missingTranslations.join('\n'));
