-- Presupuestos / fin de obra (v2). Aplicar si `drizzle-kit push` no está disponible en tu entorno.
CREATE TABLE IF NOT EXISTS `job_work_documents` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `professional_user_id` text NOT NULL,
  `appointment_id` integer,
  `client_name` text,
  `client_phone` text,
  `kind` text NOT NULL,
  `status` text DEFAULT 'draft' NOT NULL,
  `payload` text NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`professional_user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION,
  FOREIGN KEY (`appointment_id`) REFERENCES `appointments`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION
);
CREATE INDEX IF NOT EXISTS `job_docs_user_kind_idx` ON `job_work_documents` (`professional_user_id`,`kind`);
CREATE INDEX IF NOT EXISTS `job_docs_appointment_idx` ON `job_work_documents` (`appointment_id`);
