import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

const ternaryEndIndex = lines.findIndex((l, i) => l.includes(')}') && i > 1050 && i < 1060);
if (ternaryEndIndex !== -1) {
    console.log(`Found ternary end at index ${ternaryEndIndex}`);
    // ternaryEndIndex is 1054 (Line 1055)
    // We want to add </AnimatePresence> right after it.
    lines.splice(ternaryEndIndex + 1, 0, '                  </AnimatePresence>');

    fs.writeFileSync(filePath, lines.join('\n'));
    console.log('App.tsx AnimatePresence balanced.');
} else {
    console.log('Ternary end not found.');
}
