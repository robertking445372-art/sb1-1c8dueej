/*
  # PDF Editor Database Schema

  1. New Tables
    - `pdfs`
      - `id` (uuid, primary key) - Unique identifier for each PDF
      - `user_id` (uuid) - Reference to auth.users
      - `title` (text) - PDF document title
      - `file_path` (text) - Path to PDF in storage
      - `file_size` (bigint) - File size in bytes
      - `page_count` (integer) - Number of pages
      - `created_at` (timestamptz) - When PDF was uploaded
      - `updated_at` (timestamptz) - Last modification time
    
    - `annotations`
      - `id` (uuid, primary key) - Unique identifier for annotation
      - `pdf_id` (uuid) - Reference to pdfs table
      - `user_id` (uuid) - Reference to auth.users
      - `page_number` (integer) - Page where annotation appears
      - `type` (text) - Type of annotation (highlight, text, drawing)
      - `content` (jsonb) - Annotation data (coordinates, text, color, etc.)
      - `created_at` (timestamptz) - When annotation was created
      - `updated_at` (timestamptz) - Last modification time

  2. Security
    - Enable RLS on all tables
    - Users can only access their own PDFs and annotations
    - Policies for SELECT, INSERT, UPDATE, DELETE operations

  3. Storage
    - Create storage bucket for PDF files
    - Configure RLS policies for storage access
*/

CREATE TABLE IF NOT EXISTS pdfs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  file_path text NOT NULL,
  file_size bigint NOT NULL DEFAULT 0,
  page_count integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS annotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pdf_id uuid REFERENCES pdfs(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  page_number integer NOT NULL,
  type text NOT NULL CHECK (type IN ('highlight', 'text', 'drawing')),
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pdfs_user_id ON pdfs(user_id);
CREATE INDEX IF NOT EXISTS idx_annotations_pdf_id ON annotations(pdf_id);
CREATE INDEX IF NOT EXISTS idx_annotations_user_id ON annotations(user_id);

ALTER TABLE pdfs ENABLE ROW LEVEL SECURITY;
ALTER TABLE annotations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own PDFs"
  ON pdfs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own PDFs"
  ON pdfs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own PDFs"
  ON pdfs FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own PDFs"
  ON pdfs FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own annotations"
  ON annotations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own annotations"
  ON annotations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own annotations"
  ON annotations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own annotations"
  ON annotations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

INSERT INTO storage.buckets (id, name, public)
VALUES ('pdfs', 'pdfs', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can upload own PDFs"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'pdfs' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view own PDFs"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'pdfs' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update own PDFs"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'pdfs' AND
    auth.uid()::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id = 'pdfs' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own PDFs"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'pdfs' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );