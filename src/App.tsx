import React, { useState, useEffect } from 'react';
import {
  Users,
  Settings2,
  Plus,
  Trash2,
  Edit2,
  XCircle,
  CheckCircle2,
  ChevronRight,
  Search,
  Filter,
  Upload,
  Download,
  FileText,
  Send,
  BarChart3,
  Calendar,
  Clock,
  ExternalLink,
  Database,
  Lock,
  Mail,
  LogOut,
  Target,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend
} from 'recharts';
import Papa from 'papaparse';
import { FieldDefinition, Lead, Campaign, CampaignResult, MetaCampaign, MetaInsight, MetaCreative } from './types';
import { supabase } from './supabase';
import { Session } from '@supabase/supabase-js';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  const [activeTab, setActiveTab] = useState<'dashboard' | 'contacts' | 'custom-fields' | 'campaigns' | 'ads' | 'settings'>('dashboard');
  const [contactsView, setContactsView] = useState<'list' | 'form'>('list');
  const [campaignsView, setCampaignsView] = useState<'list' | 'create' | 'report'>('list');
  const [fields, setFields] = useState<FieldDefinition[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<(Campaign & { results: CampaignResult[] }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({
    status: ''
  });
  const [dashboardTimeFilter, setDashboardTimeFilter] = useState<'today' | 'yesterday' | 'last-week' | 'total' | 'custom'>('today');
  const [dashboardCustomRange, setDashboardCustomRange] = useState({ start: '', end: '' });

  // Meta Ads State
  const [metaCampaigns, setMetaCampaigns] = useState<MetaCampaign[]>([]);
  const [metaInsights, setMetaInsights] = useState<MetaInsight[]>([]);
  const [metaCreatives, setMetaCreatives] = useState<MetaCreative[]>([]);
  const [isUpdatingAds, setIsUpdatingAds] = useState(false);
  const [expandedCampaign, setExpandedCampaign] = useState<string | null>(null);
  const [expandedAdSet, setExpandedAdSet] = useState<string | null>(null);

  // New Ads Filters State
  const [adsDateRange, setAdsDateRange] = useState<'today' | 'yesterday' | 'last7' | 'last30' | 'month' | 'custom'>('last7');
  const [adsCustomRange, setAdsCustomRange] = useState({ start: '', end: '' });
  const [adsStatusFilter, setAdsStatusFilter] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ACTIVE');
  const [adsSpendFilter, setAdsSpendFilter] = useState<'ALL' | 'WITH_SPEND' | 'NO_SPEND'>('ALL');
  const [adsSearchTerm, setAdsSearchTerm] = useState('');

  // Settings State
  const [settings, setSettings] = useState<{ auth_bearer: string; n8n_webhooks: any[] }>({
    auth_bearer: '',
    n8n_webhooks: []
  });

  // Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Import State
  const [showImportModal, setShowImportModal] = useState(false);
  const [importRows, setImportRows] = useState<any[]>([]);
  const [importHeaders, setImportHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});

  // Campaign External Flow
  const [campaignPasteText, setCampaignPasteText] = useState('');
  const [mappingMode, setMappingMode] = useState(false);
  const [externalSaveToCRM, setExternalSaveToCRM] = useState(false);

  const filteredLeads = leads.filter(lead => {
    // Search term matching
    const searchMatch =
      (lead.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (lead.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      fields.some(f => String(lead[f.key] || '').toLowerCase().includes(searchTerm.toLowerCase()));

    // Filter matching
    const filterMatch = Object.entries(activeFilters || {}).every(([key, value]) => {
      if (!value) return true;
      const leadVal = String(lead[key] || '').toLowerCase();
      const filterVal = String(value).toLowerCase();
      if (key === 'status') return String(lead.status).toLowerCase() === String(value).toLowerCase();
      return leadVal.includes(filterVal);
    });

    return searchMatch && filterMatch;
  });

  // Lead Form State
  const [leadForm, setLeadForm] = useState({
    id: null as string | null,
    name: '',
    email: '',
    status: 'Novo',
    custom_fields: {} as Record<string, any>
  });

  // Field Form State
  const [fieldForm, setFieldForm] = useState({
    id: null as string | null,
    label: '',
    type: 'text',
    options: ''
  });

  // Campaign Creation State
  const [campaignStep, setCampaignStep] = useState<'setup' | 'audience' | 'message'>('setup');
  const [audienceFilters, setAudienceFilters] = useState<Record<string, string>>({});
  const [campaignSearchTerm, setCampaignSearchTerm] = useState('');
  const [externalTags, setExternalTags] = useState<{ id: string, name: string }[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    type: 'internal' as 'internal' | 'external',
    contacts: [] as { name: string, email: string, [key: string]: any }[],
    webhookUrl: 'https://n8nisan.ecossistemad3.com.br/webhook/be26adfe-b0ee-451c-a103-5e0dd2eb2a4d',
    message: ''
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      fetchData();
    }
  }, [session]);

  useEffect(() => {
    if (activeTab === 'ads' && metaCampaigns.length === 0) {
      fetchData();
    }
    if (activeTab === 'campaigns') {
      fetchExternalTags();
    }
  }, [activeTab]);

  const fetchExternalTags = async () => {
    try {
      const res = await fetch('/api/external/tags');
      const data = await res.json();
      if (res.ok) {
        // A API retorna { tags: [...] } ou as tags direto, dependendo da estrutura do CentralizeZap
        // Pelo curl parece ser um array de objetos com name e id
        setExternalTags(data.tags || data || []);
      }
    } catch (error) {
      console.error("Erro ao buscar tags:", error);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password: authPassword,
        });
        if (error) throw error;
      } else {
        // Usar a nossa rota de bridge para confirmar automaticamente
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: authEmail, password: authPassword })
        });

        let data;
        try {
          const text = await res.text();
          if (!text) throw new Error("Resposta vazia do servidor");
          data = JSON.parse(text);
        } catch (e) {
          throw new Error(`O servidor retornou um formato inválido: ${res.status}`);
        }

        if (!res.ok) throw new Error(data.error || 'Erro no cadastro');

        // Se cadastrou com sucesso, faz o login automático
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password: authPassword,
        });
        if (loginError) throw loginError;

        alert('Conta criada e confirmada com sucesso!');
      }
    } catch (error: any) {
      alert(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [fieldsRes, leadsRes, campaignsRes, settingsRes, metaCampaignsRes, metaInsightsRes, metaCreativesRes] = await Promise.all([
        fetch('/api/fields').catch(() => null),
        fetch('/api/leads').catch(() => null),
        fetch('/api/campaigns').catch(() => null),
        fetch('/api/settings').catch(() => null),
        fetch('/api/meta/campaigns').catch(() => null),
        fetch('/api/meta/insights').catch(() => null),
        fetch('/api/meta/creatives').catch(() => null)
      ]);

      if (fieldsRes?.ok) {
        const data = await fieldsRes.json();
        setFields(data);
      }
      if (leadsRes?.ok) {
        const data = await leadsRes.json();
        setLeads(data);
      }
      if (campaignsRes?.ok) {
        const data = await campaignsRes.json();
        setCampaigns(data);
      }
      if (settingsRes?.ok) {
        const data = await settingsRes.json();
        setSettings(data);
      }
      if (metaCampaignsRes?.ok) {
        const data = await metaCampaignsRes.json();
        setMetaCampaigns(data);
      }
      if (metaInsightsRes?.ok) {
        const data = await metaInsightsRes.json();
        setMetaInsights(data);
      }
      if (metaCreativesRes?.ok) {
        const data = await metaCreativesRes.json();
        setMetaCreatives(data);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCampaignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = campaignForm.name || `Campanha ${new Date().toLocaleString('pt-BR')}`;

    setLoading(true);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          type: campaignForm.type,
          total_contacts: campaignForm.contacts.length
        })
      });

      if (res.ok) {
        const { id } = await res.json();

        // Enviar para o n8n
        let results = [];
        try {
          const n8nRes = await fetch(campaignForm.webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              campaign_id: id,
              campaign_name: name,
              message: campaignForm.message,
              contacts: campaignForm.contacts,
              tag_ids: selectedTags.join(',')
            })
          });

          if (n8nRes.ok) {
            results = campaignForm.contacts.map(c => ({
              name: c.name,
              email: c.email,
              status: 'success',
              error: null
            }));
          } else {
            throw new Error(`N8N returned ${n8nRes.status}`);
          }
        } catch (webhookError) {
          console.error("Erro ao enviar para webhook:", webhookError);
          results = campaignForm.contacts.map(c => ({
            name: c.name,
            email: c.email,
            status: 'error',
            error: 'Erro ao conectar com o servidor de disparo (n8n)'
          }));
        }

        await fetch(`/api/campaigns/${id}/results`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ results, status: 'completed' })
        });

        setCampaignForm({
          name: '',
          type: 'internal' as 'internal' | 'external',
          contacts: [],
          webhookUrl: 'https://n8nisan.ecossistemad3.com.br/webhook/be26adfe-b0ee-451c-a103-5e0dd2eb2a4d',
          message: ''
        });
        setSelectedTags([]);
        setCampaignStep('setup');
        setCampaignsView('list');
        fetchData();
        alert('Campanha disparada com sucesso!');
      }
    } catch (error) {
      console.error("Error creating campaign:", error);
    } finally {
      setLoading(false);
    }
  };

  const viewCampaignReport = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/campaigns/${id}`);
      const data = await res.json();
      setSelectedCampaign(data);
      setCampaignsView('report');
    } catch (error) {
      console.error("Error fetching campaign report:", error);
    } finally {
      setLoading(false);
    }
  };

  const deleteCampaign = async (id: string) => {
    if (!confirm("Excluir campanha e relatórios?")) return;
    await fetch(`/api/campaigns/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const handleCampaignFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields || [];
        setImportHeaders(headers);
        setImportRows(results.data);

        // Initial mapping guess
        const initialMapping: Record<string, string> = {};
        headers.forEach(header => {
          const normalized = header.toLowerCase().trim();
          if (normalized.includes('nome')) initialMapping[header] = 'name';
          else if (normalized.includes('email') || normalized.includes('e-mail')) initialMapping[header] = 'email';
          else if (normalized.includes('status')) initialMapping[header] = 'status';
          else {
            const field = fields.find(f => f.label.toLowerCase() === normalized);
            if (field) initialMapping[header] = field.key;
          }
        });

        setMapping(initialMapping);
        setMappingMode(true);
        setShowImportModal(true);
      }
    });
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = leadForm.id ? 'PUT' : 'POST';
    const url = leadForm.id ? `/api/leads/${leadForm.id}` : '/api/leads';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leadForm)
      });

      const data = await res.json();

      if (res.ok) {
        setLeadForm({ id: null, name: '', email: '', status: 'Novo', custom_fields: {} });
        setContactsView('list');
        fetchData();
      } else {
        alert(`Erro ao salvar lead: ${data.error || 'Erro desconhecido'}`);
      }
    } catch (error: any) {
      console.error("Error saving lead:", error);
      alert(`Falha de rede ou servidor: ${error.message}`);
    }
  };

  const handleFieldSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = fieldForm.id ? 'PUT' : 'POST';
    const url = fieldForm.id ? `/api/fields/${fieldForm.id}` : '/api/fields';

    const key = fieldForm.label
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, '_');

    const payload = {
      label: fieldForm.label,
      type: fieldForm.type,
      key,
      options: fieldForm.type === 'select' ? fieldForm.options.split(',').map(o => o.trim()) : null
    };

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setFieldForm({ id: null, label: '', type: 'text', options: '' });
        fetchData();
      }
    } catch (error) {
      console.error("Error saving field:", error);
    }
  };

  const updateSetting = async (key: string, value: any) => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value })
      });
      if (res.ok) {
        setSettings(prev => ({ ...prev, [key]: value }));
      }
    } catch (error) {
      console.error(`Error updating setting ${key}:`, error);
    }
  };

  const deleteLead = async (id: string) => {
    if (!confirm("Excluir definitivamente?")) return;
    await fetch(`/api/leads/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const deleteField = async (id: string) => {
    if (!confirm("Excluir campo?")) return;
    await fetch(`/api/fields/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const editField = (field: FieldDefinition) => {
    setFieldForm({
      id: field.id,
      label: field.label,
      type: field.type,
      options: field.options ? field.options.join(', ') : ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const editLead = (lead: Lead) => {
    // Reconstruir o objeto custom_fields a partir das colunas "planas" do lead.
    // Isso é necessário porque o banco agora usa colunas individuais, mas o form espera o objeto.
    const customFields: Record<string, any> = {};

    // Pegamos todos os valores que não são as colunas fixas e jogamos no customFields
    // ou usamos a definição de campos (fields) para ser mais preciso
    fields.forEach(f => {
      if (lead[f.key] !== undefined && lead[f.key] !== null) {
        customFields[f.key] = lead[f.key];
      }
    });

    setLeadForm({
      id: lead.id,
      name: lead.name,
      email: lead.email,
      status: lead.status,
      custom_fields: customFields
    });
    setContactsView('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExport = () => {
    const exportData = leads.map(lead => {
      const row: any = {
        Nome: lead.name,
        Email: lead.email,
        Status: lead.status,
        'Data de Criação': lead.createdAt
      };
      fields.forEach(f => {
        row[f.label] = lead.custom_fields[f.key] || '';
      });
      return row;
    });

    const csv = Papa.unparse(exportData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `leads_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setImportHeaders(results.meta.fields || []);
        setImportRows(results.data);

        // Initial mapping guess
        const initialMapping: Record<string, string> = {};
        const systemFields = ['name', 'email', 'status', ...fields.map(f => f.key)];

        (results.meta.fields || []).forEach(header => {
          const normalized = header.toLowerCase().trim();
          if (normalized.includes('nome')) initialMapping[header] = 'name';
          else if (normalized.includes('email') || normalized.includes('e-mail')) initialMapping[header] = 'email';
          else if (normalized.includes('status')) initialMapping[header] = 'status';
          else {
            const field = fields.find(f => f.label.toLowerCase() === normalized);
            if (field) initialMapping[header] = field.key;
          }
        });

        setMapping(initialMapping);
        setShowImportModal(true);
      }
    });
  };


  const toggleSelectAll = () => {
    if (selectedIds.length === filteredLeads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredLeads.map(l => l.id));
    }
  };

  const toggleSelectLead = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Excluir ${selectedIds.length} leads definitivamente?`)) return;
    setLoading(true);
    try {
      for (const id of selectedIds) {
        await fetch(`/api/leads/${id}`, { method: 'DELETE' });
      }
      setSelectedIds([]);
      fetchData();
    } catch (error) {
      console.error("Error bulk deleting:", error);
    } finally {
      setLoading(false);
    }
  };

  const clearAllLeads = async () => {
    if (!confirm("ATENÇÃO: Isso excluirá TODOS os leads da sua base permanentemente. Deseja continuar?")) return;
    setLoading(true);
    try {
      for (const lead of leads) {
        await fetch(`/api/leads/${lead.id}`, { method: 'DELETE' });
      }
      fetchData();
      alert("Base de leads limpa com sucesso.");
    } catch (error) {
      console.error("Error clearing leads:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkStatusUpdate = async (newStatus: string) => {
    setLoading(true);
    try {
      for (const id of selectedIds) {
        const lead = leads.find(l => l.id === id);
        if (lead) {
          await fetch(`/api/leads/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...lead, status: newStatus })
          });
        }
      }
      setSelectedIds([]);
      fetchData();
    } catch (error) {
      console.error("Error bulk updating status:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-2xl shadow-xl border border-gray-100 w-full max-w-md"
        >
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 mb-4">
              <Lock className="text-white w-8 h-8" />
            </div>
            <h2 className="text-2xl font-extrabold text-gray-800">D3 CRM</h2>
            <p className="text-gray-500 text-sm mt-1">{authMode === 'login' ? 'Bem-vindo de volta!' : 'Crie sua conta'}</p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">E-mail</label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  value={authEmail}
                  onChange={e => setAuthEmail(e.target.value)}
                  placeholder="Seu e-mail"
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all"
                  required
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">Senha</label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  value={authPassword}
                  onChange={e => setAuthPassword(e.target.value)}
                  placeholder="Sua senha"
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {authLoading ? 'Aguarde...' : (authMode === 'login' ? 'Entrar' : 'Cadastrar')}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
              className="text-sm text-blue-600 font-semibold hover:underline"
            >
              {authMode === 'login' ? 'Não tem conta? Cadastre-se' : 'Já tem conta? Faça Login'}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f8fafc]">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 hidden md:flex flex-col sticky top-0 h-screen">
        <div className="p-6 flex items-center justify-center">
          <img
            src="https://i.imgur.com/saLinJf.png"
            alt="CRM Brasil Logo"
            className="w-full h-auto max-h-16 object-contain"
            referrerPolicy="no-referrer"
          />
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-3 w-full p-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'dashboard' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'text-gray-600 hover:bg-gray-100'
              }`}
          >
            <BarChart3 className="w-5 h-5" /> Dashboard
          </button>
          <button
            onClick={() => { setActiveTab('contacts'); setContactsView('list'); }}
            className={`flex items-center gap-3 w-full p-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'contacts' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'text-gray-600 hover:bg-gray-100'
              }`}
          >
            <Users className="w-5 h-5" /> Contatos
          </button>
          <button
            onClick={() => setActiveTab('custom-fields')}
            className={`flex items-center gap-3 w-full p-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'custom-fields' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'text-gray-600 hover:bg-gray-100'
              }`}
          >
            <Settings2 className="w-5 h-5" /> Campos Personalizados
          </button>
          <button
            onClick={() => { setActiveTab('campaigns'); setCampaignsView('list'); }}
            className={`flex items-center gap-3 w-full p-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'campaigns' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'text-gray-600 hover:bg-gray-100'
              }`}
          >
            <Send className="w-5 h-5" /> Campanhas
          </button>

          <button
            onClick={() => setActiveTab('ads')}
            className={`flex items-center gap-3 w-full p-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'ads' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'text-gray-600 hover:bg-gray-100'
              }`}
          >
            <Target className="w-5 h-5" /> Anúncios
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-3 w-full p-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'settings' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'text-gray-600 hover:bg-gray-100'
              }`}
          >
            <Settings2 className="w-5 h-5" /> Configurações
          </button>
        </nav>

        <div className="p-4 border-t border-gray-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0">
              {session.user.email?.charAt(0).toUpperCase()}
            </div>
            <div className="text-[10px] truncate font-medium text-gray-500">
              {session.user.email}
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-all"
            title="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' ? (
            <motion.section
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-8 max-w-6xl mx-auto"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
                  <p className="text-sm text-gray-500">Visão geral do seu desempenho.</p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="flex bg-white p-1 rounded-xl border border-gray-100 shadow-sm">
                    {[
                      { id: 'today', label: 'Hoje' },
                      { id: 'yesterday', label: 'Ontem' },
                      { id: 'last-week', label: '7 Dias' },
                      { id: 'custom', label: 'Personalizado' },
                      { id: 'total', label: 'Total' }
                    ].map((filter) => (
                      <button
                        key={filter.id}
                        onClick={() => setDashboardTimeFilter(filter.id as any)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${dashboardTimeFilter === filter.id
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                          : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                          }`}
                      >
                        {filter.label}
                      </button>
                    ))}
                  </div>

                  <AnimatePresence>
                    {dashboardTimeFilter === 'custom' && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -10 }}
                        className="flex items-center gap-2 bg-white p-2 rounded-xl border border-blue-100 shadow-sm"
                      >
                        <input
                          type="date"
                          value={dashboardCustomRange.start}
                          onChange={e => setDashboardCustomRange({ ...dashboardCustomRange, start: e.target.value })}
                          className="text-[10px] font-bold text-gray-600 border border-gray-100 rounded-md p-1 outline-none focus:ring-1 focus:ring-blue-500/30"
                        />
                        <span className="text-[10px] text-gray-400 font-bold">até</span>
                        <input
                          type="date"
                          value={dashboardCustomRange.end}
                          onChange={e => setDashboardCustomRange({ ...dashboardCustomRange, end: e.target.value })}
                          className="text-[10px] font-bold text-gray-600 border border-gray-100 rounded-md p-1 outline-none focus:ring-1 focus:ring-blue-500/30"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <motion.div
                  whileHover={{ y: -5 }}
                  className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all border-l-4 border-l-blue-500"
                >
                  <div className="flex items-center gap-4 mb-2">
                    <div className="p-2 bg-blue-50 text-blue-500 rounded-lg">
                      <Users className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Métrica do Período</span>
                  </div>
                  <div className="text-4xl font-extrabold text-gray-800">
                    {leads.filter(l => {
                      if (!l.createdAt) return false;
                      const date = new Date(l.createdAt);
                      const now = new Date();
                      if (dashboardTimeFilter === 'today') return date.toDateString() === now.toDateString();
                      if (dashboardTimeFilter === 'yesterday') {
                        const yest = new Date();
                        yest.setDate(yest.getDate() - 1);
                        return date.toDateString() === yest.toDateString();
                      }
                      if (dashboardTimeFilter === 'last-week') {
                        const week = new Date();
                        week.setDate(week.getDate() - 7);
                        return date >= week;
                      }
                      if (dashboardTimeFilter === 'custom') {
                        const start = dashboardCustomRange.start ? new Date(dashboardCustomRange.start) : null;
                        const end = dashboardCustomRange.end ? new Date(dashboardCustomRange.end) : null;
                        if (start) start.setHours(0, 0, 0, 0);
                        if (end) end.setHours(23, 59, 59, 999);
                        if (start && end) return date >= start && date <= end;
                        if (start) return date >= start;
                        if (end) return date <= end;
                      }
                      return true;
                    }).length}
                  </div>
                </motion.div>

                <motion.div
                  whileHover={{ y: -5 }}
                  className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all border-l-4 border-l-green-500"
                >
                  <div className="flex items-center gap-4 mb-2">
                    <div className="p-2 bg-green-50 text-green-500 rounded-lg">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Total Contatos</span>
                  </div>
                  <div className="text-4xl font-extrabold text-gray-800">{leads.length}</div>
                </motion.div>

                <motion.div
                  whileHover={{ y: -5 }}
                  className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all border-l-4 border-l-purple-500"
                >
                  <div className="flex items-center gap-4 mb-2">
                    <div className="p-2 bg-purple-50 text-purple-500 rounded-lg">
                      <Send className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Campanhas Ativas</span>
                  </div>
                  <div className="text-4xl font-extrabold text-gray-800">
                    {campaigns.filter(c => c.status === 'sending').length || campaigns.length}
                  </div>
                </motion.div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Leads por Curso */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                  <h3 className="text-sm font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-gray-400" /> Leads por Curso
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    {Object.entries(
                      leads.filter(l => {
                        if (dashboardTimeFilter === 'total') return true;
                        if (!l.createdAt) return false;
                        const date = new Date(l.createdAt);
                        const now = new Date();
                        if (dashboardTimeFilter === 'today') return date.toDateString() === now.toDateString();
                        if (dashboardTimeFilter === 'yesterday') {
                          const yest = new Date();
                          yest.setDate(yest.getDate() - 1);
                          return date.toDateString() === yest.toDateString();
                        }
                        if (dashboardTimeFilter === 'last-week') {
                          const week = new Date();
                          week.setDate(week.getDate() - 7);
                          return date >= week;
                        }
                        if (dashboardTimeFilter === 'custom') {
                          const start = dashboardCustomRange.start ? new Date(dashboardCustomRange.start) : null;
                          const end = dashboardCustomRange.end ? new Date(dashboardCustomRange.end) : null;
                          if (start) start.setHours(0, 0, 0, 0);
                          if (end) end.setHours(23, 59, 59, 999);
                          if (start && end) return date >= start && date <= end;
                          if (start) return date >= start;
                          if (end) return date <= end;
                        }
                        return true;
                      }).reduce((acc, l) => {
                        // Find a field that might be the 'Course'
                        const courseField = fields.find(f => f.label.toLowerCase().includes('curso') || f.key.includes('curso'))?.key || 'curso';
                        const course = (l[courseField] || l.curso || 'Não Informado').trim().toUpperCase();
                        acc[course] = (acc[course] || 0) + 1;
                        return acc;
                      }, {} as Record<string, number>)
                    ).sort((a: any, b: any) => b[1] - a[1]).slice(0, 6).map(([course, count]) => (
                      <div key={course} className="p-4 bg-gray-50 rounded-xl hover:bg-white border border-transparent hover:border-gray-100 transition-all group">
                        <div className="text-[10px] font-bold text-gray-400 uppercase truncate mb-1" title={course}>{course}</div>
                        <div className="text-2xl font-bold text-gray-800 group-hover:text-blue-600 transition-colors">{count}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Principais Origens */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                  <h3 className="text-sm font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <Search className="w-4 h-4 text-gray-400" /> Principais Origens
                  </h3>
                  <div className="space-y-4">
                    {Object.entries(
                      leads.filter(l => {
                        if (dashboardTimeFilter === 'total') return true;
                        if (!l.createdAt) return false;
                        const date = new Date(l.createdAt);
                        const now = new Date();
                        if (dashboardTimeFilter === 'today') return date.toDateString() === now.toDateString();
                        if (dashboardTimeFilter === 'yesterday') {
                          const yest = new Date();
                          yest.setDate(yest.getDate() - 1);
                          return date.toDateString() === yest.toDateString();
                        }
                        if (dashboardTimeFilter === 'last-week') {
                          const week = new Date();
                          week.setDate(week.getDate() - 7);
                          return date >= week;
                        }
                        if (dashboardTimeFilter === 'custom') {
                          const start = dashboardCustomRange.start ? new Date(dashboardCustomRange.start) : null;
                          const end = dashboardCustomRange.end ? new Date(dashboardCustomRange.end) : null;
                          if (start) start.setHours(0, 0, 0, 0);
                          if (end) end.setHours(23, 59, 59, 999);
                          if (start && end) return date >= start && date <= end;
                          if (start) return date >= start;
                          if (end) return date <= end;
                        }
                        return true;
                      }).reduce((acc, l) => {
                        // Find a field that might be the 'Source'
                        const sourceField = fields.find(f => f.label.toLowerCase().includes('origem') || f.key.includes('origem'))?.key || 'origem_do_lead';
                        const source = (l[sourceField] || l.origem_do_lead || 'Não Informado').trim().toUpperCase();
                        acc[source] = (acc[source] || 0) + 1;
                        return acc;
                      }, {} as Record<string, number>)
                    ).sort((a: any, b: any) => b[1] - a[1]).slice(0, 5).map(([source, count], idx) => {
                      const totalFiltered = leads.filter(l => {
                        if (dashboardTimeFilter === 'total') return true;
                        if (!l.createdAt) return false;
                        const date = new Date(l.createdAt);
                        const now = new Date();
                        if (dashboardTimeFilter === 'today') return date.toDateString() === now.toDateString();
                        if (dashboardTimeFilter === 'yesterday') {
                          const yest = new Date();
                          yest.setDate(yest.getDate() - 1);
                          return date.toDateString() === yest.toDateString();
                        }
                        if (dashboardTimeFilter === 'last-week') {
                          const week = new Date();
                          week.setDate(week.getDate() - 7);
                          return date >= week;
                        }
                        if (dashboardTimeFilter === 'custom') {
                          const start = dashboardCustomRange.start ? new Date(dashboardCustomRange.start) : null;
                          const end = dashboardCustomRange.end ? new Date(dashboardCustomRange.end) : null;
                          if (start) start.setHours(0, 0, 0, 0);
                          if (end) end.setHours(23, 59, 59, 999);
                          if (start && end) return date >= start && date <= end;
                          if (start) return date >= start;
                          if (end) return date <= end;
                        }
                        return true;
                      }).length;

                      return (
                        <div key={source} className="group">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-xs font-bold text-gray-600 truncate max-w-[200px]">{source}</span>
                            <span className="text-xs font-bold text-blue-600">{count}</span>
                          </div>
                          <div className="w-full h-2 bg-gray-50 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${totalFiltered > 0 ? (Number(count) / totalFiltered) * 100 : 0}%` }}
                              className={`h-full ${idx === 0 ? 'bg-blue-500' : 'bg-blue-300'} rounded-full`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Últimos Leads */}
              <div className="mt-8 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-500" /> Últimos Leads Recebidos
                  </h3>
                  <button
                    onClick={() => { setActiveTab('contacts'); setContactsView('list'); }}
                    className="text-[10px] font-bold text-blue-600 hover:underline uppercase tracking-wider"
                  >
                    Ver Todos
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-gray-50/50 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      <tr>
                        <th className="p-3 border-b">Horário</th>
                        <th className="p-3 border-b">Lead</th>
                        <th className="p-3 border-b">Telefone</th>
                        <th className="p-3 border-b">Cidade</th>
                        <th className="p-3 border-b">Origem</th>
                        <th className="p-3 border-b">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-xs">
                      {leads
                        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                        .slice(0, 10)
                        .map(lead => {
                          const phoneField = fields.find(f => f.label.toLowerCase().includes('telefone') || f.label.toLowerCase().includes('celular') || f.key.includes('phone') || f.key.includes('telefone'))?.key || 'phone';
                          const sourceField = fields.find(f => f.label.toLowerCase().includes('origem') || f.key.includes('origem'))?.key || 'origem_do_lead';
                          const cityField = fields.find(f => f.label.toLowerCase().includes('cidade') || f.key.includes('city') || f.key.includes('cidade'))?.key || 'city';

                          return (
                            <tr key={lead.id} className="hover:bg-gray-50/30 transition-all group">
                              <td className="p-3 whitespace-nowrap">
                                <div className="text-gray-800 font-medium">
                                  {new Date(lead.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                </div>
                                <div className="text-[10px] text-gray-400">
                                  {new Date(lead.createdAt).toLocaleDateString('pt-BR')}
                                </div>
                              </td>
                              <td className="p-3">
                                <div className="font-bold text-gray-800 group-hover:text-blue-600 transition-colors">{lead.name}</div>
                                <div className="text-[10px] text-gray-400 font-mono">{lead.email}</div>
                              </td>
                              <td className="p-3 text-gray-600 font-medium whitespace-nowrap">
                                {lead[phoneField] || lead.phone || lead.telefone || (
                                  <span className="text-gray-300 italic">N/I</span>
                                )}
                              </td>
                              <td className="p-3 text-gray-600 font-medium truncate max-w-[120px]">
                                {lead[cityField] || lead.city || lead.cidade || (
                                  <span className="text-gray-300 italic">N/I</span>
                                )}
                              </td>
                              <td className="p-3">
                                <span className="px-2 py-0.5 bg-gray-100 rounded text-[10px] font-bold text-gray-500 uppercase tracking-tighter">
                                  {lead[sourceField] || lead.origem_do_lead || 'Não Informada'}
                                </span>
                              </td>
                              <td className="p-3">
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${lead.status === "Novo" ? "bg-blue-100 text-blue-600" :
                                  lead.status === "Em Contato" ? "bg-orange-100 text-orange-600" :
                                    "bg-green-100 text-green-600"
                                  }`}>
                                  {lead.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                  {leads.length === 0 && (
                    <div className="p-12 text-center text-gray-400 text-sm italic">
                      Nenhum lead recebido ainda.
                    </div>
                  )}
                </div>
              </div>
            </motion.section>
          ) : activeTab === 'contacts' ? (
            <motion.section
              key="contacts"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-8 max-w-6xl mx-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Leads e Clientes</h2>
                  <p className="text-sm text-gray-500">Gerencie seus contatos e acompanhe o funil de vendas.</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-bold bg-green-100 text-green-600 px-3 py-1 rounded-full uppercase flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Sincronizado
                  </span>
                  {contactsView === 'list' && (
                    <div className="flex items-center gap-2">
                      {leads.length > 0 && (
                        <button
                          onClick={clearAllLeads}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all border border-red-100 flex items-center gap-2 text-sm font-medium"
                          title="Limpar Base de Leads"
                        >
                          <Trash2 className="w-4 h-4" /> <span className="hidden lg:inline">Limpar Base</span>
                        </button>
                      )}
                      <button
                        onClick={handleExport}
                        className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-all border border-gray-200 flex items-center gap-2 text-sm font-medium"
                        title="Exportar CSV"
                      >
                        <Download className="w-4 h-4" /> <span className="hidden lg:inline">Exportar</span>
                      </button>

                      <div className="relative">
                        <input
                          type="file"
                          accept=".csv"
                          onChange={handleFileSelect}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                        <button
                          className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-all border border-gray-200 flex items-center gap-2 text-sm font-medium"
                          title="Importar CSV"
                        >
                          <Upload className="w-4 h-4" /> <span className="hidden lg:inline">Importar</span>
                        </button>
                      </div>

                      <button
                        onClick={() => {
                          setLeadForm({ id: null, name: '', email: '', status: 'Novo', custom_fields: {} });
                          setContactsView('form');
                        }}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Novo Lead</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <AnimatePresence mode="wait">
                {contactsView === 'form' ? (
                  <motion.div
                    key="lead-form"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8"
                  >
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-xs font-bold uppercase text-gray-400 tracking-wider">
                        {leadForm.id ? 'Editando Lead' : 'Novo Lead'}
                      </h3>
                      <button
                        onClick={() => setContactsView('list')}
                        className="text-sm text-gray-500 hover:text-gray-800 flex items-center gap-1 transition-colors"
                      >
                        <ChevronRight className="w-4 h-4 rotate-180" /> Voltar para a lista
                      </button>
                    </div>
                    <form onSubmit={handleLeadSubmit} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">Nome</label>
                          <input
                            type="text"
                            value={leadForm.name}
                            onChange={e => setLeadForm({ ...leadForm, name: e.target.value })}
                            placeholder="Nome Completo"
                            className="w-full border border-gray-200 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                            required
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">E-mail</label>
                          <input
                            type="email"
                            value={leadForm.email}
                            onChange={e => setLeadForm({ ...leadForm, email: e.target.value })}
                            placeholder="email@exemplo.com"
                            className="w-full border border-gray-200 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                            required
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">Status</label>
                          <select
                            value={leadForm.status}
                            onChange={e => setLeadForm({ ...leadForm, status: e.target.value })}
                            className="w-full border border-gray-200 p-2.5 rounded-xl bg-white outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                          >
                            <option value="Novo">Novo</option>
                            <option value="Em Contato">Em Contato</option>
                            <option value="Fechado">Fechado</option>
                          </select>
                        </div>
                      </div>

                      {fields.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-gray-50 pt-4">
                          {fields.map(field => (
                            <div key={field.id}>
                              <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">{field.label}</label>
                              {field.type === 'select' ? (
                                <select
                                  value={leadForm.custom_fields[field.key] || ''}
                                  onChange={e => setLeadForm({
                                    ...leadForm,
                                    custom_fields: { ...leadForm.custom_fields, [field.key]: e.target.value }
                                  })}
                                  className="w-full border border-gray-200 p-2.5 rounded-xl bg-white outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                                >
                                  <option value="">Selecione...</option>
                                  {field.options?.map(opt => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type={field.type}
                                  value={leadForm.custom_fields[field.key] || ''}
                                  onChange={e => setLeadForm({
                                    ...leadForm,
                                    custom_fields: { ...leadForm.custom_fields, [field.key]: e.target.value }
                                  })}
                                  placeholder={field.label}
                                  className="w-full border border-gray-200 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex justify-end gap-3 pt-4 border-t border-gray-50">
                        <button
                          type="button"
                          onClick={() => {
                            setLeadForm({ id: null, name: '', email: '', status: 'Novo', custom_fields: {} });
                            setContactsView('list');
                          }}
                          className="text-sm text-gray-400 font-medium px-4 hover:text-gray-600 transition-colors"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="bg-blue-600 text-white px-8 py-2.5 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 flex items-center gap-2"
                        >
                          <Plus className="w-4 h-4" /> {leadForm.id ? 'Atualizar Contato' : 'Salvar Lead'}
                        </button>
                      </div>
                    </form>
                  </motion.div>
                ) : (
                  <motion.div
                    key="leads-list"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                  >
                    {/* Leads Table */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                      <div className="p-4 border-b border-gray-50 bg-gray-50/30 flex flex-col gap-4">
                        <div className="flex justify-between items-center gap-4">
                          <div className="relative flex-1 max-w-md">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                              type="text"
                              value={searchTerm}
                              onChange={e => setSearchTerm(e.target.value)}
                              placeholder="Buscar por nome, email ou atributos..."
                              className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500/10 transition-all"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setShowFilterPanel(!showFilterPanel)}
                              className={`p-2 rounded-lg transition-all flex items-center gap-2 text-sm font-medium ${showFilterPanel || Object.values(activeFilters).some(v => v)
                                ? 'bg-blue-50 text-blue-600 border border-blue-100'
                                : 'text-gray-500 hover:bg-gray-100 border border-transparent'
                                }`}
                            >
                              <Filter className="w-4 h-4" />
                              <span className="hidden sm:inline">Filtros</span>
                              {Object.values(activeFilters).filter(v => v).length > 0 && (
                                <span className="bg-blue-600 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                                  {Object.values(activeFilters).filter(v => v).length}
                                </span>
                              )}
                            </button>
                            {Object.values(activeFilters).some(v => v) && (
                              <button
                                onClick={() => {
                                  setActiveFilters({ status: '' });
                                  setAudienceFilters({});
                                  setSearchTerm('');
                                  setCampaignSearchTerm('');
                                }}
                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all text-xs font-bold uppercase tracking-wider"
                              >
                                Limpar
                              </button>
                            )}
                          </div>
                        </div>

                        <AnimatePresence>
                          {showFilterPanel && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-white border border-gray-100 rounded-xl shadow-inner">
                                <div>
                                  <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">Status</label>
                                  <select
                                    value={activeFilters.status}
                                    onChange={e => setActiveFilters({ ...activeFilters, status: e.target.value })}
                                    className="w-full border border-gray-200 p-2 rounded-lg text-xs bg-white outline-none focus:ring-2 focus:ring-blue-500/10"
                                  >
                                    <option value="">Todos os Status</option>
                                    <option value="Novo">Novo</option>
                                    <option value="Em Contato">Em Contato</option>
                                    <option value="Fechado">Fechado</option>
                                  </select>
                                </div>
                                {fields.map(field => (
                                  <div key={field.id}>
                                    <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">{field.label}</label>
                                    {field.type === 'select' ? (
                                      <select
                                        value={activeFilters[field.key] || ''}
                                        onChange={e => setActiveFilters({ ...activeFilters, [field.key]: e.target.value })}
                                        className="w-full border border-gray-200 p-2 rounded-lg text-xs bg-white outline-none focus:ring-2 focus:ring-blue-500/10"
                                      >
                                        <option value="">Todos ({field.label})</option>
                                        {field.options?.map(opt => (
                                          <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                      </select>
                                    ) : (
                                      <input
                                        type="text"
                                        value={activeFilters[field.key] || ''}
                                        onChange={e => setActiveFilters({ ...activeFilters, [field.key]: e.target.value })}
                                        placeholder={`Filtrar ${field.label}...`}
                                        className="w-full border border-gray-200 p-2 rounded-lg text-xs bg-white outline-none focus:ring-2 focus:ring-blue-500/10"
                                      />
                                    )}
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left min-w-full">
                          <thead className="bg-gray-50/50 text-gray-400 text-[11px] uppercase font-bold tracking-widest">
                            <tr>
                              <th className="p-5 border-b w-10">
                                <input
                                  type="checkbox"
                                  checked={filteredLeads.length > 0 && selectedIds.length === filteredLeads.length}
                                  onChange={toggleSelectAll}
                                  className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                              </th>
                              <th className="p-5 border-b whitespace-nowrap">Lead</th>
                              <th className="p-5 border-b whitespace-nowrap">Status</th>
                              {fields.map(field => (
                                <th key={field.id} className="p-5 border-b whitespace-nowrap">{field.label}</th>
                              ))}
                              <th className="p-5 border-b text-right whitespace-nowrap">Ações</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50 text-sm">
                            {filteredLeads.map(lead => {
                              if (!lead) return null;
                              return (
                                <tr
                                  key={lead.id}
                                  onClick={() => editLead(lead)}
                                  className={`group hover:bg-gray-50/50 transition-all data-row cursor-pointer ${selectedIds.includes(lead.id) ? "bg-blue-50/30" : ""}`}
                                >
                                  <td className="p-5" onClick={(e) => e.stopPropagation()}>
                                    <input
                                      type="checkbox"
                                      checked={selectedIds.includes(lead.id)}
                                      onChange={() => toggleSelectLead(lead.id)}
                                      className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                  </td>
                                  <td className="p-5">
                                    <div className="font-bold text-gray-800">{lead.name}</div>
                                    <div className="text-[11px] text-gray-400 font-mono">{lead.email}</div>
                                  </td>
                                  <td className="p-5">
                                    <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase ${lead.status === "Novo" ? "bg-blue-100 text-blue-600" : lead.status === "Em Contato" ? "bg-orange-100 text-orange-600" : "bg-green-100 text-green-600"}`}>
                                      {lead.status}
                                    </span>
                                  </td>
                                  {fields.map(field => (
                                    <td key={field.id} className="p-5">
                                      {field?.key && lead[field.key] ? (
                                        <span className="bg-gray-100 text-[10px] px-2 py-0.5 rounded border border-gray-200 text-gray-600 font-medium whitespace-nowrap">
                                          {lead[field.key]}
                                        </span>
                                      ) : (
                                        <span className="text-gray-300 italic text-xs">-</span>
                                      )}
                                    </td>
                                  ))}
                                  <td className="p-5 text-right" onClick={(e) => e.stopPropagation()}>
                                    <div className="flex justify-end gap-2">
                                      <button type="button" onClick={() => editLead(lead)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-all" title="Editar"><Edit2 className="w-4 h-4" /></button>
                                      <button type="button" onClick={() => deleteLead(lead.id)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                            {filteredLeads.length === 0 && !loading && (
                              <tr><td colSpan={fields.length + 4} className="p-10 text-center text-gray-400 italic">Nenhum lead encontrado com os filtros atuais.</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              {/* Bulk Actions Bar */}
              <AnimatePresence>
                {selectedIds.length > 0 && (
                  <motion.div
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 bg-gray-900 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-6 border border-white/10 backdrop-blur-md"
                  >
                    <div className="flex items-center gap-3 pr-6 border-r border-white/10">
                      <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full">
                        {selectedIds.length}
                      </span>
                      <span className="text-sm font-medium">Selecionados</span>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase text-gray-400">Alterar Status:</span>
                        <select
                          onChange={(e) => e.target.value && handleBulkStatusUpdate(e.target.value)}
                          className="bg-gray-800 border border-white/10 rounded-lg text-xs p-1.5 outline-none focus:ring-2 focus:ring-blue-500/50"
                        >
                          <option value="">Selecionar...</option>
                          <option value="Novo">Novo</option>
                          <option value="Em Contato">Em Contato</option>
                          <option value="Fechado">Fechado</option>
                        </select>
                      </div>

                      <button
                        onClick={handleBulkDelete}
                        className="flex items-center gap-2 text-red-400 hover:text-red-300 transition-colors text-sm font-bold"
                      >
                        <Trash2 className="w-4 h-4" /> Excluir
                      </button>

                      <button
                        onClick={() => setSelectedIds([])}
                        className="text-gray-400 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider"
                      >
                        Cancelar
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.section>
          ) : activeTab === 'campaigns' ? (
            <motion.section
              key="campaigns"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-8 max-w-6xl mx-auto"
            >
              <AnimatePresence mode="wait">
                {campaignsView === 'list' ? (
                  <motion.div
                    key="campaign-list"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                  >
                    <div className="flex justify-between items-center mb-8">
                      <div>
                        <h2 className="text-2xl font-bold text-gray-800">Campanhas</h2>
                        <p className="text-sm text-gray-500">Acompanhe seus disparos e analise os resultados.</p>
                      </div>
                      <button
                        onClick={() => {
                          setCampaignForm({ name: '', type: 'internal', contacts: [] });
                          setCampaignsView('create');
                        }}
                        className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" /> Nova Campanha
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {campaigns.map(campaign => (
                        <div key={campaign.id} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:border-blue-200 transition-all group">
                          <div className="flex justify-between items-start mb-4">
                            <div className={`p-2 rounded-lg ${campaign.type === 'internal' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                              {campaign.type === 'internal' ? <Database className="w-5 h-5" /> : <ExternalLink className="w-5 h-5" />}
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase ${campaign.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'
                              }`}>
                              {campaign.status}
                            </span>
                          </div>
                          <h3 className="font-bold text-gray-800 mb-1 truncate">{campaign.name}</h3>
                          <div className="flex items-center gap-2 text-xs text-gray-400 mb-4">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(campaign.createdAt).toLocaleDateString('pt-BR')}
                            <Clock className="w-3.5 h-3.5 ml-2" />
                            {new Date(campaign.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </div>

                          <div className="space-y-3 mb-6">
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-500">Contatos Totais</span>
                              <span className="font-bold text-gray-800">{campaign.total_contacts}</span>
                            </div>
                            <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-green-500 h-full transition-all"
                                style={{ width: `${(campaign.sent_count / campaign.total_contacts) * 100}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-[10px]">
                              <span className="text-green-600 font-bold">{campaign.sent_count} Sucessos</span>
                              <span className="text-red-500 font-bold">{campaign.error_count} Falhas</span>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() => viewCampaignReport(campaign.id)}
                              className="flex-1 bg-gray-50 text-gray-600 py-2 rounded-lg text-xs font-bold hover:bg-blue-50 hover:text-blue-600 transition-all flex items-center justify-center gap-2"
                            >
                              <BarChart3 className="w-4 h-4" /> Relatório
                            </button>
                            <button
                              onClick={() => deleteCampaign(campaign.id)}
                              className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {campaigns.length === 0 && (
                      <div className="bg-white p-12 rounded-2xl border border-dashed border-gray-200 text-center">
                        <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
                          <Send className="w-8 h-8" />
                        </div>
                        <h3 className="text-gray-800 font-bold mb-1">Nenhuma campanha disparada</h3>
                        <p className="text-sm text-gray-400 mb-6">Comece agora seu primeiro disparo para sua base ou contatos externos.</p>
                        <button
                          onClick={() => setCampaignsView('create')}
                          className="text-blue-600 font-bold text-sm hover:underline"
                        >
                          Criar minha primeira campanha
                        </button>
                      </div>
                    )}
                  </motion.div>
                ) : campaignsView === 'create' ? (
                  <motion.div
                    key="campaign-create"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="max-w-3xl mx-auto"
                  >
                    <div className="flex items-center gap-4 mb-8">
                      <button
                        onClick={() => {
                          if (campaignStep === 'setup') setCampaignsView('list');
                          else if (campaignStep === 'audience') setCampaignStep('setup');
                          else setCampaignStep('audience');
                        }}
                        className="p-2 hover:bg-gray-100 rounded-full transition-all"
                      >
                        <ChevronRight className="w-6 h-6 rotate-180 text-gray-400" />
                      </button>
                      <div>
                        <h2 className="text-2xl font-bold text-gray-800">
                          {campaignStep === 'setup' ? 'Nova Campanha' :
                            campaignStep === 'audience' ? 'Selecionar Público' : 'Escrever Mensagem'}
                        </h2>
                        <p className="text-sm text-gray-500">
                          {campaignStep === 'setup' ? 'Configure as informações básicas do seu disparo.' :
                            campaignStep === 'audience' ? 'Selecione quem receberá esta campanha.' :
                              'Personalize a mensagem que será enviada.'}
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleCampaignSubmit} className="space-y-6">
                      <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm space-y-6">
                        {campaignStep === 'setup' && (
                          <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="space-y-6"
                          >
                            <div>
                              <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">Nome da Campanha (Opcional)</label>
                              <input
                                type="text"
                                value={campaignForm.name}
                                onChange={e => setCampaignForm({ ...campaignForm, name: e.target.value })}
                                placeholder="Ex: Promoção de Verão 2024"
                                className="w-full border border-gray-200 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 transition-all mt-1"
                              />
                              <p className="text-[10px] text-gray-400 mt-1 ml-1 italic">Se vazio, usaremos a data e hora atual.</p>
                            </div>

                            <div>
                              <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">Tipo de Público</label>
                              <div className="grid grid-cols-2 gap-4 mt-2">
                                <button
                                  type="button"
                                  onClick={() => setCampaignForm({ ...campaignForm, type: 'internal' })}
                                  className={`p-4 rounded-xl border-2 transition-all text-left flex flex-col gap-2 ${campaignForm.type === 'internal' ? 'border-blue-600 bg-blue-50' : 'border-gray-100 hover:border-gray-200'
                                    }`}
                                >
                                  <Database className={`w-6 h-6 ${campaignForm.type === 'internal' ? 'text-blue-600' : 'text-gray-400'}`} />
                                  <div>
                                    <div className="font-bold text-sm text-gray-800">Base Interna</div>
                                    <div className="text-[10px] text-gray-500">Filtrar e disparar para contatos do CRM</div>
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCampaignForm({ ...campaignForm, type: 'external' })}
                                  className={`p-4 rounded-xl border-2 transition-all text-left flex flex-col gap-2 ${campaignForm.type === 'external' ? 'border-blue-600 bg-blue-50' : 'border-gray-100 hover:border-gray-200'
                                    }`}
                                >
                                  <ExternalLink className={`w-6 h-6 ${campaignForm.type === 'external' ? 'text-blue-600' : 'text-gray-400'}`} />
                                  <div>
                                    <div className="font-bold text-sm text-gray-800">Público Externo</div>
                                    <div className="text-[10px] text-gray-500">Colar texto ou fazer upload de planilha</div>
                                  </div>
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">Destino do Disparo (Webhook N8N)</label>
                              <div className="flex gap-2 mt-1">
                                <select
                                  value={campaignForm.webhookUrl}
                                  onChange={e => setCampaignForm({ ...campaignForm, webhookUrl: e.target.value })}
                                  className="flex-1 border border-gray-200 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 text-sm bg-white"
                                >
                                  <option value="https://n8nisan.ecossistemad3.com.br/webhook/be26adfe-b0ee-451c-a103-5e0dd2eb2a4d">Padrão (EcoIsan)</option>
                                  {settings.n8n_webhooks?.map((h: any) => (
                                    <option key={h.id} value={h.url}>{h.name}</option>
                                  ))}
                                  <option value="CUSTOM">Outro...</option>
                                </select>
                              </div>
                              {campaignForm.webhookUrl === 'CUSTOM' && (
                                <input
                                  type="text"
                                  placeholder="Insira a URL do Webhook"
                                  onBlur={e => setCampaignForm({ ...campaignForm, webhookUrl: e.target.value })}
                                  className="w-full border border-gray-200 p-3 rounded-xl mt-2 text-sm"
                                />
                              )}
                              {/* Tag Selector */}
                              <div className="pt-4 border-t border-gray-100">
                                <label className="text-[10px] font-bold uppercase text-gray-400 ml-1 block mb-3">Tags do CentralizeZap (Múltiplas)</label>
                                <div className="flex flex-wrap gap-2">
                                  {externalTags.length > 0 ? (
                                    externalTags.slice(0, 50).map(tag => (
                                      <button
                                        key={tag.id}
                                        type="button"
                                        onClick={() => {
                                          if (selectedTags.includes(tag.id)) {
                                            setSelectedTags(selectedTags.filter(id => id !== tag.id));
                                          } else {
                                            setSelectedTags([...selectedTags, tag.id]);
                                          }
                                        }}
                                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all border ${selectedTags.includes(tag.id)
                                          ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                                          : 'bg-white text-gray-500 border-gray-200 hover:border-blue-200 hover:bg-blue-50/50'
                                          }`}
                                      >
                                        {tag.name}
                                      </button>
                                    ))
                                  ) : (
                                    <div className="text-xs text-gray-400 italic bg-gray-50 p-3 rounded-xl border border-gray-100 w-full flex items-center gap-2">
                                      <RefreshCw className="w-3 h-3 animate-spin" />
                                      Carregando tags ou token não configurado...
                                    </div>
                                  )}
                                </div>
                                {selectedTags.length > 0 && (
                                  <p className="mt-3 text-[10px] text-blue-600 font-bold">
                                    {selectedTags.length} tags selecionadas (serão enviadas como "{selectedTags.join(',')}")
                                  </p>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}

                        {campaignStep === 'audience' && (
                          <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="space-y-6"
                          >
                            {campaignForm.type === 'internal' ? (
                              <div className="space-y-6">
                                <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl">
                                  <h4 className="text-xs font-bold text-blue-800 uppercase mb-3 flex items-center gap-2">
                                    <Filter className="w-4 h-4" /> Filtros de Audiência
                                  </h4>
                                  <div className="flex flex-col gap-4">
                                    <div className="relative">
                                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                      <input
                                        type="text"
                                        value={campaignSearchTerm}
                                        onChange={e => setCampaignSearchTerm(e.target.value)}
                                        placeholder="Pesquisar por nome, email ou qualquer atributo..."
                                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/10 transition-all font-medium"
                                      />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      <div>
                                        <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">Status</label>
                                        <select
                                          value={audienceFilters.status || ''}
                                          onChange={e => setAudienceFilters({ ...audienceFilters, status: e.target.value })}
                                          className="w-full border border-gray-200 p-2.5 rounded-xl bg-white text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                                        >
                                          <option value="">Todos os Status</option>
                                          <option value="Novo">Novo</option>
                                          <option value="Em Contato">Em Contato</option>
                                          <option value="Fechado">Fechado</option>
                                        </select>
                                      </div>
                                      {fields.map(field => (
                                        <div key={field.id}>
                                          <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">{field.label}</label>
                                          {field.type === 'select' ? (
                                            <select
                                              value={audienceFilters[field.key] || ''}
                                              onChange={e => setAudienceFilters({ ...audienceFilters, [field.key]: e.target.value })}
                                              className="w-full border border-gray-200 p-2.5 rounded-xl bg-white text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                                            >
                                              <option value="">Todos ({field.label})</option>
                                              {field.options?.map(opt => (
                                                <option key={opt} value={opt}>{opt}</option>
                                              ))}
                                            </select>
                                          ) : (
                                            <input
                                              type="text"
                                              value={audienceFilters[field.key] || ''}
                                              onChange={e => setAudienceFilters({ ...audienceFilters, [field.key]: e.target.value })}
                                              placeholder={`Filtrar ${field.label}...`}
                                              className="w-full border border-gray-200 p-2.5 rounded-xl bg-white text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                                            />
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>

                                {(() => {
                                  const filtered = leads.filter(l => {
                                    // Match search term
                                    const matchesSearch = !campaignSearchTerm ||
                                      (l.name || '').toLowerCase().includes(campaignSearchTerm.toLowerCase()) ||
                                      (l.email || '').toLowerCase().includes(campaignSearchTerm.toLowerCase()) ||
                                      fields.some(f => String(l[f.key] || '').toLowerCase().includes(campaignSearchTerm.toLowerCase()));

                                    if (!matchesSearch) return false;

                                    return Object.entries(audienceFilters).every(([key, value]) => {
                                      if (!value) return true;
                                      const leadVal = String(l[key] || '').toLowerCase();
                                      const filterVal = String(value).toLowerCase();
                                      return leadVal.includes(filterVal);
                                    });
                                  });

                                  return (
                                    <div className="space-y-4">
                                      <div className="flex justify-between items-center">
                                        <span className="text-sm font-bold text-gray-700">
                                          {filtered.length} contatos selecionados
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => setAudienceFilters({})}
                                          className="text-xs font-bold text-red-500 hover:underline"
                                        >
                                          Limpar Filtros
                                        </button>
                                      </div>
                                      <div className="max-h-60 overflow-y-auto border border-gray-100 rounded-2xl">
                                        <table className="w-full text-left text-xs">
                                          <thead className="bg-gray-50 text-[10px] font-bold text-gray-400 uppercase sticky top-0">
                                            <tr>
                                              <th className="p-3">Nome</th>
                                              <th className="p-3">E-mail</th>
                                              <th className="p-3">Status</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-gray-50">
                                            {filtered.slice(0, 100).map((l, i) => (
                                              <tr key={l.id}>
                                                <td className="p-3 text-gray-700 font-medium">{l.name}</td>
                                                <td className="p-3 text-gray-400 font-mono">{l.email}</td>
                                                <td className="p-3">
                                                  <span className="text-[9px] font-bold bg-gray-100 px-1.5 py-0.5 rounded text-gray-500">{l.status}</span>
                                                </td>
                                              </tr>
                                            ))}
                                            {filtered.length > 100 && (
                                              <tr>
                                                <td colSpan={3} className="p-3 text-center text-gray-400 italic">E mais {filtered.length - 100} contatos...</td>
                                              </tr>
                                            )}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                            ) : (
                              <div className="space-y-4">
                                <div className="flex gap-4">
                                  <div className="flex-1 p-6 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-center relative hover:bg-white transition-all group">
                                    <input
                                      type="file"
                                      accept=".csv"
                                      onChange={handleCampaignFileSelect}
                                      className="absolute inset-0 opacity-0 cursor-pointer"
                                    />
                                    <Upload className="w-8 h-8 text-gray-300 mx-auto mb-2 group-hover:text-blue-500 transition-colors" />
                                    <div className="text-sm font-bold text-gray-700">Upload de CSV</div>
                                  </div>
                                  <div className="flex-1 p-6 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-center hover:bg-white transition-all group">
                                    <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2 group-hover:text-blue-500 transition-colors" />
                                    <div className="text-sm font-bold text-gray-700">Colar Texto</div>
                                    <div className="text-[10px] text-gray-400 mt-1">Nomes e E-mails</div>
                                  </div>
                                </div>

                                <textarea
                                  value={campaignPasteText}
                                  onChange={(e) => setCampaignPasteText(e.target.value)}
                                  placeholder="Cole aqui os dados separados por vírgula ou tabulação:&#10;Nome, Email&#10;João, joao@gmail.com"
                                  className="w-full h-32 border border-gray-200 p-4 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 text-sm font-mono bg-gray-50/50"
                                />

                                <button
                                  type="button"
                                  onClick={() => {
                                    const lines = campaignPasteText.split('\n').filter(l => l.trim());
                                    if (lines.length === 0) return;
                                    const delimiters = [',', '\t', ';', '|'];
                                    const firstLine = lines[0];
                                    const delimiter = delimiters.find(d => firstLine.includes(d)) || ',';
                                    const headers = firstLine.split(delimiter).map(h => h.trim());
                                    const rows = lines.slice(1).map(line => {
                                      const parts = line.split(delimiter);
                                      const row: any = {};
                                      headers.forEach((h, i) => row[h] = parts[i]?.trim());
                                      return row;
                                    });
                                    setImportHeaders(headers);
                                    setImportRows(rows);
                                    const initialMapping: Record<string, string> = {};
                                    headers.forEach(header => {
                                      const normalized = header.toLowerCase().trim();
                                      if (normalized.includes('nome')) initialMapping[header] = 'name';
                                      else if (normalized.includes('email') || normalized.includes('e-mail')) initialMapping[header] = 'email';
                                      else if (normalized.includes('status')) initialMapping[header] = 'status';
                                      else {
                                        const field = fields.find(f => f.label.toLowerCase() === normalized);
                                        if (field) initialMapping[header] = field.key;
                                      }
                                    });
                                    setMapping(initialMapping);
                                    setMappingMode(true);
                                    setShowImportModal(true);
                                  }}
                                  className="w-full py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-black transition-all text-sm"
                                >
                                  Processar e Mapear Dados
                                </button>

                                {campaignForm.contacts.length > 0 && (
                                  <div className="space-y-4">
                                    <div className="p-4 bg-green-50 border border-green-100 rounded-xl flex items-center justify-between">
                                      <div className="flex items-center gap-3">
                                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                                        <span className="text-sm font-bold text-green-700">{campaignForm.contacts.length} contatos prontos</span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <label className="text-[10px] font-bold text-green-600 uppercase">Salvar no CRM?</label>
                                        <input
                                          type="checkbox"
                                          checked={externalSaveToCRM}
                                          onChange={(e) => setExternalSaveToCRM(e.target.checked)}
                                          className="w-4 h-4 accent-green-600"
                                        />
                                      </div>
                                    </div>
                                    <div className="max-h-40 overflow-y-auto border border-gray-100 rounded-xl">
                                      <table className="w-full text-left text-[10px]">
                                        <thead className="bg-gray-50 font-bold text-gray-400 uppercase sticky top-0">
                                          <tr>
                                            <th className="p-2">Nome</th>
                                            <th className="p-2">E-mail</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-50">
                                          {campaignForm.contacts.map((c, i) => (
                                            <tr key={i}>
                                              <td className="p-2 text-gray-700 font-medium">{c.name}</td>
                                              <td className="p-2 text-gray-400 font-mono">{c.email}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </motion.div>
                        )}

                        {campaignStep === 'message' && (
                          <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="space-y-6"
                          >
                            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <Users className="w-5 h-5 text-gray-400" />
                                <span className="text-sm font-bold text-gray-700">{campaignForm.contacts.length} contatos selecionados</span>
                              </div>
                              <span className="text-[10px] font-bold bg-gray-200 px-2 py-1 rounded-full uppercase text-gray-500">
                                {campaignForm.type === 'internal' ? 'Base Interna' : 'Público Externo'}
                              </span>
                            </div>

                            <div className="space-y-3">
                              <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">Conteúdo da Mensagem</label>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => setCampaignForm(prev => ({ ...prev, message: prev.message + '{{nome}}' }))}
                                  className="px-2 py-1 bg-gray-100 text-gray-600 rounded-md text-[10px] font-bold hover:bg-gray-200 transition-colors"
                                >
                                  + {"{{nome}}"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCampaignForm(prev => ({ ...prev, message: prev.message + '{{email}}' }))}
                                  className="px-2 py-1 bg-gray-100 text-gray-600 rounded-md text-[10px] font-bold hover:bg-gray-200 transition-colors"
                                >
                                  + {"{{email}}"}
                                </button>
                                {fields.map(f => (
                                  <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setCampaignForm(prev => ({ ...prev, message: prev.message + `{{${f.key}}}` }))}
                                    className="px-2 py-1 bg-blue-50 text-blue-600 rounded-md text-[10px] font-bold hover:bg-blue-100 transition-colors"
                                  >
                                    + {"{{" + f.label + "}}"}
                                  </button>
                                ))}
                              </div>
                              <textarea
                                value={campaignForm.message}
                                onChange={e => setCampaignForm({ ...campaignForm, message: e.target.value })}
                                placeholder="Digite sua mensagem aqui... Use as variáveis dinâmicas."
                                className="w-full h-60 border border-gray-200 p-4 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 text-sm leading-relaxed"
                              />
                            </div>
                          </motion.div>
                        )}
                      </div>

                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (campaignStep === 'setup') setCampaignsView('list');
                            else if (campaignStep === 'audience') setCampaignStep('setup');
                            else setCampaignStep('audience');
                          }}
                          className="px-8 py-3 text-sm font-bold text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          {campaignStep === 'setup' ? 'Cancelar' : 'Voltar'}
                        </button>

                        {campaignStep !== 'message' ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (campaignStep === 'setup') {
                                setCampaignStep('audience');
                              } else if (campaignStep === 'audience') {
                                if (campaignForm.type === 'internal') {
                                  const filtered = leads.filter(l => {
                                    const matchesSearch = !campaignSearchTerm ||
                                      (l.name || '').toLowerCase().includes(campaignSearchTerm.toLowerCase()) ||
                                      (l.email || '').toLowerCase().includes(campaignSearchTerm.toLowerCase()) ||
                                      fields.some(f => String(l[f.key] || '').toLowerCase().includes(campaignSearchTerm.toLowerCase()));

                                    if (!matchesSearch) return false;

                                    return Object.entries(audienceFilters).every(([key, value]) => {
                                      if (!value) return true;
                                      const leadVal = String(l[key] || '').toLowerCase();
                                      const filterVal = String(value).toLowerCase();
                                      return leadVal.includes(filterVal);
                                    });
                                  }).map(l => ({ ...l, name: l.name, email: l.email })); // Flattened lead data
                                  setCampaignForm({ ...campaignForm, contacts: filtered });
                                }
                                if (campaignForm.contacts.length === 0) {
                                  alert('Selecione ou importe ao menos um contato.');
                                  return;
                                }
                                setCampaignStep('message');
                              }
                            }}
                            className="bg-blue-600 text-white px-12 py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 flex items-center gap-2"
                          >
                            Próximo <ChevronRight className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="submit"
                            disabled={loading || !campaignForm.message}
                            className="bg-green-600 text-white px-12 py-3 rounded-xl font-bold hover:bg-green-700 transition-all shadow-lg shadow-green-500/20 flex items-center gap-2 disabled:opacity-50"
                          >
                            {loading ? 'Disparando...' : (
                              <>
                                <Send className="w-5 h-5" /> Disparar Campanha
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </form>
                  </motion.div>
                ) : (
                  <motion.div
                    key="campaign-report"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    <div className="flex items-center gap-4 mb-8">
                      <button
                        onClick={() => setCampaignsView('list')}
                        className="p-2 hover:bg-gray-100 rounded-full transition-all"
                      >
                        <ChevronRight className="w-6 h-6 rotate-180 text-gray-400" />
                      </button>
                      <div>
                        <h2 className="text-2xl font-bold text-gray-800">Relatório da Campanha</h2>
                        <p className="text-sm text-gray-500">{selectedCampaign?.name}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                        <div className="text-[10px] font-bold uppercase text-gray-400 mb-1">Total de Envios</div>
                        <div className="text-3xl font-bold text-gray-800">{selectedCampaign?.total_contacts}</div>
                      </div>
                      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                        <div className="text-[10px] font-bold uppercase text-gray-400 mb-1">Sucessos</div>
                        <div className="text-3xl font-bold text-green-600">{selectedCampaign?.sent_count}</div>
                        <div className="text-[10px] text-green-500 font-bold mt-1">
                          {selectedCampaign ? ((selectedCampaign.sent_count / selectedCampaign.total_contacts) * 100).toFixed(1) : 0}% de taxa de entrega
                        </div>
                      </div>
                      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                        <div className="text-[10px] font-bold uppercase text-gray-400 mb-1">Falhas</div>
                        <div className="text-3xl font-bold text-red-500">{selectedCampaign?.error_count}</div>
                        <div className="text-[10px] text-red-400 font-bold mt-1">
                          {selectedCampaign ? ((selectedCampaign.error_count / selectedCampaign.total_contacts) * 100).toFixed(1) : 0}% de taxa de erro
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                      <div className="p-4 bg-gray-50/50 border-b border-gray-100 font-bold text-xs text-gray-400 uppercase tracking-widest">
                        Detalhes dos Contatos
                      </div>
                      <table className="w-full text-left">
                        <thead className="bg-gray-50/30 text-[10px] font-bold text-gray-400 uppercase">
                          <tr>
                            <th className="p-4 border-b">Contato</th>
                            <th className="p-4 border-b">E-mail</th>
                            <th className="p-4 border-b">Status</th>
                            <th className="p-4 border-b">Informação</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 text-sm">
                          {selectedCampaign?.results.map(result => (
                            <tr key={result.id} className="hover:bg-gray-50/30 transition-all">
                              <td className="p-4 font-bold text-gray-700">{result.contact_name}</td>
                              <td className="p-4 text-gray-500 font-mono text-xs">{result.contact_email}</td>
                              <td className="p-4">
                                <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase ${result.status === 'success' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                                  }`}>
                                  {result.status}
                                </span>
                              </td>
                              <td className="p-4 text-xs text-gray-400 italic">
                                {result.error_message || 'Entregue com sucesso'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.section>
          ) : activeTab === 'ads' ? (
            <motion.section
              key="ads"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="p-8 max-w-6xl mx-auto"
            >
              {/* Header com Branding de Especialista */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="bg-blue-600 text-white p-2 rounded-xl shadow-lg shadow-blue-500/30">
                      <BarChart3 className="w-6 h-6" />
                    </div>
                    <h2 className="text-3xl font-black text-gray-800 tracking-tight">Análise de Tráfego</h2>
                  </div>
                  <p className="text-sm text-gray-500 font-medium">Insights estratégicos e performance das suas campanhas Meta.</p>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                  <div className="bg-white px-4 py-2 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-3 flex-1 md:flex-none">
                    <Search className="w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Buscar campanha..."
                      value={adsSearchTerm}
                      onChange={(e) => setAdsSearchTerm(e.target.value)}
                      className="bg-transparent text-sm outline-none w-full md:w-40 font-medium"
                    />
                  </div>
                  <button
                    onClick={async () => {
                      setIsUpdatingAds(true);
                      try {
                        const res = await fetch('https://n8nisan.ecossistemad3.com.br/webhook/atualizar-dados-anuncios', { method: 'POST' });
                        if (res.ok) alert('Update em fila! Recarregando em instantes.');
                        setTimeout(fetchData, 5000);
                      } catch (e) { alert('Falha no webhook.'); }
                      finally { setIsUpdatingAds(false); }
                    }}
                    disabled={isUpdatingAds}
                    className={`p-3 rounded-2xl transition-all shadow-lg ${isUpdatingAds ? 'bg-gray-100 text-gray-400' : 'bg-gray-900 text-white hover:bg-black'}`}
                  >
                    <RefreshCw className={`w-5 h-5 ${isUpdatingAds ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Filtros Estratégicos */}
              <div className="flex flex-wrap items-center gap-4 mb-8">
                <div className="bg-gray-100/50 p-1.5 rounded-[20px] flex gap-1 items-center">
                  {[
                    { id: 'today', label: 'Hoje' },
                    { id: 'yesterday', label: 'Ontem' },
                    { id: 'last7', label: '7 dias' },
                    { id: 'last30', label: '30 dias' },
                    { id: 'month', label: 'Mês' },
                    { id: 'custom', label: 'Personalizado', icon: <Calendar className="w-3 h-3" /> }
                  ].map(period => (
                    <button
                      key={period.id}
                      onClick={() => setAdsDateRange(period.id as any)}
                      className={`px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-2 ${adsDateRange === period.id
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-400 hover:text-gray-600'
                        }`}
                    >
                      {period.icon && period.icon}
                      {period.label}
                    </button>
                  ))}
                </div>

                {adsDateRange === 'custom' && (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-2xl border border-blue-100 shadow-sm"
                  >
                    <input
                      type="date"
                      value={adsCustomRange.start}
                      onChange={e => setAdsCustomRange({ ...adsCustomRange, start: e.target.value })}
                      className="text-xs font-bold text-gray-700 outline-none bg-transparent"
                    />
                    <span className="text-gray-300">|</span>
                    <input
                      type="date"
                      value={adsCustomRange.end}
                      onChange={e => setAdsCustomRange({ ...adsCustomRange, end: e.target.value })}
                      className="text-xs font-bold text-gray-700 outline-none bg-transparent"
                    />
                  </motion.div>
                )}

                <div className="bg-gray-100/50 p-1.5 rounded-[20px] flex gap-1">
                  {[
                    { id: 'ALL', label: 'Todos' },
                    { id: 'ACTIVE', label: 'Ativas' },
                    { id: 'PAUSED', label: 'Pausadas' }
                  ].map(status => (
                    <button
                      key={status.id}
                      onClick={() => setAdsStatusFilter(status.id as any)}
                      className={`px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all ${adsStatusFilter === status.id
                        ? 'bg-white text-gray-800 shadow-sm'
                        : 'text-gray-400 hover:text-gray-600'
                        }`}
                    >
                      {status.label}
                    </button>
                  ))}
                </div>

                <div className="bg-gray-100/50 p-1.5 rounded-[20px] flex gap-1">
                  {[
                    { id: 'ALL', label: 'Ver Tudo' },
                    { id: 'WITH_SPEND', label: 'Com Investimento' },
                    { id: 'NO_SPEND', label: 'Sem Investimento' }
                  ].map(spend => (
                    <button
                      key={spend.id}
                      onClick={() => setAdsSpendFilter(spend.id as any)}
                      className={`px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all ${adsSpendFilter === spend.id
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-400 hover:text-gray-600'
                        }`}
                    >
                      {spend.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Lógica de Filtragem de Dados */}
              {(() => {
                const now = new Date();
                const todayStr = now.toISOString().split('T')[0];
                const yesterdayStr = new Date(now.getTime() - 86400000).toISOString().split('T')[0];
                const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000).toISOString().split('T')[0];
                const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000).toISOString().split('T')[0];
                const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

                // Determinar o intervalo real (Início e Fim) para garantir que o gráfico mostre todos os dias
                let rangeStart = todayStr;
                let rangeEnd = todayStr;

                if (adsDateRange === 'yesterday') { rangeStart = yesterdayStr; rangeEnd = yesterdayStr; }
                else if (adsDateRange === 'last7') { rangeStart = sevenDaysAgo; rangeEnd = todayStr; }
                else if (adsDateRange === 'last30') { rangeStart = thirtyDaysAgo; rangeEnd = todayStr; }
                else if (adsDateRange === 'month') { rangeStart = monthStart; rangeEnd = todayStr; }
                else if (adsDateRange === 'custom') {
                  rangeStart = adsCustomRange.start || todayStr;
                  rangeEnd = adsCustomRange.end || todayStr;
                }

                const filteredInsights = metaInsights.filter(i => {
                  return i.data_referencia >= rangeStart && i.data_referencia <= rangeEnd;
                });

                const filteredCampaigns = metaCampaigns.filter(c => {
                  const matchSearch = c.nome.toLowerCase().includes(adsSearchTerm.toLowerCase());
                  const matchStatus = adsStatusFilter === 'ALL'
                    || (adsStatusFilter === 'ACTIVE' && c.status === 'ACTIVE')
                    || (adsStatusFilter === 'PAUSED' && (c.status === 'PAUSED' || c.status === 'ARCHIVED' || c.status === 'DELETED'));

                  // Filtro por Investimento (considerando o período selecionado)
                  const campInsights = filteredInsights.filter(i => i.campanha_id === c.id);
                  const campGasto = campInsights.reduce((sum, i) => sum + Number(i.gasto), 0);

                  const matchSpend = adsSpendFilter === 'ALL'
                    || (adsSpendFilter === 'WITH_SPEND' && campGasto > 0)
                    || (adsSpendFilter === 'NO_SPEND' && campGasto === 0);

                  return matchSearch && matchStatus && matchSpend;
                });

                const globalGasto = filteredInsights.reduce((sum, i) => sum + Number(i.gasto), 0);
                const globalLeads = filteredInsights.reduce((sum, i) => sum + Number(i.leads), 0);
                const globalCpl = globalLeads > 0 ? globalGasto / globalLeads : 0;
                const globalImpressoes = filteredInsights.reduce((sum, i) => sum + Number(i.impressoes), 0);
                const globalCliques = filteredInsights.reduce((sum, i) => sum + Number(i.cliques), 0);
                const globalCtr = globalImpressoes > 0 ? (globalCliques / globalImpressoes) * 100 : 0;

                // Gerar lista de TODOS os dias no intervalo selecionado para preencher lacunas no gráfico
                const allDatesInRange: string[] = [];
                try {
                  const s = rangeStart.includes('-') ? rangeStart : todayStr;
                  const e = rangeEnd.includes('-') ? rangeEnd : todayStr;

                  let current = new Date(s + 'T12:00:00');
                  const last = new Date(e + 'T12:00:00');

                  if (!isNaN(current.getTime()) && !isNaN(last.getTime())) {
                    // Se as datas forem válidas, itera entre elas
                    while (current <= last) {
                      allDatesInRange.push(current.toISOString().split('T')[0]);
                      current.setDate(current.getDate() + 1);
                      if (allDatesInRange.length > 366) break; // Trava de segurança para 1 ano
                    }
                  } else {
                    allDatesInRange.push(todayStr);
                  }
                } catch (err) {
                  allDatesInRange.push(todayStr);
                }

                // Se o intervalo for de apenas um dia (ex: hoje ou ontem), adicionamos o dia anterior para o gráfico ter linha
                if (allDatesInRange.length === 1) {
                  const onlyDate = allDatesInRange[0];
                  const prevDate = new Date(new Date(onlyDate + 'T12:00:00').getTime() - 86400000).toISOString().split('T')[0];
                  allDatesInRange.unshift(prevDate);
                }

                const chartData = allDatesInRange.map(date => {
                  const dayInsights = filteredInsights.filter(i => i.data_referencia === date);
                  const gasto = dayInsights.reduce((s, i) => s + Number(i.gasto), 0);
                  const leads = dayInsights.reduce((s, i) => s + Number(i.leads), 0);
                  const cliques = dayInsights.reduce((s, i) => s + Number(i.cliques), 0);
                  const impressoes = dayInsights.reduce((s, i) => s + Number(i.impressoes), 0);

                  return {
                    date,
                    formattedDate: new Date(date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
                    gasto,
                    leads,
                    cliques,
                    cpl: leads > 0 ? gasto / leads : 0,
                    ctr: impressoes > 0 ? (cliques / impressoes) * 100 : 0
                  };
                });

                return (
                  <>
                    {/* Gráfico de Performance Estratégico (Multi-Linhas) */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm mb-10 overflow-hidden relative group"
                    >
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                        <div>
                          <h3 className="text-xl font-black text-gray-800 tracking-tight flex items-center gap-2">
                            Performance Multidimensional
                            <span className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-black uppercase">Análise de Tendência</span>
                          </h3>
                          <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">Investimento vs Engajamento vs Conversão</p>
                        </div>
                        <div className="flex bg-gray-50/50 p-2 rounded-2xl border border-gray-100/50">
                          <div className="flex items-center gap-4 px-2">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-[#3b82f6]"></div>
                              <span className="text-[9px] font-black text-gray-500 uppercase">Investido</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-[#14b8a6]"></div>
                              <span className="text-[9px] font-black text-gray-500 uppercase">Leads</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-[#f59e0b]"></div>
                              <span className="text-[9px] font-black text-gray-500 uppercase">Cliques</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="h-[400px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 20 }}>
                            <CartesianGrid
                              strokeDasharray="0"
                              vertical={true}
                              horizontal={true}
                              stroke="#f1f5f9"
                              fillOpacity={0.4}
                            />
                            <XAxis
                              dataKey="formattedDate"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: '#64748b', fontSize: 10, fontWeight: 800 }}
                              dy={15}
                              interval={0}
                            />
                            {/* Eixo Esquerdo: Financeiro */}
                            <YAxis
                              yAxisId="left"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: '#3b82f6', fontSize: 10, fontWeight: 900 }}
                              tickFormatter={(val) => `R$ ${val}`}
                            />
                            {/* Eixo Direito: Volumes */}
                            <YAxis
                              yAxisId="right"
                              orientation="right"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: '#14b8a6', fontSize: 10, fontWeight: 900 }}
                            />
                            <Tooltip
                              contentStyle={{
                                borderRadius: '24px',
                                border: '1px solid #f1f5f9',
                                boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)',
                                padding: '20px'
                              }}
                              itemStyle={{ fontSize: '12px', fontWeight: 900, textTransform: 'uppercase', padding: '2px 0' }}
                              labelStyle={{ marginBottom: '12px', fontWeight: 900, color: '#0f172a', fontSize: '13px', borderBottom: '1px solid #f1f5f9', pb: '8px' }}
                              formatter={(value: any, name: string) => [
                                name.includes("Investido") ? `R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : value,
                                name
                              ]}
                            />
                            <Line
                              yAxisId="left"
                              type="linear"
                              dataKey="gasto"
                              name="Investido (R$)"
                              stroke="#3b82f6"
                              strokeWidth={3}
                              dot={{ r: 4, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }}
                              activeDot={{ r: 6, strokeWidth: 0 }}
                              animationDuration={1000}
                            />
                            <Line
                              yAxisId="right"
                              type="linear"
                              dataKey="leads"
                              name="Leads"
                              stroke="#14b8a6"
                              strokeWidth={3}
                              dot={{ r: 4, fill: '#14b8a6', strokeWidth: 2, stroke: '#fff' }}
                              activeDot={{ r: 6, strokeWidth: 0 }}
                              animationDuration={1200}
                            />
                            <Line
                              yAxisId="right"
                              type="linear"
                              dataKey="cliques"
                              name="Cliques"
                              stroke="#f59e0b"
                              strokeWidth={3}
                              dot={{ r: 4, fill: '#f59e0b', strokeWidth: 2, stroke: '#fff' }}
                              activeDot={{ r: 6, strokeWidth: 0 }}
                              animationDuration={1400}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Dashboard de KPIs Rápidos */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-10 pt-10 border-t border-gray-100/80">
                        <div className="p-5 rounded-3xl bg-blue-50/30 hover:bg-white hover:shadow-md transition-all border border-transparent hover:border-blue-100 flex flex-col justify-between group">
                          <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-2 group-hover:text-blue-600">CPL Médio</p>
                          <p className="text-2xl font-black text-blue-700">R$ {globalCpl.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        </div>
                        <div className="p-5 rounded-3xl bg-teal-50/30 hover:bg-white hover:shadow-md transition-all border border-transparent hover:border-teal-100 flex flex-col justify-between group">
                          <p className="text-[10px] font-black text-teal-400 uppercase tracking-[0.2em] mb-2 group-hover:text-teal-600">Conv. Lead</p>
                          <p className="text-2xl font-black text-teal-700">{(globalLeads / (globalCliques || 1) * 100).toFixed(2)}%</p>
                        </div>
                        <div className="p-5 rounded-3xl bg-orange-50/30 hover:bg-white hover:shadow-md transition-all border border-transparent hover:border-orange-100 flex flex-col justify-between group">
                          <p className="text-[10px] font-black text-orange-400 uppercase tracking-[0.2em] mb-2 group-hover:text-orange-600">CTR Médio</p>
                          <p className="text-2xl font-black text-orange-700">{globalCtr.toFixed(2)}%</p>
                        </div>
                        <div className="p-5 rounded-3xl bg-purple-50/30 hover:bg-white hover:shadow-md transition-all border border-transparent hover:border-purple-100 flex flex-col justify-between group">
                          <p className="text-[10px] font-black text-purple-400 uppercase tracking-[0.2em] mb-2 group-hover:text-purple-600">CPC Médio</p>
                          <p className="text-2xl font-black text-purple-700">R$ {(globalGasto / (globalCliques || 1)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        </div>
                      </div>
                    </motion.div>
                    {/* Resumo Global Dinâmico */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
                      {[
                        { label: 'Investimento', value: `R$ ${globalGasto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, icon: <Database className="w-4 h-4" />, color: 'blue' },
                        { label: 'Leads', value: globalLeads, icon: <Users className="w-4 h-4" />, color: 'green' },
                        { label: 'CPL', value: `R$ ${globalCpl.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, icon: <Target className="w-4 h-4" />, color: 'purple' },
                        { label: 'CTR Médio', value: `${globalCtr.toFixed(2)}%`, icon: <ExternalLink className="w-4 h-4" />, color: 'orange' }
                      ].map((stat, i) => (
                        <div key={i} className={`bg-white p-6 rounded-3xl border border-gray-100 shadow-sm relative overflow-hidden group`}>
                          <div className={`absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 bg-${stat.color}-50 rounded-full opacity-50 group-hover:scale-110 transition-transform`}></div>
                          <div className="relative z-10 text-gray-400 mb-3 flex items-center gap-2">
                            <span className={`p-1.5 rounded-lg bg-${stat.color}-50 text-${stat.color}-500`}>{stat.icon}</span>
                            <span className="text-[10px] font-black uppercase tracking-widest">{stat.label}</span>
                          </div>
                          <div className="relative z-10 text-2xl font-black text-gray-800">{stat.value}</div>
                        </div>
                      ))}
                    </div>

                    {/* Feed de Campanhas (Nível 1) */}
                    <div className="space-y-4">
                      {filteredCampaigns.length === 0 ? (
                        <div className="bg-white p-20 rounded-[40px] border-2 border-dashed border-gray-100 text-center">
                          <Target className="w-10 h-10 text-gray-200 mx-auto mb-4" />
                          <p className="text-gray-400 font-bold">Nenhuma campanha atende aos filtros atuais.</p>
                        </div>
                      ) : (
                        filteredCampaigns.map((camp, idx) => {
                          const campInsights = filteredInsights.filter(i => i.campanha_id === camp.id);
                          const campGasto = campInsights.reduce((sum, i) => sum + Number(i.gasto), 0);
                          const campLeads = campInsights.reduce((sum, i) => sum + Number(i.leads), 0);
                          const campCpl = campLeads > 0 ? campGasto / campLeads : 0;
                          const isExpanded = expandedCampaign === camp.id;
                          const campCreatives = metaCreatives.filter(c => c.campanha_id === camp.id);

                          // Agrupar por Conjunto de Anúncios (Nível 2)
                          const adSets = Array.from(new Set(campCreatives.map(c => c.adset_id))).map(adsetId => {
                            const sample = campCreatives.find(c => c.adset_id === adsetId);
                            return {
                              id: adsetId,
                              nome: sample?.adset_nome || 'Conjunto sem nome',
                              ads: campCreatives.filter(c => c.adset_id === adsetId)
                            };
                          });

                          return (
                            <motion.div
                              key={camp.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: idx * 0.03 }}
                              className={`bg-white rounded-3xl border transition-all ${isExpanded ? 'border-blue-500 shadow-xl' : 'border-gray-50 hover:border-gray-200 shadow-sm'}`}
                            >
                              {/* Card da Campanha */}
                              <div
                                className="p-6 cursor-pointer flex flex-wrap md:flex-nowrap items-center justify-between gap-6"
                                onClick={() => {
                                  setExpandedCampaign(isExpanded ? null : camp.id);
                                  setExpandedAdSet(null); // Reset adset expansion
                                }}
                              >
                                <div className="flex items-center gap-4 min-w-[200px]">
                                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${camp.status === 'ACTIVE' ? 'bg-green-50 text-green-500' : 'bg-gray-50 text-gray-300'}`}>
                                    <Target className="w-6 h-6" />
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-gray-800 text-sm line-clamp-1">{camp.nome}</h4>
                                    <div className="flex items-center gap-2 mt-1">
                                      <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${camp.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                        {camp.status}
                                      </span>
                                      <span className="text-[9px] text-gray-400 font-bold uppercase tracking-tighter">{adSets.length} Conjuntos</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex-1 grid grid-cols-3 gap-8 px-6 border-l border-gray-50">
                                  <div>
                                    <p className="text-[9px] font-bold text-gray-400 uppercase">Investido</p>
                                    <p className="text-sm font-black text-gray-700">R$ {campGasto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                                  </div>
                                  <div>
                                    <p className="text-[9px] font-bold text-gray-400 uppercase">Leads</p>
                                    <p className="text-sm font-black text-gray-700">{campLeads}</p>
                                  </div>
                                  <div>
                                    <p className="text-[9px] font-bold text-blue-400 uppercase">CPL</p>
                                    <p className="text-sm font-black text-blue-600">R$ {campCpl.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                                  </div>
                                </div>

                                <ChevronRight className={`w-5 h-5 text-gray-300 transition-transform ${isExpanded ? 'rotate-90 text-blue-500' : ''}`} />
                              </div>

                              {/* Lista de Conjuntos (Nível 2) */}
                              <AnimatePresence>
                                {isExpanded && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="px-6 pb-6 overflow-hidden bg-gray-50/30 border-t border-gray-100"
                                  >
                                    <div className="mt-6 space-y-3">
                                      {adSets.map(adset => {
                                        const isAdSetExpanded = expandedAdSet === adset.id;
                                        return (
                                          <div key={adset.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                            <div
                                              className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
                                              onClick={() => setExpandedAdSet(isAdSetExpanded ? null : adset.id)}
                                            >
                                              <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-500 flex items-center justify-center">
                                                  <Users className="w-4 h-4" />
                                                </div>
                                                <div>
                                                  <p className="text-xs font-bold text-gray-700">{adset.nome}</p>
                                                  <p className="text-[9px] text-gray-400 font-medium uppercase">{adset.ads.length} Anúncios</p>
                                                </div>
                                              </div>
                                              <ChevronRight className={`w-4 h-4 text-gray-300 transition-transform ${isAdSetExpanded ? 'rotate-90 text-blue-500' : ''}`} />
                                            </div>

                                            {/* Lista de Anúncios (Nível 3) */}
                                            <AnimatePresence>
                                              {isAdSetExpanded && (
                                                <motion.div
                                                  initial={{ height: 0, opacity: 0 }}
                                                  animate={{ height: 'auto', opacity: 1 }}
                                                  exit={{ height: 0, opacity: 0 }}
                                                  className="p-4 bg-gray-50/50 border-t border-gray-50"
                                                >
                                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                    {adset.ads.map(ad => (
                                                      <div key={ad.id} className="bg-white p-3 rounded-xl border border-gray-100 flex gap-3 shadow-sm">
                                                        <div className="w-14 h-14 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                                                          {ad.thumbnail_url || ad.imagem_url ? (
                                                            <img src={ad.thumbnail_url || ad.imagem_url} alt="" className="w-full h-full object-cover" />
                                                          ) : <ExternalLink className="w-4 h-4 m-5 text-gray-300" />}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                          <p className="text-[10px] font-bold text-gray-800 line-clamp-1">{ad.ad_nome}</p>
                                                          <p className="text-[9px] text-gray-500 line-clamp-2 mt-1 leading-tight">"{ad.titulo || ad.corpo || 'Sem texto'}"</p>
                                                          <div className="mt-2 flex items-center gap-1.5">
                                                            <span className={`w-1.5 h-1.5 rounded-full ${ad.status === 'ACTIVE' ? 'bg-green-500' : 'bg-gray-300'}`}></span>
                                                            <span className="text-[8px] font-black text-gray-400 uppercase">{ad.status}</span>
                                                          </div>
                                                        </div>
                                                      </div>
                                                    ))}
                                                  </div>
                                                </motion.div>
                                              )}
                                            </AnimatePresence>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.div>
                          );
                        })
                      )}
                    </div>
                  </>
                );
              })()}
            </motion.section>
          ) : activeTab === 'custom-fields' ? (
            <motion.section
              key="custom-fields"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-8 max-w-4xl mx-auto"
            >
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Configuração de Atributos</h2>
              <p className="text-sm text-gray-500 mb-6">Personalize os dados que você deseja coletar de seus leads.</p>

              <div className="bg-white p-6 rounded-2xl border border-gray-100 mb-8 shadow-sm">
                <h3 className="text-xs font-bold uppercase text-gray-400 mb-4 tracking-wider">
                  {fieldForm.id ? 'Editando Atributo' : 'Novo Atributo'}
                </h3>
                <form onSubmit={handleFieldSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">Rótulo do Campo</label>
                      <input
                        type="text"
                        value={fieldForm.label}
                        onChange={e => setFieldForm({ ...fieldForm, label: e.target.value })}
                        placeholder="Ex: Origem, Cargo, Telefone"
                        className="w-full border border-gray-200 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-gray-400 ml-1">Tipo de Dado</label>
                      <select
                        value={fieldForm.type}
                        onChange={e => setFieldForm({ ...fieldForm, type: e.target.value })}
                        className="w-full border border-gray-200 p-2.5 rounded-xl bg-white outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                      >
                        <option value="text">Texto Simples</option>
                        <option value="tel">Telefone/WhatsApp</option>
                        <option value="number">Número</option>
                        <option value="date">Data</option>
                        <option value="select">Menu Suspenso (Dropdown)</option>
                      </select>
                    </div>
                  </div>

                  {fieldForm.type === 'select' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="overflow-hidden"
                    >
                      <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase">Opções do Menu (Separadas por vírgula)</label>
                      <input
                        type="text"
                        value={fieldForm.options}
                        onChange={e => setFieldForm({ ...fieldForm, options: e.target.value })}
                        placeholder="Ex: Instagram, WhatsApp, Indicação"
                        className="w-full border border-gray-200 p-2.5 rounded-xl outline-none mt-1 focus:ring-2 focus:ring-blue-500/20 transition-all"
                        required={fieldForm.type === 'select'}
                      />
                    </motion.div>
                  )}

                  <div className="flex gap-3">
                    {fieldForm.id && (
                      <button
                        type="button"
                        onClick={() => setFieldForm({ id: null, label: '', type: 'text', options: '' })}
                        className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold hover:bg-gray-200 transition-all"
                      >
                        Cancelar
                      </button>
                    )}
                    <button
                      type="submit"
                      className="flex-1 bg-gray-900 text-white py-3 rounded-xl font-bold hover:bg-black transition-all flex items-center justify-center gap-2"
                    >
                      <Plus className="w-5 h-5" /> {fieldForm.id ? 'Atualizar Atributo' : 'Criar Atributo'}
                    </button>
                  </div>
                </form>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {fields.map(field => (
                  <motion.div
                    layout
                    key={field.id}
                    className="bg-white p-4 rounded-xl border border-gray-100 flex justify-between items-center shadow-sm hover:border-blue-200 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-gray-50 rounded-lg text-gray-400 group-hover:text-blue-500 transition-colors">
                        <Settings2 className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-sm font-bold text-gray-700">{field.label}</span>
                        <div className="text-[10px] text-gray-400 font-mono uppercase">{field.type}</div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => editField(field)}
                        className="text-gray-300 hover:text-blue-500 p-2 rounded-lg hover:bg-blue-50 transition-all"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteField(field.id)}
                        className="text-gray-300 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 transition-all"
                      >
                        <XCircle className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.section>
          ) : activeTab === 'settings' ? (
            <motion.section
              key="settings"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="p-8 max-w-4xl mx-auto"
            >
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-gray-800">Configurações do Sistema</h2>
                <p className="text-sm text-gray-500">Gerencie tokens de acesso e integrações com webhooks.</p>
              </div>

              <div className="space-y-6">
                {/* Bearer Token */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-800">Disparador</h3>
                      <p className="text-xs text-gray-500">Autenticação para serviços externos.</p>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase">Bearer Token</label>
                    <div className="relative mt-1">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                      <input
                        type="password"
                        value={settings.auth_bearer}
                        onChange={(e) => updateSetting('auth_bearer', e.target.value)}
                        placeholder="Insira o seu Bearer Token"
                        className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/10 focus:bg-white transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* N8N Webhooks */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                        <Database className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-800">URLs de Webhook N8N</h3>
                        <p className="text-xs text-gray-500">Configure diferentes integrações por URL.</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        const name = prompt("Nome da Integração:");
                        const url = prompt("URL do Webhook:");
                        if (name && url) {
                          const newWebhooks = [...(settings.n8n_webhooks || []), { id: Date.now().toString(), name, url }];
                          updateSetting('n8n_webhooks', newWebhooks);
                        }
                      }}
                      className="px-4 py-2 bg-purple-50 text-purple-700 rounded-xl text-xs font-bold hover:bg-purple-100 transition-all flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" /> Nova URL
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(!settings.n8n_webhooks || settings.n8n_webhooks.length === 0) ? (
                      <div className="text-center py-8 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                        <p className="text-sm text-gray-400">Nenhum webhook configurado.</p>
                      </div>
                    ) : (
                      settings.n8n_webhooks.map((hook: any) => (
                        <div key={hook.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100 group">
                          <div className="flex items-center gap-4">
                            <div className="p-2 bg-white rounded-lg shadow-sm">
                              <ExternalLink className="w-4 h-4 text-purple-500" />
                            </div>
                            <div>
                              <div className="text-sm font-bold text-gray-700">{hook.name}</div>
                              <div className="text-[10px] text-gray-400 truncate max-w-[300px]">{hook.url}</div>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              if (confirm("Remover esta URL?")) {
                                const newWebhooks = settings.n8n_webhooks.filter((h: any) => h.id !== hook.id);
                                updateSetting('n8n_webhooks', newWebhooks);
                              }
                            }}
                            className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </motion.section>
          ) : null}
        </AnimatePresence>
      </main >

      {/* Import Modal */}
      <AnimatePresence>
        {
          showImportModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-800">Mapeamento de Colunas</h3>
                      <p className="text-xs text-gray-500">Relacione as colunas do seu arquivo com os campos do CRM.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setShowImportModal(false);
                      setMappingMode(false);
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1">
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4 text-[10px] font-bold uppercase text-gray-400 px-2 mb-2">
                      <span>Coluna no Arquivo</span>
                      <span>Exemplo de Dado</span>
                      <span>Mapear para</span>
                    </div>

                    <div className="space-y-2">
                      {importHeaders.map(header => (
                        <div key={header} className="grid grid-cols-3 gap-4 items-center p-3 bg-gray-50 rounded-xl border border-gray-100 hover:bg-white hover:shadow-sm transition-all group">
                          <span className="text-sm font-semibold text-gray-700 truncate" title={header}>{header}</span>
                          <span className="text-[11px] text-gray-400 truncate bg-gray-100/50 px-2 py-1 rounded-md group-hover:bg-gray-50 transition-colors italic">
                            {importRows[0]?.[header] || '-'}
                          </span>
                          <select
                            value={mapping[header] || ''}
                            onChange={async (e) => {
                              const val = e.target.value;
                              if (val === 'CREATE_NEW') {
                                const label = prompt("Nome do novo atributo:");
                                if (label) {
                                  const key = label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, '_');
                                  const res = await fetch('/api/fields', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ label, type: 'text', key })
                                  });
                                  if (res.ok) {
                                    await fetchData();
                                    setMapping(prev => ({ ...prev, [header]: key }));
                                    return;
                                  }
                                }
                              }
                              setMapping({ ...mapping, [header]: val });
                            }}
                            className={`w-full border p-2 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500/10 transition-all ${!mapping[header] ? 'border-gray-200 text-gray-400 italic' : 'border-blue-200 text-blue-700 font-bold'
                              }`}
                          >
                            <option value="">❌ Ignorar Coluna</option>
                            <optgroup label="Campos Principais" className="font-bold text-gray-900 not-italic">
                              <option value="name">Nome Completo</option>
                              <option value="email">E-mail</option>
                              <option value="status">Status</option>
                            </optgroup>
                            {fields.length > 0 && (
                              <optgroup label="Atributos Personalizados" className="font-bold text-gray-900 not-italic">
                                {fields.map(f => (
                                  <option key={f.id} value={f.key}>{f.label}</option>
                                ))}
                              </optgroup>
                            )}
                            <optgroup label="Ações" className="font-bold text-gray-900 not-italic">
                              <option value="CREATE_NEW">+ Criar Novo Atributo...</option>
                            </optgroup>
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-3">
                    <div className="text-blue-600 mt-0.5"><CheckCircle2 className="w-4 h-4" /></div>
                    <p className="text-xs text-blue-700 leading-relaxed">
                      <strong>Dica:</strong> Certifique-se de que os campos obrigatórios (Nome e E-mail) estejam mapeados para garantir uma importação correta.
                    </p>
                  </div>
                </div>

                <div className="p-6 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
                  <button
                    onClick={async () => {
                      setLoading(true);
                      try {
                        const getBestMatch = (value: string, options: string[]) => {
                          if (!value || !options || options.length === 0) return value;
                          const val = String(value).toLowerCase().trim();
                          if (!val) return value;

                          // 1. Exact match
                          const exact = options.find(o => o.toLowerCase().trim() === val);
                          if (exact) return exact;

                          // 2. Starts with (e.g., "Med" -> "Medicina")
                          const startsWith = options.find(o => o.toLowerCase().trim().startsWith(val));
                          if (startsWith) return startsWith;

                          // 3. Option contains the value
                          const contains = options.find(o => o.toLowerCase().trim().includes(val));
                          if (contains) return contains;

                          // 4. Value contains the option (e.g., "Direito Noturno" -> "Direito")
                          const valueContains = options.find(o => val.includes(o.toLowerCase().trim()));
                          if (valueContains) return valueContains;

                          return value;
                        };

                        const contacts = importRows.map(row => {
                          const contact: any = { name: '', email: '', status: 'Novo', custom_fields: {} };
                          Object.entries(mapping).forEach(([header, fieldKey]) => {
                            if (!fieldKey) return;
                            let val = (row as any)[header];
                            if (val === undefined || val === null) val = '';

                            // Fuzzy match for select fields
                            const fieldDef = fields.find(f => f.key === fieldKey);
                            if (fieldDef && fieldDef.type === 'select' && fieldDef.options) {
                              val = getBestMatch(val, fieldDef.options);
                            }

                            if (fieldKey === 'name') contact.name = String(val).trim();
                            else if (fieldKey === 'email') contact.email = String(val).toLowerCase().trim();
                            else if (fieldKey === 'status') contact.status = val || 'Novo';
                            else contact.custom_fields[fieldKey as string] = val;
                          });

                          // Fallback for name
                          if (!contact.name && contact.email) {
                            contact.name = contact.email.split('@')[0];
                          } else if (!contact.name) {
                            contact.name = 'Contato Externo';
                          }

                          return contact;
                        });

                        if (mappingMode) {
                          setCampaignForm(prev => ({ ...prev, contacts }));
                          setMappingMode(false);
                          if (externalSaveToCRM) {
                            for (const c of contacts) {
                              if (!c.email) continue;
                              await fetch('/api/leads', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(c)
                              });
                            }
                            fetchData();
                          }
                          setShowImportModal(false);
                        } else {
                          // Original import logic
                          for (const c of contacts) {
                            if (!c.email) continue;
                            await fetch('/api/leads', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(c)
                            });
                          }
                          await fetchData();
                          setShowImportModal(false);
                        }
                        alert("Processamento concluído com sucesso!");
                      } catch (err) {
                        console.error("Erro no processamento:", err);
                        alert("Erro ao processar contatos.");
                      } finally {
                        setLoading(false);
                      }
                    }}
                    className="px-8 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 shadow-lg shadow-blue-500/20 disabled:opacity-50"
                    disabled={loading}
                  >
                    {loading ? 'Processando...' : 'Confirmar e Concluir'}
                  </button>
                </div>
              </motion.div>
            </div>
          )
        }
      </AnimatePresence >
    </div >
  );
}
