import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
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
  return {
    url,
    client: createClient(url, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    const paymentId = String(body.paymentId || "").trim();

    if (!email || !paymentId) {
      return jsonResponse({ error: "Enter both your email and payment ID." }, 400);
    }
    if (!/^[a-zA-Z0-9_-]{4,80}$/.test(paymentId)) {
      return jsonResponse(
        { error: "No matching order found. Check the email and payment ID used at checkout." },
        404
      );
    }

    const { url, client: supabaseAdmin } = getSupabaseAdmin();

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("email, payment_id, licence, download_token, file_name, file_size, payment_status")
      .eq("email", email)
      .ilike("payment_id", paymentId)
      .maybeSingle();

    if (error) {
      console.error("lookup-order query failed:", error);
      return jsonResponse({ error: "Could not look up order. Please try again." }, 500);
    }
    if (!order || order.payment_status === "refunded") {
      return jsonResponse(
        { error: "No matching order found. Check the email and payment ID used at checkout." },
        404
      );
    }

    return jsonResponse({
      email: order.email,
      paymentId: order.payment_id,
      licence: order.licence,
      fileName: order.file_name,
      fileSize: order.file_size,
      downloadUrl: `${url}/functions/v1/download-product?token=${order.download_token}`,
    });
  } catch (err) {
    console.error("lookup-order error:", err);
    return jsonResponse({ error: "Invalid request." }, 400);
  }
});
