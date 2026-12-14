-- Notes of the fortune cookie on the public page (editable in Settings).
ALTER TABLE "business_settings" ADD COLUMN "fortuneNotes" TEXT[] DEFAULT ARRAY['Hoy la tentación gana.', 'Un antojo a tiempo alegra el día.', 'Se vale pedir dos.', 'Tu yo de mañana te lo agradecerá.', 'Compartir es opcional.']::TEXT[];
