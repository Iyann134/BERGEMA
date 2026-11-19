import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { STATUS_LIST } from '@/lib/utils/statusHelper';

export async function POST(request) {
  try {
    // 1. Verifikasi autentikasi Admin via Supabase session
    const supabaseServer = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabaseServer.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak. Sesi admin tidak valid atau sudah kedaluwarsa.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { aspiration_id, status, admin_note, is_public } = body;

    if (!aspiration_id) {
      return NextResponse.json(
        { success: false, error: 'aspiration_id wajib disertakan.' },
        { status: 400 }
      );
    }

    // Jika ada pembaruan status
    if (status) {
      if (!STATUS_LIST.includes(status)) {
        return NextResponse.json(
          {
            success: false,
            error: `Status "${status}" tidak valid. Pilihan: ${STATUS_LIST.join(', ')}`,
          },
          { status: 400 }
        );
      }

      // Aturan bisnis: Jika status REJECTED, wajib menyertakan alasan di admin_note
      if (status === 'REJECTED' && (!admin_note || admin_note.trim().length === 0)) {
        return NextResponse.json(
          {
            success: false,
            error: 'Penolakan aspirasi (REJECTED) wajib menyertakan alasan penolakan pada catatan admin.',
          },
          { status: 400 }
        );
      }
    }

    const supabaseAdmin = createAdminClient();

    // 2. Ambil data aspirasi saat ini
    const { data: currentAsp, error: fetchErr } = await supabaseAdmin
      .from('aspirations')
      .select('*')
      .eq('id', aspiration_id)
      .single();

    if (fetchErr || !currentAsp) {
      return NextResponse.json(
        { success: false, error: 'Aspirasi tidak ditemukan.' },
        { status: 404 }
      );
    }

    // 3. Siapkan objek update
    const updateData = {};
    if (status && status !== currentAsp.status) {
      updateData.status = status;
    }
    if (typeof is_public === 'boolean') {
      updateData.is_public = is_public;
    }

    // Eksekusi update jika ada kolom yang berubah
    if (Object.keys(updateData).length > 0) {
      const { error: updateError } = await supabaseAdmin
        .from('aspirations')
        .update(updateData)
        .eq('id', aspiration_id);

      if (updateError) {
        return NextResponse.json(
          { success: false, error: 'Gagal memperbarui aspirasi: ' + updateError.message },
          { status: 500 }
        );
      }
    }

    // 4. Jika status berubah atau ada admin_note baru, catat ke aspiration_logs
    if ((status && status !== currentAsp.status) || (admin_note && admin_note.trim())) {
      const logStatus = status || currentAsp.status;
      const { error: logError } = await supabaseAdmin
        .from('aspiration_logs')
        .insert({
          aspiration_id,
          status: logStatus,
          admin_note: admin_note?.trim() || null,
        });

      if (logError) {
        console.error('Insert log error:', logError);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Status dan data aspirasi berhasil diperbarui.',
      data: {
        id: aspiration_id,
        new_status: status || currentAsp.status,
        is_public: typeof is_public === 'boolean' ? is_public : currentAsp.is_public,
      },
    });
  } catch (error) {
    console.error('Admin update status error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server internal: ' + error.message },
      { status: 500 }
    );
  }
}

// DELETE aspirasi (misal: spam atau melanggar aturan berat)
export async function DELETE(request) {
  try {
    const supabaseServer = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabaseServer.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak. Sesi admin tidak valid.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID aspirasi yang akan dihapus wajib disertakan.' },
        { status: 400 }
      );
    }

    const supabaseAdmin = createAdminClient();

    // Hapus aspirasi (aspiration_logs otomatis terhapus via CASCADE)
    const { error: deleteError } = await supabaseAdmin
      .from('aspirations')
      .delete()
      .eq('id', id);

    if (deleteError) {
      return NextResponse.json(
        { success: false, error: 'Gagal menghapus aspirasi: ' + deleteError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Aspirasi berhasil dihapus.',
    });
  } catch (error) {
    console.error('Admin delete error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server: ' + error.message },
      { status: 500 }
    );
  }
}
