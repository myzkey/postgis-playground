-- MySQL initialization script
-- The database 'geodemo' is already created by environment variable

-- Grant all privileges to root user from any host
ALTER USER 'root'@'%' IDENTIFIED WITH mysql_native_password BY 'rootpassword';
FLUSH PRIVILEGES;

USE geodemo;

SELECT 'MySQL database initialized' AS message;
