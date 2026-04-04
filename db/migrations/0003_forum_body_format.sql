-- Formato explícito del cuerpo del foro (texto plano vs HTML TipTap).
-- Aplicar si `drizzle-kit push` no está disponible en tu entorno.
ALTER TABLE `forum_posts` ADD COLUMN `body_format` text DEFAULT 'plain' NOT NULL;
ALTER TABLE `forum_comments` ADD COLUMN `body_format` text DEFAULT 'plain' NOT NULL;
