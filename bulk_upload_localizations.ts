import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const keysDir = './firebase_keys';
const files = fs.readdirSync(keysDir);

for (const file of files) {
  if (file.includes('firebase-key.json')) {
    const filePath = path.join(keysDir, file);
    
    // Extract scheme name from filename (e.g. "adaptcharge-firebase-key.json" -> "adaptcharge")
    const scheme = file.replace(/-firebase-key\.json$/, '').replace(/_firebase-key\.json$/, '');

    console.log(`\n======================================================`);
    console.log(`Uploading localizations for scheme: ${scheme}`);
    console.log(`======================================================\n`);

    try {
      execSync(`npx ts-node upload_local.ts`, {
        stdio: 'inherit',
        env: { ...process.env, PATHS: filePath, SCHEME: scheme }
      });
    } catch (e) {
      console.error(`❌ Error uploading localizations for ${scheme}`);
    }
  }
}