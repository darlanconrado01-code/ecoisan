import express from "express";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import path from "path";
import fs from "fs";
import "dotenv/config";

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.warn("Supabase environment variables (SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY) are missing. Backend will not work correctly.");
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

// Função auxiliar para rodar SQL dinâmico via RPC (Ponte de Gestão)
async function runSQL(sql: string) {
  try {
    const { error } = await supabase.rpc('exec_sql', { sql_query: sql });
    if (error) {
      console.warn("Aviso: Falha ao executar SQL remoto (Ponte RPC). Talvez a função 'exec_sql' não tenha sido criada no Supabase ainda.", error.message);
      return false;
    }
    return true;
  } catch (e) {
    return false;
  }
}

async function ensureColumnExists(columnName: string) {
  console.log(`Garantindo que a coluna '${columnName}' exista...`);
  const success = await runSQL(`ALTER TABLE leads ADD COLUMN IF NOT EXISTS "${columnName}" TEXT;`);
  if (success) console.log(`✅ Coluna '${columnName}' verificada/criada.`);
  else console.warn(`❌ Falha ao garantir coluna '${columnName}'. Verifique a função exec_sql no Supabase.`);
}

async function syncAllColumns() {
  console.log("🔄 Iniciando sincronização de colunas com o banco...");
  try {
    const { data: fields, error } = await supabase.from("field_definitions").select("key");
    if (error) throw error;

    if (fields) {
      for (const field of fields) {
        await ensureColumnExists(field.key);
      }
    }
    console.log("✨ Sincronização concluída.");
  } catch (error) {
    console.error("Erro ao sincronizar colunas:", error);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Sincroniza as colunas em segundo plano para não travar o boot do servidor
  syncAllColumns().catch(err => console.error("Erro na sincronização inicial:", err));

  // API Routes

  // Campaigns
  app.get("/api/campaigns", async (req, res) => {
    try {
      const { data, error } = await supabase
        .from("campaigns")
        .select("*")
        .order("createdAt", { ascending: false });

      if (error) {
        console.error("Erro em GET /api/campaigns:", error.message);
        throw error;
      }
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get("/api/campaigns/:id", async (req, res) => {
    try {
      const { data: campaign, error: campaignError } = await supabase
        .from("campaigns")
        .select("*")
        .eq("id", req.params.id)
        .single();

      if (campaignError) return res.status(404).json({ error: "Campaign not found" });

      const { data: results, error: resultsError } = await supabase
        .from("campaign_results")
        .select("*")
        .eq("campaign_id", req.params.id);

      if (resultsError) throw resultsError;

      res.json({ ...campaign, results });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post("/api/campaigns", async (req, res) => {
    try {
      const { name, type, total_contacts } = req.body;
      const { data, error } = await supabase
        .from("campaigns")
        .insert({
          name,
          type,
          status: 'draft',
          total_contacts,
          sent_count: 0,
          error_count: 0,
          createdAt: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;
      res.json({ id: data.id });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post("/api/campaigns/:id/results", async (req, res) => {
    try {
      const { results, status } = req.body;
      const campaignId = req.params.id;

      let success = 0;
      let errorCount = 0;

      const resultsToInsert = results.map((r: any) => {
        if (r.status === 'success') success++;
        else errorCount++;

        return {
          campaign_id: campaignId,
          contact_name: r.name,
          contact_email: r.email,
          status: r.status,
          error_message: r.error || null,
          createdAt: new Date().toISOString()
        };
      });

      // Insert results in bulk
      const { error: resultsError } = await supabase
        .from("campaign_results")
        .insert(resultsToInsert);

      if (resultsError) throw resultsError;

      // Update campaign status
      const { error: campaignError } = await supabase
        .from("campaigns")
        .update({
          sent_count: success,
          error_count: errorCount,
          status: status
        })
        .eq("id", campaignId);

      if (campaignError) throw campaignError;

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.delete("/api/campaigns/:id", async (req, res) => {
    try {
      const campaignId = req.params.id;
      // Deleted campaign will cascade to results if SQL is configured with ON DELETE CASCADE
      const { error } = await supabase
        .from("campaigns")
        .delete()
        .eq("id", campaignId);

      if (error) throw error;
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Meta Ads integration
  app.get("/api/meta/campaigns", async (req, res) => {
    try {
      const { data, error } = await supabase
        .from("meta_campanhas")
        .select("*")
        .order("atualizado_em", { ascending: false });

      if (error) throw error;
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get("/api/meta/insights", async (req, res) => {
    try {
      const { data, error } = await supabase
        .from("meta_insights")
        .select("*")
        .order("data_referencia", { ascending: false });

      if (error) throw error;
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get("/api/meta/creatives", async (req, res) => {
    try {
      const { data, error } = await supabase
        .from("meta_criativos")
        .select("*")
        .order("atualizado_em", { ascending: false });

      if (error) throw error;
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Field Definitions
  app.get("/api/fields", async (req, res) => {
    try {
      const { data, error } = await supabase
        .from("field_definitions")
        .select("*")
        .order("createdAt", { ascending: true });

      if (error) {
        console.error("Erro em GET /api/fields:", error.message);
        throw error;
      }
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post("/api/fields", async (req, res) => {
    try {
      const { label, type, key, options } = req.body;

      // Ao criar um campo, tentamos criar a coluna automaticamente
      await ensureColumnExists(key);

      const { data, error } = await supabase
        .from("field_definitions")
        .insert({
          label,
          type,
          key,
          options: options || null,
          createdAt: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;
      res.json({ id: data.id });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.delete("/api/fields/:id", async (req, res) => {
    try {
      const { error } = await supabase
        .from("field_definitions")
        .delete()
        .eq("id", req.params.id);

      if (error) throw error;
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put("/api/fields/:id", async (req, res) => {
    try {
      const { label, type, options } = req.body;
      const { error } = await supabase
        .from("field_definitions")
        .update({
          label,
          type,
          options: options || null
        })
        .eq("id", req.params.id);

      if (error) throw error;
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Leads
  app.get("/api/leads", async (req, res) => {
    try {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .order("updatedAt", { ascending: false });

      if (error) {
        console.error("Erro em GET /api/leads:", error.message);
        throw error;
      }
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post("/api/leads", async (req, res) => {
    console.log("Tentando criar lead:", req.body);
    try {
      const { name, email, status, custom_fields } = req.body;
      const now = new Date().toISOString();

      // Criar objeto de inserção com campos básicos
      const insertData: any = {
        name,
        email,
        status,
        createdAt: now,
        updatedAt: now
      };

      // Achatar campos personalizados para virarem colunas REAIS
      // Se a coluna não existir, o Supabase retornará erro e o frontend avisará.
      if (custom_fields) {
        Object.entries(custom_fields).forEach(([key, value]) => {
          insertData[key] = value;
        });
      }

      console.log("Enviando para o banco (Colunas Dinâmicas):", insertData);

      const { data, error } = await supabase
        .from("leads")
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error("Erro ao inserir lead:", error.message);

        // Auto-healing: se a coluna faltar, tentamos criar via RPC e repetir
        if (error.message.includes("column") && error.message.includes("does not exist")) {
          const match = error.message.match(/column "(.+)" of relation/);
          const missingCol = match ? match[1] : null;

          if (missingCol) {
            console.log(`Auto-healing: Criando coluna faltante '${missingCol}'...`);
            const created = await runSQL(`ALTER TABLE leads ADD COLUMN IF NOT EXISTS "${missingCol}" TEXT;`);

            if (created) {
              console.log("Auto-healing sucesso! Tentando salvar novamente...");
              const secondAttempt = await supabase.from("leads").insert(insertData).select().single();
              if (!secondAttempt.error) return res.json({ id: secondAttempt.data.id });
            }
          }

          return res.status(500).json({
            error: `A coluna '${missingCol}' não existe. Tentei criar automaticamente, mas falhou. Verifique se a função RPC 'exec_sql' existe no Supabase.`
          });
        }
        return res.status(500).json({ error: error.message });
      }

      res.json({ id: data.id });
    } catch (error) {
      console.error("Erro interno no servidor:", error);
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.put("/api/leads/:id", async (req, res) => {
    try {
      const { name, email, status, custom_fields } = req.body;

      const updateData: any = {
        name,
        email,
        status,
        updatedAt: new Date().toISOString()
      };

      if (custom_fields) {
        Object.entries(custom_fields).forEach(([key, value]) => {
          updateData[key] = value;
        });
      }

      const { error } = await supabase
        .from("leads")
        .update(updateData)
        .eq("id", req.params.id);

      if (error) {
        if (error.message.includes("column") && error.message.includes("does not exist")) {
          return res.status(500).json({
            error: `Erro: SQL desalinhado. Alguma coluna de campo personalizado não foi criada no Supabase.`
          });
        }
        throw error;
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.delete("/api/leads/:id", async (req, res) => {
    try {
      const { error } = await supabase
        .from("leads")
        .delete()
        .eq("id", req.params.id);

      if (error) throw error;
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // External APIs Proxy
  app.get("/api/external/tags", async (req, res) => {
    try {
      // Get the token from settings
      const { data: settingsData, error: settingsError } = await supabase
        .from("system_settings")
        .select("*")
        .eq("key", "auth_bearer")
        .single();

      const token = settingsData?.value;
      if (!token) {
        return res.status(400).json({ error: "Token de autorização (auth_bearer) não configurado." });
      }

      const response = await fetch('https://api-isanfgv.centralizezap.chat/api/tags?pageSize=50', {
        headers: {
          'accept': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return res.status(response.status).json({ error: "Erro na API externa", details: errorData });
      }

      const tags = await response.json();
      res.json(tags);
    } catch (error) {
      console.error("Erro ao buscar tags externas:", error);
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // System Settings
  app.get("/api/settings", async (req, res) => {
    try {
      const { data, error } = await supabase
        .from("system_settings")
        .select("*");
      if (error) throw error;

      const settings = data.reduce((acc: any, item: any) => {
        acc[item.key] = item.value;
        return acc;
      }, {});

      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post("/api/settings", async (req, res) => {
    try {
      const { key, value } = req.body;
      const { error } = await supabase
        .from("system_settings")
        .upsert({ key, value, updatedAt: new Date().toISOString() }, { onConflict: 'key' });

      if (error) throw error;
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Auth Bridge (Para ignorar confirmação de e-mail no self-hosted)
  app.post("/api/auth/signup", async (req, res) => {
    console.log("Recebido pedido de signup para:", req.body?.email);
    try {
      const { email, password } = req.body;
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true
      });

      if (error) {
        console.error("Erro no Supabase Auth Admin:", error.message);
        return res.status(500).json({ error: error.message });
      }

      console.log("Usuário criado com sucesso!");
      res.json({ success: true, user: data.user });
    } catch (error) {
      console.error("Erro interno no bridge de auth:", error);
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const __dirname = path.resolve();
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
