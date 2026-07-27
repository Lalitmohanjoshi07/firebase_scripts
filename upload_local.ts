import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

// Initialize Firebase Admin
// Replace with the correct relative path to your service account key if different
const SERVICE_ACCOUNT_KEY_PATH =  process.env.PATHS!;

const serviceAccount = require(path.resolve(SERVICE_ACCOUNT_KEY_PATH));

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();

const LOCALIZATIONS_DIR = './localizations';
const COLLECTION_NAME = 'localizations'; // You can change this if your collection is named differently (e.g., 'localizations')
const TotalLocal = ["en","es","de","fr","it","hu","cs","pt","hy","bg","ar","he","is","mk","ne"]

async function uploadLocalizations() {
    try {
        const files = fs.readdirSync(LOCALIZATIONS_DIR);

        for (const file of files) {
            if (file.endsWith('.json')) {
                const filePath = path.join(LOCALIZATIONS_DIR, file);
                const rawData = fs.readFileSync(filePath, 'utf-8');
                const data = JSON.parse(rawData);

                // Extract language code from filename (e.g., 'en' from 'en.json')
                const langCode = path.parse(file).name;

                console.log(`Uploading ${langCode} translations...`);

                const docRef = db.collection(COLLECTION_NAME).doc(langCode);
                await docRef.set(data, { merge: true });

                console.log(`✅ Successfully uploaded ${langCode} translations.`);
            }
        }

        console.log('🎉 All localizations uploaded successfully.');
    } catch (error) {
        console.error('❌ Error uploading localizations:', error);
    }
}

async function uploadLocalizationsV2(locales: string[], country_code: string, flavor: string) {
    try {

        for (const local of locales) {
            const filePath1 = path.join(LOCALIZATIONS_DIR, `${local}.json`);
            const rawData1 = fs.readFileSync(filePath1, 'utf-8');

            let rawData2: string = "{}"
            let rawData3: string = "{}"
            try {
                const filePath2 = path.join(LOCALIZATIONS_DIR, `${local}_${country_code}.json`);
                if (fs.existsSync(filePath2)) {
                    rawData2 = fs.readFileSync(filePath2, 'utf-8');
                }
            } catch (e) {
                // Ignore missing file
            }
            try {
                const filePath3 = path.join(LOCALIZATIONS_DIR, `flavor/${flavor}/${local}_${country_code}.json`);
                if (fs.existsSync(filePath3)) {
                    rawData3 = fs.readFileSync(filePath3, 'utf-8');
                }
            } catch (e) {
                // Ignore missing file
            }
            const data1 = JSON.parse(rawData1);
            const data2 = JSON.parse(rawData2);
            const data3 = JSON.parse(rawData3);

            // Extract language code from filename (e.g., 'en' from 'en.json')
            const langCode = local;

            console.log(`Uploading ${langCode} translations...`);

            const docRef = db.collection(COLLECTION_NAME).doc(langCode);
            const intermediateData = deepMerge(data1, data2);
            const data = deepMerge(intermediateData, data3);
            await docRef.set(data , { merge: true });

            console.log(`✅ Successfully uploaded ${langCode} translations.`);
        }

        console.log('🎉 All localizations uploaded successfully.');
    } catch (error) {
        console.error('❌ Error uploading localizations:', error);
    }
}
function deepMerge(
    obj1: Record<string, any>,
    obj2: Record<string, any>
): Record<string, any> {
    const result = { ...obj1 };

    for (const key in obj2) {
        if (
            obj2[key] &&
            typeof obj2[key] === "object" &&
            !Array.isArray(obj2[key]) &&
            key in result &&
            typeof result[key] === "object" &&
            !Array.isArray(result[key])
        ) {
            result[key] = deepMerge(result[key], obj2[key]);
        } else {
            result[key] = obj2[key];
        }
    }

    return result;
}

const scheme = process.env.SCHEME;

if (scheme) {
    let uploadLocalConfig: any = {};
    try {
        uploadLocalConfig = JSON.parse(fs.readFileSync('./upload_local.json', 'utf-8'));
    } catch(e) {
        console.log("No upload_local.json found or invalid JSON format.");
    }

    let matchedConfig = uploadLocalConfig[scheme];
    
    // Fallback: try fuzzy matching (ignoring hyphens and case)
    if (!matchedConfig && Object.keys(uploadLocalConfig).length > 0) {
        const normalizedScheme = scheme.replace(/-/g, '').toLowerCase();
        for (const key of Object.keys(uploadLocalConfig)) {
            const normalizedKey = key.replace(/-/g, '').toLowerCase();
            const jsonSchemeProp = (uploadLocalConfig[key].scheme || "").replace(/-/g, '').toLowerCase();
            if (normalizedKey === normalizedScheme || (jsonSchemeProp && jsonSchemeProp === normalizedScheme)) {
                matchedConfig = uploadLocalConfig[key];
                console.log(`Fuzzy matched '${scheme}' to config key '${key}'`);
                break;
            }
        }
    }

    if (matchedConfig) {
        const languages = matchedConfig.languages || ["en"];
        const countryCode = matchedConfig.countryCode || "";
        
        console.log(`Using config for ${scheme}: uploadLocalizationsV2(${JSON.stringify(languages)}, "${countryCode}", "${scheme}")`);
        uploadLocalizationsV2(languages, countryCode, scheme);
    } else {
        console.log(`No configuration found for scheme: ${scheme} in upload_local.json.`);
    }
} else {
    // If run without SCHEME env, maybe just run default
    console.log("No SCHEME environment variable provided.");
}
