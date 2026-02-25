import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

const tbodyEndIndex = lines.findIndex(l => l.includes('</tbody>') && l.includes('divide-y'));
// Wait, my tbody line was 1050. Let's just find "</tbody>" around there.
const correctIndex = lines.findIndex((l, i) => l.includes('</tbody>') && i > 1040 && i < 1100);

if (correctIndex !== -1) {
    console.log(`Found tbody end at index ${correctIndex}`);
    lines.splice(correctIndex + 1, 5,
        '                          </table>',
        '                        </div>',
        '                      </div>',
        '                    </motion.div>',
        '                  )}'
    );

    fs.writeFileSync(filePath, lines.join('\n'));
    console.log('App.tsx structural balance restored V3.');
} else {
    console.log('Tbody end not found.');
}
