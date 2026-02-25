import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

// Find the table closing
const tableEndIndex = lines.findIndex(l => l.includes('</table>'));
if (tableEndIndex !== -1) {
    console.log(`Found table end at index ${tableEndIndex} (Line ${tableEndIndex + 1})`);

    // We expect:
    // </table>
    // </div>  <-- Missing or messed up
    // </motion.div>
    // )}
    // </AnimatePresence>

    // Let's replace the section after the table to be sure
    lines.splice(tableEndIndex + 1, 5,
        '                          </div>',
        '                        </motion.div>',
        '                      )}',
        '                    </AnimatePresence>'
    );

    fs.writeFileSync(filePath, lines.join('\n'));
    console.log('App.tsx structural dive fixed.');
} else {
    console.log('Could not find table end tag.');
}
