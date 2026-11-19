import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

// In-memory rate limiting map: ip:aspirationId -> timestamp
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 menit per ID dari IP yang sama

export async function POST(request) {
  try {
    const body = await request.json();
    const { aspiration_id } = body;

    if (!aspiration_id) {
      return NextResponse.json(
        { success: false, error: 'Aspiration ID wajib disertakan.' },
        { status: 400 }
      );
    }

    // Ambil client IP untuk rate-limiting ringan
    const forwardedFor = request.headers.get('x-forwarded-for');
    const realIp = request.headers.get('x-real-ip');
    const ip = forwardedFor ? forwardedFor.split(',')[0].trim() : (realIp || 'anonymous-ip');

    const rateKey = `${ip}:${aspiration_id}`;
    const now = Date.now();

    // Pembersihan entri lama di map jika ukuran membesar
    if (rateLimitMap.size > 10000) {
      for (const [key, timestamp] of rateLimitMap.entries()) {
        if (now - timestamp > RATE_LIMIT_WINDOW_MS) {
          rateLimitMap.delete(key);
        }
      }
    }

    if (rateLimitMap.has(rateKey)) {
      const lastVoteTime = rateLimitMap.get(rateKey);
      if (now - lastVoteTime < RATE_LIMIT_WINDOW_MS) {
        return NextResponse.json(
          {
            success: false,
            error: 'Anda baru saja memberikan dukungan pada aspirasi ini. Silakan tunggu beberapa saat.',
          },
          { status: 429 }
        );
      }
    }

    rateLimitMap.set(rateKey, now);

    const supabase = createAdminClient();

    // Coba panggil RPC increment_upvote
    const { data: rpcData, error: rpcError } = await supabase.rpc('increment_upvote', {
      target_aspiration_id: aspiration_id,
    });

    if (!rpcError && rpcData !== null) {
      return NextResponse.json({
        success: true,
        upvotes: rpcData,
        message: 'Dukungan berhasil ditambahkan.',
      });
    }

    // Fallback: Jika RPC belum dipasang di Supabase user, lakukan update manual
    const { data: currentData, error: fetchErr } = await supabase
      .from('aspirations')
      .select('upvotes')
      .eq('id', aspiration_id)
      .single();

    if (fetchErr || !currentData) {
      return NextResponse.json(
        { success: false, error: 'Aspirasi tidak ditemukan.' },
        { status: 404 }
      );
    }

    const nextUpvotes = (currentData.upvotes || 0) + 1;
    const { error: updateErr } = await supabase
      .from('aspirations')
      .update({ upvotes: nextUpvotes })
      .eq('id', aspiration_id);

    if (updateErr) {
      return NextResponse.json(
        { success: false, error: 'Gagal memperbarui jumlah dukungan: ' + updateErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      upvotes: nextUpvotes,
      message: 'Dukungan berhasil ditambahkan.',
    });
  } catch (error) {
    console.error('Upvote API error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server: ' + error.message },
      { status: 500 }
    );
  }
}
