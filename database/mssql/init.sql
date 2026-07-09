-- ============================================================
-- MSSQL Initialization Script for VOC
-- Server: TANTRAN\SQLEXPRESS (Windows Authentication)
-- ============================================================
-- Databases are created with explicit file paths inside this
-- project to avoid cluttering SQL Server's default data directory.
--
-- REQUIREMENTS:
-- 1. The folder database/mssql/data/ must exist
-- 2. SQL Server service account needs Write permission to that folder
--    (already granted if you ran the setup script)
-- 3. Run with QUOTED_IDENTIFIER ON (sqlcmd -I flag, or from SSMS)
-- ============================================================

-- Create databases (using default SQL Server data directory)
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'voc_auth')
    CREATE DATABASE voc_auth;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'voc_user')
    CREATE DATABASE voc_user;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'voc_vocabulary')
    CREATE DATABASE voc_vocabulary;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'voc_learning')
    CREATE DATABASE voc_learning;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'voc_grammar')
    CREATE DATABASE voc_grammar;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'voc_analytics')
    CREATE DATABASE voc_analytics;
GO

-- ============================================================
-- voc_auth schema
-- ============================================================
USE voc_auth;
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Users')
BEGIN
    CREATE TABLE Users (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Email NVARCHAR(256) NOT NULL,
        PasswordHash NVARCHAR(MAX) NOT NULL,
        FullName NVARCHAR(256) NOT NULL,
        Roles NVARCHAR(MAX) NOT NULL DEFAULT 'User',
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );

    CREATE UNIQUE INDEX IX_Users_Email ON Users (Email);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'RefreshTokens')
BEGIN
    CREATE TABLE RefreshTokens (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Token NVARCHAR(512) NOT NULL,
        UserId INT NOT NULL,
        ExpiresAt DATETIME2 NOT NULL,
        IsRevoked BIT NOT NULL DEFAULT 0,
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );

    CREATE UNIQUE INDEX IX_RefreshTokens_Token ON RefreshTokens (Token);
END
GO

-- ============================================================
-- voc_user schema
-- ============================================================
USE voc_user;
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'UserProfiles')
BEGIN
    CREATE TABLE UserProfiles (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Email NVARCHAR(256) NOT NULL,
        FullName NVARCHAR(256) NOT NULL,
        Roles NVARCHAR(MAX) NOT NULL DEFAULT 'User',
        AvatarPath NVARCHAR(512) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );

    CREATE UNIQUE INDEX IX_UserProfiles_Email ON UserProfiles (Email);
END
GO

-- ============================================================
-- voc_vocabulary schema
-- ============================================================
USE voc_vocabulary;
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'bands')
BEGIN
    CREATE TABLE bands (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Name NVARCHAR(100) NOT NULL,
        Description NVARCHAR(400) NULL,
        SortOrder INT NOT NULL DEFAULT 0,
        UserId INT NULL
    );

    CREATE UNIQUE INDEX IX_bands_UserId_Name ON bands (UserId, Name);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'topics')
BEGIN
    CREATE TABLE topics (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Name NVARCHAR(100) NOT NULL,
        Description NVARCHAR(400) NULL,
        UserId INT NULL,
        ColorHex NVARCHAR(20) NOT NULL DEFAULT '#C51E3A'
    );

    CREATE UNIQUE INDEX IX_topics_UserId_Name ON topics (UserId, Name);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'vocabularies')
BEGIN
    CREATE TABLE vocabularies (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Word NVARCHAR(120) NOT NULL,
        Meaning NVARCHAR(500) NOT NULL,
        PartOfSpeech NVARCHAR(120) NULL,
        Pronunciation NVARCHAR(120) NULL,
        BandId INT NOT NULL,
        TopicId INT NOT NULL,
        UserId INT NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_vocabularies_bands FOREIGN KEY (BandId) REFERENCES bands(Id) ON DELETE NO ACTION,
        CONSTRAINT FK_vocabularies_topics FOREIGN KEY (TopicId) REFERENCES topics(Id) ON DELETE NO ACTION
    );

    CREATE UNIQUE INDEX IX_vocabularies_UserId_TopicId_Word ON vocabularies (UserId, TopicId, Word);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'examples')
