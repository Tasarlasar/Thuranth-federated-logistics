# Database Migrations

This directory contains PostgreSQL migration scripts for the Thuranth platform database schema.

## Migration Order

Migrations should be executed in the following order:

1. `001_create_core_tables.sql` - Creates core entity tables
2. `002_create_indexes.sql` - Creates performance indexes
3. `003_create_constraints.sql` - Creates foreign key constraints
4. `004_create_triggers.sql` - Creates audit triggers and functions

## Usage

These migrations are designed to be used with TypeORM or any PostgreSQL migration tool.

For TypeORM, place these files in your migration directory and run:
```bash
npm run typeorm migration:run
```

## Notes

- All tables include audit fields (created_at, updated_at)
- UUIDs are used for all primary keys
- Proper indexes are created for query performance
- Foreign key constraints ensure data integrity