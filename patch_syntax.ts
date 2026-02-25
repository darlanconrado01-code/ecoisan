import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
let content = fs.readFileSync(filePath, 'utf-8');

// Find the problematic section around line 1060
const lines = content.split('\n');
console.log('Old Line 1060:', JSON.stringify(lines[1059])); // 0-indexed
console.log('Old Line 1061:', JSON.stringify(lines[1060]));

// Fix: replace lines 1060 and 1061 with the correct closing
lines[1059] = '                                  </td>';
lines[1060] = '                                </tr>';
lines.splice(1061, 0, '                              );', '                            })}');

fs.writeFileSync(filePath, lines.join('\n'));
console.log('File patched successfully!');
