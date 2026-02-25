export interface FieldDefinition {
  id: string;
  label: string;
  type: string;
  key: string;
  options: string[] | null;
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  status: string;
  custom_fields: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

export interface Campaign {
  id: string;
  name: string;
  type: 'internal' | 'external';
  status: 'draft' | 'sending' | 'completed';
  total_contacts: number;
  sent_count: number;
  error_count: number;
  createdAt: string;
}

export interface CampaignResult {
  id: string;
  campaign_id: string;
  contact_name: string;
  contact_email: string;
  status: 'success' | 'error';
  error_message: string | null;
  createdAt: string;
}
export interface N8NWebhook {
  id: string;
  name: string;
  url: string;
}

export interface SystemSettings {
  auth_bearer: string;
  n8n_webhooks: N8NWebhook[];
}

export interface MetaCampaign {
  id: string;
  nome: string;
  status: string;
  objetivo: string;
  orcamento_diario: number;
  orcamento_vitalicio: number;
  inicio: string;
  fim: string;
  atualizado_em: string;
}

export interface MetaInsight {
  id: string;
  campanha_id: string;
  data_referencia: string;
  impressoes: number;
  cliques: number;
  gasto: number;
  cpc: number;
  cpm: number;
  ctr: number;
  leads: number;
  cpl: number;
  criado_em: string;
}

export interface MetaCreative {
  id: string;
  campanha_id: string;
  adset_id: string;
  adset_nome: string;
  ad_nome: string;
  status: string;
  titulo: string;
  corpo: string;
  imagem_url: string;
  thumbnail_url: string;
  atualizado_em: string;
}
