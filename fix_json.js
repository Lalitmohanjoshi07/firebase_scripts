const fs = require('fs');

const data = JSON.parse(fs.readFileSync('./upload_local.json', 'utf-8'));

// Mappings from old (wrong) key -> new (correct filename) key
const mappings = {
    "camev": "cam-ev",
    "astrocharge": "astroenergy",
    "cve": "cve-angola",
    "novapower": "nova-charge",
    "urban": "urbanenergy",
    "sunmobility": "sun-mobility",
    "fercheenergy": "ferche-energy",
    "onaelectric": "ona-electric",
    "lawesgo": "lawesgo-charge",
    "opedenergy": "oped-energy",
    "ollemenergy": "ollem",
    "spim": "spim-energies",
    "djt": "djt-ev"
};

const newData = {};

for (const key in data) {
    let newKey = mappings[key] || key;
    newData[newKey] = data[key];
    // update the inner scheme to match
    newData[newKey].scheme = newKey;
}

fs.writeFileSync('./upload_local.json', JSON.stringify(newData, null, 4));
console.log("Fixed upload_local.json");
