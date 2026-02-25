import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
let lines = content.split('\n');

for (let i = 1040; i < 1110; i++) {
    console.log(`${i + 1}: ${JSON.stringify(lines[i])}`);
}
