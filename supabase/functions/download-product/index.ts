import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKET = "products";
const SIGNED_URL_EXPIRES_SECONDS = 300;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function getSupabaseAdmin() {
  const url = Deno.env.get("SUPABASE_URL")!;
  let secretKey: string | undefined;
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (secretKeysRaw) {
    try {
      const parsed = JSON.parse(secretKeysRaw);
      secretKey = parsed["default"];
    } catch {
      // fall through
    }
  }
  if (!secretKey) {
    secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (!secretKey) {
    throw new Error("Missing server API key configuration");
  }
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "GET") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const reqUrl = new URL(req.url);
  const token = (reqUrl.searchParams.get("token") || "").trim();
  if (!/^[a-f0-9]{48}$/.test(token)) {
    return jsonResponse({ error: "Invalid or missing download token." }, 403);
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("file_name, payment_status")
      .eq("download_token", token)
      .maybeSingle();

    if (error) {
      console.error("download-product query failed:", error);
      return jsonResponse({ error: "Could not verify download link." }, 500);
    }
    if (!order || order.payment_status === "refunded") {
      return jsonResponse({ error: "Invalid or expired download link." }, 403);
    }

    const { data: signed, error: signErr } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUrl(order.file_name, SIGNED_URL_EXPIRES_SECONDS, {
        download: order.file_name,
      });

    if (signErr || !signed?.signedUrl) {
      console.error("createSignedUrl failed:", signErr);
      return jsonResponse(
        {
          error:
            "Product file is not available yet. Please upload realistic-3d-explainers.skill.zip to the private 'products' bucket in Supabase Storage.",
        },
        404
      );
    }

    return new Response(null, {
      status: 302,
      headers: {
        ...corsHeaders,
        Location: signed.signedUrl,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("download-product error:", err);
    return jsonResponse({ error: "Server error while preparing download." }, 500);
  }
});
