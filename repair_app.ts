import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

// The mess is exactly here based on previous view_file:
// 1061:                               );
// 1062:                             })
// 1063:                             })}
// 1064:                                       <td colSpan={fields.length + 4} className="p-10 text-center text-gray-400 italic">
// 1065:                                         Nenhum lead encontrado com os filtros atuais.
// 1066:                                       </td>
// 1067:                                     </tr>
// 1068:                                   )}
// 1069:                                 </tbody>

// Correcting from line 1061 (index 1060):
lines.splice(1061, 8,
    '                              );',
    '                            })}',
    '                            {filteredLeads.length === 0 && !loading && (',
    '                              <tr>',
    '                                <td colSpan={fields.length + 4} className="p-10 text-center text-gray-400 italic">',
    '                                  Nenhum lead encontrado com os filtros atuais.',
    '                                </td>',
    '                              </tr>',
    '                            )}'
);

fs.writeFileSync(filePath, lines.join('\n'));
console.log('App.tsx repaired successfully via indexed splice.');
