alter table public.zakaria_review_drafts add constraint zakaria_review_source_allowlist check (source_url = '' or source_url ~ '^https://(www[.])?(zakariamasjid[.]org[.]uk|zakaria[.]org[.]uk)(/|$)');
