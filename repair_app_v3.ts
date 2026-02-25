import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
let lines = content.split('\n');

// index 1058 is line 1059 ("</td>")
// We replace from 1060 (index 1059) to 1072 (index 1071)
lines.splice(1059, 13,
    '                                </tr>',
    '                              );',
    '                            })}',
    '                            {filteredLeads.length === 0 && !loading && (',
    '                              <tr>',
    '                                <td colSpan={fields.length + 4} className="p-10 text-center text-gray-400 italic">',
    '                                  Nenhum lead encontrado com os filtros atuais.',
    '                                </td>',
    '                              </tr>',
    '                            )}',
    '                          </tbody>',
    '                        </table>'
);

fs.writeFileSync(filePath, lines.join('\n'));
console.log('App.tsx repaired PERFECTLY V3.');
