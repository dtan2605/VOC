-- ============================================================
-- Migration V7: Add Hint column to GrammarExercises
-- ============================================================
USE voc_grammar;
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('GrammarExercises') AND name = 'Hint')
BEGIN
    ALTER TABLE GrammarExercises ADD Hint NVARCHAR(MAX) NOT NULL DEFAULT '';
    PRINT 'Added Hint column to GrammarExercises.';
END
GO
