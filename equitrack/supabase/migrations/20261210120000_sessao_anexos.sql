-- Imagens anexadas à sessão (câmera ou galeria do aparelho).
-- Cada item: { "id": "...", "dataUrl": "data:image/jpeg;base64,...", "criadoEm": "ISO" }
alter table public.sessoes add column if not exists anexos jsonb not null default '[]';

-- A coluna "observacoes" passa a ser usada como "Observação clínica" do relatório (sem mudança no banco).
comment on column public.sessoes.observacoes is 'Observação clínica escrita pelo equoterapeuta ao finalizar a sessão';

-- Recarrega o cache de esquema da Data API para a coluna nova aparecer na hora.
notify pgrst, 'reload schema';
