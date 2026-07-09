-- 1. Enable Mixed Mode Authentication
EXEC xp_instance_regwrite N'HKEY_LOCAL_MACHINE', N'Software\Microsoft\MSSQLServer\MSSQLServer', N'LoginMode', N'REG_DWORD', 2
GO

-- 2. Create SQL login
IF NOT EXISTS (SELECT name FROM sys.server_principals WHERE name = 'voc_app')
    CREATE LOGIN voc_app WITH PASSWORD = 'VocApp@2024!'
GO

-- 3. Grant access to each database
USE voc_auth
IF NOT EXISTS (SELECT name FROM sys.database_principals WHERE name = 'voc_app')
    CREATE USER voc_app FROM LOGIN voc_app
ALTER ROLE db_owner ADD MEMBER voc_app
GO

USE voc_user
IF NOT EXISTS (SELECT name FROM sys.database_principals WHERE name = 'voc_app')
    CREATE USER voc_app FROM LOGIN voc_app
ALTER ROLE db_owner ADD MEMBER voc_app
GO

USE voc_vocabulary
IF NOT EXISTS (SELECT name FROM sys.database_principals WHERE name = 'voc_app')
    CREATE USER voc_app FROM LOGIN voc_app
ALTER ROLE db_owner ADD MEMBER voc_app
GO

USE voc_learning
IF NOT EXISTS (SELECT name FROM sys.database_principals WHERE name = 'voc_app')
    CREATE USER voc_app FROM LOGIN voc_app
ALTER ROLE db_owner ADD MEMBER voc_app
GO

USE voc_grammar
IF NOT EXISTS (SELECT name FROM sys.database_principals WHERE name = 'voc_app')
    CREATE USER voc_app FROM LOGIN voc_app
ALTER ROLE db_owner ADD MEMBER voc_app
GO

USE voc_analytics
IF NOT EXISTS (SELECT name FROM sys.database_principals WHERE name = 'voc_app')
    CREATE USER voc_app FROM LOGIN voc_app
ALTER ROLE db_owner ADD MEMBER voc_app
GO

PRINT 'SQL Auth setup complete. Restart SQL Server for Mixed Mode to take effect.'
GO
