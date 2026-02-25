import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
let content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

// Clear the problematic area
// Line 1059: </td>
// Line 1060: </td>
// Line 1061: </tr>
// Line 1062: );
// Line 1063: })}
lines.splice(1059, 5,
    '                                  </td>',
    '                                </tr>',
    '                              );',
    '                            })'
);

fs.writeFileSync(filePath, lines.join('\n'));
console.log('File patched perfectly!');
