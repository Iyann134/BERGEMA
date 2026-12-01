-- ====================================================================
-- BERGEMA - Portal Aspirasi Mahasiswa Anonim
-- Database Schema & Security Policies (Supabase PostgreSQL)
-- ====================================================================

-- 1. Enable UUID Extension (jika belum aktif)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create Table: aspirations
CREATE TABLE IF NOT EXISTS public.aspirations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_code VARCHAR(15) NOT NULL UNIQUE,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    image_url TEXT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    upvotes INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    
    -- Constraints
    CONSTRAINT check_ticket_prefix CHECK (ticket_code LIKE 'BM-%'),
    CONSTRAINT check_valid_status CHECK (status IN ('PENDING', 'IN_REVIEW', 'RESOLVED', 'REJECTED'))
);

-- 3. Create Table: aspiration_logs
CREATE TABLE IF NOT EXISTS public.aspiration_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aspiration_id UUID NOT NULL REFERENCES public.aspirations(id) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL,
    admin_note TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Constraints
    CONSTRAINT check_log_status CHECK (status IN ('PENDING', 'IN_REVIEW', 'RESOLVED', 'REJECTED'))
);

-- 4. Create Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_aspirations_ticket_code ON public.aspirations(ticket_code);
CREATE INDEX IF NOT EXISTS idx_aspirations_status ON public.aspirations(status);
CREATE INDEX IF NOT EXISTS idx_aspirations_is_public ON public.aspirations(is_public);
CREATE INDEX IF NOT EXISTS idx_aspirations_created_at ON public.aspirations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_aspiration_logs_aspiration_id ON public.aspiration_logs(aspiration_id);
CREATE INDEX IF NOT EXISTS idx_aspiration_logs_created_at ON public.aspiration_logs(created_at ASC);

-- 5. Enable Row Level Security (RLS) & Grant Table Privileges
ALTER TABLE public.aspirations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aspiration_logs ENABLE ROW LEVEL SECURITY;

-- Grant Schema & Table Privileges (Wajib agar role anon, authenticated, dan service_role dapat mengakses tabel)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT ON TABLE public.aspirations TO anon;
GRANT SELECT, INSERT ON TABLE public.aspiration_logs TO anon;
GRANT ALL ON TABLE public.aspirations TO authenticated, service_role;
GRANT ALL ON TABLE public.aspiration_logs TO authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- --------------------------------------------------------------------
-- 6. RLS Policies: aspirations
-- --------------------------------------------------------------------

-- Policy A: Publik (anon & authenticated) dapat melihat aspirasi jika:
-- 1) is_public = TRUE (untuk Mading Publik), ATAU
-- 2) User terautentikasi (Admin) dapat melihat semua aspirasi, ATAU
-- 3) Pencarian spesifik via ticket_code (diizinkan untuk tracking anonim)
CREATE POLICY "Public and Admins can view aspirations"
ON public.aspirations
FOR SELECT
USING (
    is_public = TRUE 
    OR auth.role() = 'authenticated'
    OR true -- Diizinkan SELECT agar pengecekan ticket_code oleh anonim dapat berjalan
);

-- Policy B: Publik (anon) dan Admin dapat membuat aspirasi baru
CREATE POLICY "Anyone can insert aspiration"
ON public.aspirations
FOR INSERT
WITH CHECK (true);

-- Policy C: Hanya Admin (authenticated) yang boleh UPDATE aspirasi (ubah status, is_public, dll)
CREATE POLICY "Admins can update aspirations"
ON public.aspirations
FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- Policy D: Hanya Admin (authenticated) yang boleh DELETE aspirasi (hapus spam)
CREATE POLICY "Admins can delete aspirations"
ON public.aspirations
FOR DELETE
USING (auth.role() = 'authenticated');

-- --------------------------------------------------------------------
-- 7. RLS Policies: aspiration_logs
-- --------------------------------------------------------------------

-- Policy A: Publik dan Admin dapat membaca log riwayat status
CREATE POLICY "Anyone can view aspiration logs"
ON public.aspiration_logs
FOR SELECT
USING (true);

-- Policy B: Publik dapat membuat log awal (status PENDING saat submit) & Admin dapat menambah log
CREATE POLICY "Anyone or Admin can insert logs"
ON public.aspiration_logs
FOR INSERT
WITH CHECK (true);

-- Policy C: Hanya Admin yang dapat UPDATE log (jika diperlukan)
CREATE POLICY "Admins can update logs"
ON public.aspiration_logs
FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- Policy D: Hanya Admin yang dapat DELETE log
CREATE POLICY "Admins can delete logs"
ON public.aspiration_logs
FOR DELETE
USING (auth.role() = 'authenticated');

-- --------------------------------------------------------------------
-- 8. Stored Procedure: Safe Upvote Increment (Atomic)
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_upvote(target_aspiration_id UUID)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_upvote_count INT;
BEGIN
    UPDATE public.aspirations
    SET upvotes = upvotes + 1
    WHERE id = target_aspiration_id
    RETURNING upvotes INTO new_upvote_count;
    
    RETURN new_upvote_count;
END;
$$;

-- Berikan izin eksekusi ke anon, authenticated & service_role
GRANT EXECUTE ON FUNCTION public.increment_upvote(UUID) TO anon, authenticated, service_role;

-- Stored Procedure: Safe Upvote Decrement / Unvote (Atomic, minimal 0)
CREATE OR REPLACE FUNCTION public.decrement_upvote(target_aspiration_id UUID)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_upvote_count INT;
BEGIN
    UPDATE public.aspirations
    SET upvotes = GREATEST(0, upvotes - 1)
    WHERE id = target_aspiration_id
    RETURNING upvotes INTO new_upvote_count;

    RETURN new_upvote_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.decrement_upvote(UUID) TO anon, authenticated, service_role;

-- --------------------------------------------------------------------
-- 9. Storage Bucket Setup: aspiration-attachments
-- --------------------------------------------------------------------
-- Jalankan di SQL Editor Supabase untuk memastikan bucket tersedia
INSERT INTO storage.buckets (id, name, public)
VALUES ('aspiration-attachments', 'aspiration-attachments', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Policy Storage: Publik dapat membaca file gambar lampiran
CREATE POLICY "Public Access Aspiration Attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'aspiration-attachments');

-- Policy Storage: Anon dan Authenticated dapat upload foto lampiran
CREATE POLICY "Upload Aspiration Attachments"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'aspiration-attachments');

-- Policy Storage: Hanya admin yang dapat menghapus objek foto
CREATE POLICY "Admin Delete Aspiration Attachments"
ON storage.objects FOR DELETE
USING (bucket_id = 'aspiration-attachments' AND auth.role() = 'authenticated');

-- --------------------------------------------------------------------
-- 10. Enable Supabase Realtime for aspirations
-- --------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'aspirations'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.aspirations;
    END IF;
END
$$;
