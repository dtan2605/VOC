-- Enable TCP/IP
EXEC xp_instance_regwrite N'HKEY_LOCAL_MACHINE', N'Software\Microsoft\Microsoft SQL Server\MSSQL17.SQLEXPRESS\MSSQLServer\SuperSocketNetLib\Tcp', N'Enabled', N'REG_DWORD', 1
GO

-- Set static port 1433
EXEC xp_instance_regwrite N'HKEY_LOCAL_MACHINE', N'Software\Microsoft\Microsoft SQL Server\MSSQL17.SQLEXPRESS\MSSQLServer\SuperSocketNetLib\Tcp\IPAll', N'TcpPort', N'REG_SZ', N'1433'
GO

-- Disable dynamic ports
EXEC xp_instance_regwrite N'HKEY_LOCAL_MACHINE', N'Software\Microsoft\Microsoft SQL Server\MSSQL17.SQLEXPRESS\MSSQLServer\SuperSocketNetLib\Tcp\IPAll', N'TcpDynamicPorts', N'REG_SZ', N''
GO

PRINT 'TCP/IP enabled on port 1433. Restart SQL Server to apply.'
GO
