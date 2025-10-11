-- Initial PostgreSQL setup for Pravovoi Vyhod

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Set timezone
SET timezone = 'Europe/Moscow';

-- Create database (if needed, but usually done by POSTGRES_DB env)
-- CREATE DATABASE pravovoi_vyhod;

-- Grant privileges
-- GRANT ALL PRIVILEGES ON DATABASE pravovoi_vyhod TO pravovoi_user;

-- Note: Prisma will handle schema creation via migrations
