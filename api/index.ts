import express from "express";
import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const app = express();
app.use(express.json());

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

// Helper function for dynamic SQL via RPC
async function runSQL(sql: string) {
    try {
        const { error } = await supabase.rpc('exec_sql', { sql_query: sql });
        return !error;
    } catch (e) {
        return false;
    }
}

async function ensureColumnExists(columnName: string) {
    await runSQL(`ALTER TABLE leads ADD COLUMN IF NOT EXISTS "${columnName}" TEXT;`);
}

// API Routes (Copied from server.ts)

// Campaigns
app.get("/api/campaigns", async (req, res) => {
    try {
        const { data, error } = await supabase.from("campaigns").select("*").order("createdAt", { ascending: false });
        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

app.get("/api/campaigns/:id", async (req, res) => {
    try {
        const { data: campaign, error: campaignError } = await supabase.from("campaigns").select("*").eq("id", req.params.id).single();
        if (campaignError) return res.status(404).json({ error: "Campaign not found" });
        const { data: results, error: resultsError } = await supabase.from("campaign_results").select("*").eq("campaign_id", req.params.id);
        if (resultsError) throw resultsError;
        res.json({ ...campaign, results });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

app.post("/api/campaigns", async (req, res) => {
    try {
        const { name, type, total_contacts } = req.body;
        const { data, error } = await supabase.from("campaigns").insert({
            name, type, status: 'draft', total_contacts, sent_count: 0, error_count: 0, createdAt: new Date().toISOString()
        }).select().single();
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
        let success = 0, errorCount = 0;
        const resultsToInsert = results.map((r: any) => {
            if (r.status === 'success') success++; else errorCount++;
            return { campaign_id: campaignId, contact_name: r.name, contact_email: r.email, status: r.status, error_message: r.error || null, createdAt: new Date().toISOString() };
        });
        const { error: resultsError } = await supabase.from("campaign_results").insert(resultsToInsert);
        if (resultsError) throw resultsError;
        const { error: campaignError } = await supabase.from("campaigns").update({ sent_count: success, error_count: errorCount, status: status }).eq("id", campaignId);
        if (campaignError) throw campaignError;
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

app.delete("/api/campaigns/:id", async (req, res) => {
    try {
        const { error } = await supabase.from("campaigns").delete().eq("id", req.params.id);
        if (error) throw error;
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Meta Ads integration
app.get("/api/meta/campaigns", async (req, res) => {
    try {
        const { data, error } = await supabase.from("meta_campanhas").select("*").order("atualizado_em", { ascending: false });
        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

app.get("/api/meta/insights", async (req, res) => {
    try {
        const { data, error } = await supabase.from("meta_insights").select("*").order("data_referencia", { ascending: false });
        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

app.get("/api/meta/creatives", async (req, res) => {
    try {
        const { data, error } = await supabase.from("meta_criativos").select("*").order("atualizado_em", { ascending: false });
        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Field Definitions
app.get("/api/fields", async (req, res) => {
    try {
        const { data, error } = await supabase.from("field_definitions").select("*").order("createdAt", { ascending: true });
        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

app.post("/api/fields", async (req, res) => {
    try {
        const { label, type, key, options } = req.body;
        await ensureColumnExists(key);
        const { data, error } = await supabase.from("field_definitions").insert({
            label, type, key, options: options || null, createdAt: new Date().toISOString()
        }).select().single();
        if (error) throw error;
        res.json({ id: data.id });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

app.delete("/api/fields/:id", async (req, res) => {
    try {
        const { error } = await supabase.from("field_definitions").delete().eq("id", req.params.id);
        if (error) throw error;
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Leads
app.get("/api/leads", async (req, res) => {
    try {
        const { data, error } = await supabase.from("leads").select("*").order("updatedAt", { ascending: false });
        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

app.post("/api/leads", async (req, res) => {
    try {
        const { name, email, status, custom_fields } = req.body;
        const now = new Date().toISOString();
        const insertData: any = { name, email, status, createdAt: now, updatedAt: now };
        if (custom_fields) Object.entries(custom_fields).forEach(([k, v]) => { insertData[k] = v; });

        const { data, error } = await supabase.from("leads").insert(insertData).select().single();
        if (error && error.message.includes("column") && error.message.includes("does not exist")) {
            const match = error.message.match(/column "(.+)" of relation/);
            const missingCol = match ? match[1] : null;
            if (missingCol) {
                await ensureColumnExists(missingCol);
                const secondAttempt = await supabase.from("leads").insert(insertData).select().single();
                if (!secondAttempt.error) return res.json({ id: secondAttempt.data.id });
            }
        }
        if (error) throw error;
        res.json({ id: data.id });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Settings
app.get("/api/settings", async (req, res) => {
    try {
        const { data, error } = await supabase.from("system_settings").select("*");
        if (error) throw error;
        const settings = data.reduce((acc: any, item: any) => { acc[item.key] = item.value; return acc; }, {});
        res.json(settings);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

app.post("/api/settings", async (req, res) => {
    try {
        const { key, value } = req.body;
        const { error } = await supabase.from("system_settings").upsert({ key, value, updatedAt: new Date().toISOString() }, { onConflict: 'key' });
        if (error) throw error;
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Auth signup
app.post("/api/auth/signup", async (req, res) => {
    try {
        const { email, password } = req.body;
        const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
        if (error) throw error;
        res.json({ success: true, user: data.user });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

export default app;
