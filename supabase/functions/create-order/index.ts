import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKET = "products";
const PRODUCT_FILENAME = "realistic-3d-explainers.skill.zip";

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

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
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
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: "Please enter a valid email address." }, 400);
    }

    const { url, client: supabaseAdmin } = getSupabaseAdmin();

    // Before going live, verify the Razorpay/Stripe payment signature here
    // and set payment_status to 'paid' before inserting the order row.
    let fileSize: number | null = null;
    const { data: files } = await supabaseAdmin.storage
      .from(BUCKET)
      .list("", { limit: 10, search: PRODUCT_FILENAME });
    const match = files?.find((f) => f.name === PRODUCT_FILENAME);
    if (match && typeof match.metadata?.size === "number") {
      fileSize = match.metadata.size;
    }

    const paymentId = `pay_DEMO${randomHex(4).toUpperCase()}`;
    const licence = `TRK-${randomHex(2).toUpperCase()}-${randomHex(2).toUpperCase()}`;
    const downloadToken = randomHex(24);

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .insert({
        email,
        payment_id: paymentId,
        licence,
        download_token: downloadToken,
        file_name: PRODUCT_FILENAME,
        file_size: fileSize,
        amount: 499,
        currency: "INR",
        payment_status: "demo",
      })
      .select("email, payment_id, licence, download_token, file_name, file_size")
      .single();

    if (error || !order) {
      console.error("Insert order failed:", error);
      return jsonResponse({ error: "Could not create order. Please try again." }, 500);
    }

    return jsonResponse(
      {
        email: order.email,
        paymentId: order.payment_id,
        licence: order.licence,
        fileName: order.file_name,
        fileSize: order.file_size,
        downloadUrl: `${url}/functions/v1/download-product?token=${order.download_token}`,
      },
      201
    );
  } catch (err) {
    console.error("create-order error:", err);
    return jsonResponse({ error: "Invalid request." }, 400);
  }
});
