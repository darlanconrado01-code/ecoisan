import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
let lines = content.split('\n');

// Clear from 1060 (index 1059) to where table ends
// Currently:
// 1059: </td>
// 1060: </tr>
// 1061: );
// 1062: );
// 1063: })}
// 1064: {filteredLeads...
// 1071: </table>

// We want to replace from 1061 to 1070
lines.splice(1060, 11,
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
    '                          </tbody>'
);

fs.writeFileSync(filePath, lines.join('\n'));
console.log('App.tsx repaired perfectly V2.');