BEGIN
    CREATE TABLE examples (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        VocabularyId INT NOT NULL,
        EnglishText NVARCHAR(500) NOT NULL,
        VietnameseMeaning NVARCHAR(500) NULL,
        DisplayOrder INT NOT NULL DEFAULT 0,
        CONSTRAINT FK_examples_vocabularies FOREIGN KEY (VocabularyId) REFERENCES vocabularies(Id) ON DELETE CASCADE
    );
END
GO

-- ============================================================
-- voc_learning schema
-- ============================================================
USE voc_learning;
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'learning_sessions')
BEGIN
    CREATE TABLE learning_sessions (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        UserId INT NOT NULL,
        Mode NVARCHAR(50) NOT NULL DEFAULT 'mixed',
        Direction NVARCHAR(30) NOT NULL DEFAULT 'en_to_vi',
        BandId INT NULL,
        TopicId INT NULL,
        TotalItems INT NOT NULL DEFAULT 0,
        CompletedItems INT NOT NULL DEFAULT 0,
        CurrentStreak INT NOT NULL DEFAULT 0,
        BestStreak INT NOT NULL DEFAULT 0,
        Status NVARCHAR(40) NOT NULL DEFAULT 'active',
        VocabularyIdsJson NVARCHAR(MAX) NOT NULL DEFAULT '[]',
        StartedAtUtc DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CompletedAtUtc DATETIME2 NULL
    );

    CREATE INDEX IX_learning_sessions_UserId_StartedAtUtc ON learning_sessions (UserId, StartedAtUtc);
    CREATE INDEX IX_learning_sessions_UserId_Status ON learning_sessions (UserId, Status);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'review_history')
BEGIN
    CREATE TABLE review_history (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        UserId INT NOT NULL,
        LearningSessionId INT NOT NULL,
        VocabularyId INT NOT NULL,
        Direction NVARCHAR(30) NOT NULL DEFAULT 'en_to_vi',
        UserAnswer NVARCHAR(500) NOT NULL,
        ExpectedAnswer NVARCHAR(500) NOT NULL,
        IsCorrect BIT NOT NULL DEFAULT 0,
        Result NVARCHAR(30) NOT NULL DEFAULT 'hard',
        ScoreSnapshot INT NOT NULL DEFAULT 0,
        SecondsSpent INT NOT NULL DEFAULT 0,
        ReviewedAtUtc DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_review_history_learning_sessions FOREIGN KEY (LearningSessionId) REFERENCES learning_sessions(Id) ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IX_review_history_Session_Vocab ON review_history (LearningSessionId, VocabularyId);
    CREATE INDEX IX_review_history_UserId_ReviewedAtUtc ON review_history (UserId, ReviewedAtUtc);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'mastery_scores')
BEGIN
    CREATE TABLE mastery_scores (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        UserId INT NOT NULL,
        VocabularyId INT NOT NULL,
        Score FLOAT NOT NULL DEFAULT 0,
        ReviewCount INT NOT NULL DEFAULT 0,
        SuccessCount INT NOT NULL DEFAULT 0,
        CurrentStreak INT NOT NULL DEFAULT 0,
        LastReviewedAtUtc DATETIME2 NULL,
        CreatedAtUtc DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedAtUtc DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );

    CREATE UNIQUE INDEX IX_mastery_scores_UserId_VocabularyId ON mastery_scores (UserId, VocabularyId);
    CREATE INDEX IX_mastery_scores_UserId_Score ON mastery_scores (UserId, Score);
END
GO

