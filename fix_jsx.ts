import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
let lines = content.split('\n');

// Find the map end again
// Line 1061 should be )
// Line 1062 should be }
// NO SEMICOLONS inside JSX expression curly braces
const trEndIndex = lines.findIndex(l => l.includes('</tr>') && l.includes('1060')); // Use index or context
// Let's just use the current known state from Line 1060 index
lines[1061] = '                                )';
lines[1062] = '                              })}';

fs.writeFileSync(filePath, lines.join('\n'));
console.log('Semicolon removed from JSX expression.');
