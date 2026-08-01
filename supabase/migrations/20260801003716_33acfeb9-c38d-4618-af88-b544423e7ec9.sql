CREATE POLICY "arquivos_proprios_select" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'loja-arquivos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "arquivos_proprios_insert" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'loja-arquivos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "arquivos_proprios_update" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'loja-arquivos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "arquivos_proprios_delete" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'loja-arquivos' AND (storage.foldername(name))[1] = auth.uid()::text);