import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
let content = fs.readFileSync(filePath, 'utf-8');

// Use a more robust regex to find the mess and replace it
const messySection = /<\/div>\s*<\/td>\s*<\/td>\s*<\/tr>\s*;\s*\}\)/;
const cleanSection = '</div>\n                                  </td>\n                                </tr>\n                              );\n                            })}';

if (content.match(messySection)) {
    content = content.replace(messySection, cleanSection);
    fs.writeFileSync(filePath, content);
    console.log('Regex patch success!');
} else {
    console.log('Messy section not found, trying fallback...');
    // Fallback: look for the double td
    content = content.replace(/<\/td>\s*<\/td>/g, '</td>');
    fs.writeFileSync(filePath, content);
}
