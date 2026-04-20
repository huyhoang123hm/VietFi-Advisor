/**
 * ohlcv-db.ts — Supabase helpers cho OHLCV data
 *
 * Table schema:
 *   ohlcv_bars (ticker VARCHAR, date DATE, open/high/low/close NUMERIC, volume BIGINT)
 *   PRIMARY KEY (ticker, date)
 */

import { createClient } from "@supabase/supabase-js";
import type { OHLCVBar } from "./price-history";

// Clients are cached to avoid re-creation
let adminClient: any = null;
let readClient: any = null;

function getServerClient(isAdmin = false) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    // Admin client (Service Role) - Required for writes
    if (isAdmin) {
        if (adminClient) return adminClient;
        
        const isValidServiceKey = serviceKey && serviceKey !== "your_service_role_key_here";
        if (!isValidServiceKey) {
            throw new Error("SUPABASE_SERVICE_ROLE_KEY is missing or invalid. Admin operations (writes) are disabled.");
        }
        
        adminClient = createClient(supabaseUrl, serviceKey, {
            auth: { persistSession: false },
        });
        return adminClient;
    }

    // Read client - Prefer Service Role, fallback to Anon
    if (readClient) return readClient;

    const isValidServiceKey = serviceKey && serviceKey !== "your_service_role_key_here";
    const keyToUse = isValidServiceKey ? serviceKey : anonKey;

    if (!keyToUse) {
        throw new Error("Missing Supabase keys (Service Role or Anon Key).");
    }

    readClient = createClient(supabaseUrl, keyToUse, {
        auth: { persistSession: false },
    });
    return readClient;
}

// ── Read ──

export async function queryOHLCV(
    ticker: string,
    fromDate: string,
    toDate: string
): Promise<OHLCVBar[]> {
    const client = getServerClient();
    const { data, error } = await client
        .from("ohlcv_bars")
        .select("date, open, high, low, close, volume")
        .eq("ticker", ticker.toUpperCase())
        .gte("date", fromDate)
        .lte("date", toDate)
        .order("date", { ascending: true });

    if (error) throw new Error(`[ohlcv-db] Query error: ${error.message}`);
    if (!data || data.length === 0) {
        throw new Error(
            `Không có dữ liệu cho "${ticker}" từ ${fromDate} đến ${toDate}. ` +
            `Vui lòng chạy backfill: python scripts/sync_market_data.py ${ticker.toUpperCase()}`
        );
    }

    return data.map((r) => ({
        date: r.date,
        open: Number(r.open),
        high: Number(r.high),
        low: Number(r.low),
        close: Number(r.close),
        volume: Number(r.volume),
    }));
}

// ── Write (upsert) ──

export async function upsertOHLCV(
    ticker: string,
    bars: OHLCVBar[]
): Promise<number> {
    if (bars.length === 0) return 0;
    const client = getServerClient(true);

    const rows = bars.map((b) => ({
        ticker: ticker.toUpperCase(),
        date: b.date,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        volume: b.volume,
    }));

    const { error, count } = await client
        .from("ohlcv_bars")
        .upsert(rows, { onConflict: "ticker,date" })
        .select("date");

    if (error) throw new Error(`[ohlcv-db] Upsert error: ${error.message}`);
    return count ?? rows.length;
}

// ── Latest date check (for incremental sync) ──

export async function getLatestDate(ticker: string): Promise<string | null> {
    const client = getServerClient();
    const { data } = await client
        .from("ohlcv_bars")
        .select("date")
        .eq("ticker", ticker.toUpperCase())
        .order("date", { ascending: false })
        .limit(1)
        .maybeSingle();

    return data?.date ?? null;
}
