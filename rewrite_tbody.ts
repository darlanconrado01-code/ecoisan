import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

const newBody = [
    '                          <tbody className="divide-y divide-gray-50 text-sm">',
    '                            {filteredLeads.map(lead => {',
    '                              if (!lead) return null;',
    '                              return (',
    '                                <tr',
    '                                  key={lead.id}',
    '                                  className={`group hover:bg-gray-50/50 transition-all data-row ${selectedIds.includes(lead.id) ? "bg-blue-50/30" : ""}`}',
    '                                >',
    '                                  <td className="p-5">',
    '                                    <input',
    '                                      type="checkbox"',
    '                                      checked={selectedIds.includes(lead.id)}',
    '                                      onChange={() => toggleSelectLead(lead.id)}',
    '                                      className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"',
    '                                    />',
    '                                  </td>',
    '                                  <td className="p-5">',
    '                                    <div className="font-bold text-gray-800">{lead.name}</div>',
    '                                    <div className="text-[11px] text-gray-400 font-mono">{lead.email}</div>',
    '                                  </td>',
    '                                  <td className="p-5">',
    '                                    <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase ${lead.status === "Novo" ? "bg-blue-100 text-blue-600" : lead.status === "Em Contato" ? "bg-orange-100 text-orange-600" : "bg-green-100 text-green-600"}`}>\n                                      {lead.status}\n                                    </span>',
    '                                  </td>',
    '                                  {fields.map(field => (',
    '                                    <td key={field.id} className="p-5">',
    '                                      {field?.key && lead[field.key] ? (',
    '                                        <span className="bg-gray-100 text-[10px] px-2 py-0.5 rounded border border-gray-200 text-gray-600 font-medium whitespace-nowrap">',
    '                                          {lead[field.key]}',
    '                                        </span>',
    '                                      ) : (',
    '                                        <span className="text-gray-300 italic text-xs">-</span>',
    '                                      )}',
    '                                    </td>',
    '                                  ))}',
    '                                  <td className="p-5 text-right">',
    '                                    <div className="flex justify-end gap-2">',
    '                                      <button type="button" onClick={() => editLead(lead)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-all" title="Editar"><Edit2 className="w-4 h-4" /></button>',
    '                                      <button type="button" onClick={() => deleteLead(lead.id)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all" title="Excluir"><Trash2 className="w-4 h-4" /></button>',
    '                                    </div>',
    '                                  </td>',
    '                                </tr>',
    '                              );',
    '                            })}',
    '                            {filteredLeads.length === 0 && !loading && (',
    '                              <tr><td colSpan={fields.length + 4} className="p-10 text-center text-gray-400 italic">Nenhum lead encontrado com os filtros atuais.</td></tr>',
    '                            )}',
    '                          </tbody>'
];

lines.splice(1001, 69, ...newBody);

fs.writeFileSync(filePath, lines.join('\n'));
console.log('App.tsx tbody complete clean rewrite V2.');
