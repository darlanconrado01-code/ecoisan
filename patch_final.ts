import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
let content = fs.readFileSync(filePath, 'utf-8');

// Fix the map closing and the following conditional
const lines = content.split('\n');
// Line 1062 is currently: })
// Line 1063 starts: <tr>
lines[1062] = '                            })}';
// Ensure the next part has the correct formatting
fs.writeFileSync(filePath, lines.join('\n'));
console.log('Final patch applied');