-- ============================================================
-- voc_grammar schema
-- ============================================================
USE voc_grammar;
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'GrammarBands')
BEGIN
    CREATE TABLE GrammarBands (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        Name NVARCHAR(MAX) NOT NULL DEFAULT '',
        Description NVARCHAR(MAX) NOT NULL DEFAULT '',
        [Order] INT NOT NULL DEFAULT 0,
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedAt DATETIME2 NULL
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'GrammarTopics')
BEGIN
    CREATE TABLE GrammarTopics (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        BandId UNIQUEIDENTIFIER NOT NULL,
        Name NVARCHAR(MAX) NOT NULL DEFAULT '',
        Description NVARCHAR(MAX) NOT NULL DEFAULT '',
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT FK_GrammarTopics_GrammarBands FOREIGN KEY (BandId) REFERENCES GrammarBands(Id) ON DELETE CASCADE
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'GrammarLessons')
BEGIN
    CREATE TABLE GrammarLessons (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        TopicId UNIQUEIDENTIFIER NOT NULL,
        Title NVARCHAR(MAX) NOT NULL DEFAULT '',
        Theory NVARCHAR(MAX) NOT NULL DEFAULT '',
        Formula NVARCHAR(MAX) NOT NULL DEFAULT '',
        Tips NVARCHAR(MAX) NOT NULL DEFAULT '',
        CommonMistakes NVARCHAR(MAX) NOT NULL DEFAULT '',
        Difficulty INT NOT NULL DEFAULT 0,
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT FK_GrammarLessons_GrammarTopics FOREIGN KEY (TopicId) REFERENCES GrammarTopics(Id) ON DELETE CASCADE
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'GrammarExamples')
BEGIN
    CREATE TABLE GrammarExamples (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        LessonId UNIQUEIDENTIFIER NOT NULL,
        EnglishSentence NVARCHAR(MAX) NOT NULL DEFAULT '',
        VietnameseMeaning NVARCHAR(MAX) NOT NULL DEFAULT '',
        Explanation NVARCHAR(MAX) NOT NULL DEFAULT '',
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT FK_GrammarExamples_GrammarLessons FOREIGN KEY (LessonId) REFERENCES GrammarLessons(Id) ON DELETE CASCADE
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'GrammarRules')
BEGIN
    CREATE TABLE GrammarRules (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        LessonId UNIQUEIDENTIFIER NOT NULL,
        RuleName NVARCHAR(MAX) NOT NULL DEFAULT '',
        Pattern NVARCHAR(MAX) NOT NULL DEFAULT '',
        Description NVARCHAR(MAX) NOT NULL DEFAULT '',
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT FK_GrammarRules_GrammarLessons FOREIGN KEY (LessonId) REFERENCES GrammarLessons(Id) ON DELETE CASCADE
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'GrammarExercises')
BEGIN
    CREATE TABLE GrammarExercises (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        LessonId UNIQUEIDENTIFIER NOT NULL,
        [Type] INT NOT NULL DEFAULT 0,
        Question NVARCHAR(MAX) NOT NULL DEFAULT '',
        Hint NVARCHAR(MAX) NOT NULL DEFAULT '',
        Explanation NVARCHAR(MAX) NOT NULL DEFAULT '',
        Difficulty INT NOT NULL DEFAULT 0,
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT FK_GrammarExercises_GrammarLessons FOREIGN KEY (LessonId) REFERENCES GrammarLessons(Id) ON DELETE CASCADE
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'GrammarAnswers')
BEGIN
    CREATE TABLE GrammarAnswers (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
        ExerciseId UNIQUEIDENTIFIER NOT NULL,
        Answer NVARCHAR(MAX) NOT NULL DEFAULT '',
        IsCorrect BIT NOT NULL DEFAULT 0,
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT FK_GrammarAnswers_GrammarExercises FOREIGN KEY (ExerciseId) REFERENCES GrammarExercises(Id) ON DELETE CASCADE
    );
END
GO

-- ============================================================
-- voc_analytics schema
-- ============================================================
USE voc_analytics;
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'study_events')
BEGIN
    CREATE TABLE study_events (
        Id BIGINT IDENTITY(1,1) PRIMARY KEY,
        user_id NVARCHAR(MAX) NULL,
        word_id INT NOT NULL,
        action NVARCHAR(MAX) NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'daily_user_metrics')
BEGIN
    CREATE TABLE daily_user_metrics (
        Id BIGINT IDENTITY(1,1) PRIMARY KEY,
        user_id NVARCHAR(MAX) NULL,
        metric_date DATETIME2 NOT NULL,
        study_sessions INT NOT NULL DEFAULT 0,
        reviewed_count INT NOT NULL DEFAULT 0,
        avg_mastery DECIMAL(18,2) NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
END
GO

PRINT 'MSSQL initialization complete!';
GO
