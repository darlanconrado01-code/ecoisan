import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function checkData() {
    const { count: campCount, error: err1 } = await supabase.from("meta_campanhas").select("*", { count: 'exact', head: true });
    const { count: insCount, error: err2 } = await supabase.from("meta_insights").select("*", { count: 'exact', head: true });
    const { count: creCount, error: err3 } = await supabase.from("meta_criativos").select("*", { count: 'exact', head: true });

    console.log("Meta Campanhas:", campCount, err1);
    console.log("Meta Insights:", insCount, err2);
    console.log("Meta Criativos:", creCount, err3);

    const { data: insights } = await supabase.from("meta_insights").select("*").limit(5);
    console.log("Sample Insights:", JSON.stringify(insights, null, 2));

    const { data: campaigns } = await supabase.from("meta_campanhas").select("*").limit(5);
    console.log("Sample Campaigns:", JSON.stringify(campaigns, null, 2));
}

checkData();
