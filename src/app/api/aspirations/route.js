import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateTicketCode } from '@/lib/utils/ticketGenerator';

export const runtime = 'nodejs'; // sharp membutuhkan nodejs runtime
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const title = (formData.get('title') || '').toString().trim();
    const description = (formData.get('description') || '').toString().trim();
    const imageFile = formData.get('image');

    // Validasi input wajib
    if (!title) {
      return NextResponse.json(
        { success: false, error: 'Judul aspirasi wajib diisi.' },
        { status: 400 }
      );
    }

    if (title.length > 150) {
      return NextResponse.json(
        { success: false, error: 'Judul aspirasi maksimal 150 karakter.' },
        { status: 400 }
      );
    }

    if (!description) {
      return NextResponse.json(
        { success: false, error: 'Isi aspirasi wajib diisi.' },
        { status: 400 }
      );
    }

    if (description.length < 15) {
      return NextResponse.json(
        { success: false, error: 'Isi aspirasi terlalu singkat (minimal 15 karakter).' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Generate kode tiket unik BM-XXXXX dengan retry jika terjadi tabrakan unik
    let ticketCode = '';
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 5) {
      attempts++;
      ticketCode = generateTicketCode();
      const { data: existing } = await supabase
        .from('aspirations')
        .select('id')
        .eq('ticket_code', ticketCode)
        .maybeSingle();

      if (!existing) {
        isUnique = true;
      }
    }

    if (!isUnique) {
      return NextResponse.json(
        { success: false, error: 'Gagal membuat kode tiket unik, silakan coba kembali.' },
        { status: 500 }
      );
    }

    let imageUrl = null;

    // Pemrosesan foto lampiran jika ada
    if (imageFile && typeof imageFile === 'object' && imageFile.size > 0) {
      // Validasi tipe mime
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
      if (!allowedTypes.includes(imageFile.type)) {
        return NextResponse.json(
          { success: false, error: 'Format foto harus berupa JPG, PNG, atau WebP.' },
          { status: 400 }
        );
      }

      // Validasi batas ukuran file (maks 5MB)
      if (imageFile.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { success: false, error: 'Ukuran foto maksimal 5MB.' },
          { status: 400 }
        );
      }

      try {
        const rawBytes = await imageFile.arrayBuffer();
        const rawBuffer = Buffer.from(rawBytes);

        // STRIP METADATA EXIF DENGAN SHARP UNTUK MENJAGA ANONIMITAS MAHASISWA
        // .rotate() menyesuaikan orientasi sesuai EXIF sebelum metadata dihapus
        // .webp({ quality: 80 }) meremove EXIF/GPS info secara menyeluruh
        const sanitizedBuffer = await sharp(rawBuffer)
          .rotate()
          .webp({ quality: 82 })
          .toBuffer();

        const fileName = `${ticketCode.toLowerCase()}-${Date.now()}.webp`;

        const { error: uploadError } = await supabase.storage
          .from('aspiration-attachments')
          .upload(fileName, sanitizedBuffer, {
            contentType: 'image/webp',
            cacheControl: '3600',
            upsert: false,
          });

        if (uploadError) {
          console.error('Storage upload error:', uploadError);
          // Jika bucket belum ada atau error storage, lanjutkan tanpa menggagalkan pengiriman aspirasi
        } else {
          const { data: publicUrlData } = supabase.storage
            .from('aspiration-attachments')
            .getPublicUrl(fileName);

          imageUrl = publicUrlData?.publicUrl || null;
        }
      } catch (imgErr) {
        console.error('Sharp processing error:', imgErr);
        // Tetap lanjut jika pemrosesan gambar gagal secara lokal
      }
    }

    // Insert ke tabel aspirations
    const { data: aspiration, error: insertError } = await supabase
      .from('aspirations')
      .insert({
        ticket_code: ticketCode,
        title,
        description,
        image_url: imageUrl,
        status: 'PENDING',
        is_public: true,
        upvotes: 0,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Insert aspiration error:', insertError);
      return NextResponse.json(
        { success: false, error: 'Gagal menyimpan aspirasi ke database: ' + insertError.message },
        { status: 500 }
      );
    }

    // Insert initial log ke aspiration_logs
    const { error: logError } = await supabase
      .from('aspiration_logs')
      .insert({
        aspiration_id: aspiration.id,
        status: 'PENDING',
        admin_note: 'Aspirasi telah berhasil dikirim dan masuk dalam antrean verifikasi pengurus BERGEMA.',
      });

    if (logError) {
      console.error('Insert initial log error:', logError);
    }

    return NextResponse.json({
      success: true,
      ticket_code: ticketCode,
      message: 'Aspirasi berhasil dikirim secara anonim.',
      data: {
        id: aspiration.id,
        ticket_code: ticketCode,
        created_at: aspiration.created_at,
      },
    });
  } catch (error) {
    console.error('API aspirations error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server internal: ' + error.message },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const ticket = searchParams.get('ticket');
    const isPublicOnly = searchParams.get('public') === 'true';
    const statusFilter = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = (page - 1) * limit;

    const supabase = createAdminClient();

    // 1. Jika query berdasarkan ticket_code
    if (ticket) {
      const formattedCode = ticket.trim().toUpperCase();
      const { data: aspiration, error: aspError } = await supabase
        .from('aspirations')
        .select('*')
        .eq('ticket_code', formattedCode)
        .maybeSingle();

      if (aspError) {
        return NextResponse.json({ success: false, error: aspError.message }, { status: 500 });
      }

      if (!aspiration) {
        return NextResponse.json(
          { success: false, error: `Tiket dengan kode "${formattedCode}" tidak ditemukan.` },
          { status: 404 }
        );
      }

      // Ambil log riwayat status
      const { data: logs, error: logsError } = await supabase
        .from('aspiration_logs')
        .select('*')
        .eq('aspiration_id', aspiration.id)
        .order('created_at', { ascending: true });

      return NextResponse.json({
        success: true,
        data: {
          ...aspiration,
          logs: logs || [],
        },
      });
    }

    // 2. Query list untuk Mading Publik atau umum
    let query = supabase.from('aspirations').select('*', { count: 'exact' });

    if (isPublicOnly) {
      query = query.eq('is_public', true);
    }

    if (statusFilter && statusFilter !== 'ALL') {
      query = query.eq('status', statusFilter);
    }

    query = query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data, count, error } = await query;

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: data || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error) {
    console.error('GET aspirations error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server internal: ' + error.message },
      { status: 500 }
    );
  }
}
