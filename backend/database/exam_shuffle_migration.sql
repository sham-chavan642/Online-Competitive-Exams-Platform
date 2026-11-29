USE online_exam_system;

ALTER TABLE exam
    ADD COLUMN shuffle_questions BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN shuffle_options BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE attempt
    ADD COLUMN option_order TEXT NULL;
