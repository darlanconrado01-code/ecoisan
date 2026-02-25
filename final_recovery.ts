import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

// Replace everything from 1061 (index 1060) to 1075 (index 1074)
lines.splice(1060, 15,
    '                                );',
    '                              })}',
    '                              {filteredLeads.length === 0 && !loading && (',
    '                                <tr>',
    '                                  <td colSpan={fields.length + 4} className="p-10 text-center text-gray-400 italic">',
    '                                    Nenhum lead encontrado com os filtros atuais.',
    '                                  </td>',
    '                                </tr>',
    '                              )}',
    '                            </tbody>',
    '                          </table>',
    '                        </div>',
    '                      </motion.div>',
    '                    )}',
    '                  </AnimatePresence>'
);

fs.writeFileSync(filePath, lines.join('\n'));
console.log('App.tsx final recovery executed.');
