-- FixFlow MVP Seed Data
-- Run this after applying the schema

-- Insert demo tenant
INSERT INTO tenants (id, name, subdomain, phone, email, address, settings)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'CityFix Repair Shop',
    'cityfix',
    '+1-555-0100',
    'hello@cityfix.example',
    '123 Repair Street, Tech City',
    '{"currency": "INR", "timezone": "Asia/Kolkata"}'
)
ON CONFLICT (id) DO NOTHING;

-- Insert default ticket statuses for demo tenant
INSERT INTO ticket_statuses (tenant_id, name, color, sort_order, is_default, is_closed)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'Received', '#6b7280', 10, true, false),
    ('11111111-1111-1111-1111-111111111111', 'Diagnosed', '#3b82f6', 20, false, false),
    ('11111111-1111-1111-1111-111111111111', 'Waiting for Parts', '#f59e0b', 30, false, false),
    ('11111111-1111-1111-1111-111111111111', 'In Repair', '#8b5cf6', 40, false, false),
    ('11111111-1111-1111-1111-111111111111', 'Quality Check', '#ec4899', 50, false, false),
    ('11111111-1111-1111-1111-111111111111', 'Ready for Delivery', '#10b981', 60, false, false),
    ('11111111-1111-1111-1111-111111111111', 'Delivered', '#047857', 70, false, true),
    ('11111111-1111-1111-1111-111111111111', 'Closed', '#1f2937', 80, false, true)
ON CONFLICT DO NOTHING;

-- Insert demo customers
INSERT INTO customers (id, tenant_id, full_name, phone, email, address)
VALUES
    ('22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111111', 'Alice Johnson', '+1-555-0101', 'alice@example.com', '45 Maple Ave'),
    ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Bob Smith', '+1-555-0102', 'bob@example.com', '78 Oak Street'),
    ('22222222-2222-2222-2222-222222222223', '11111111-1111-1111-1111-111111111111', 'Charlie Davis', '+1-555-0103', 'charlie@example.com', '92 Pine Road')
ON CONFLICT (id) DO NOTHING;

-- Insert demo suppliers
INSERT INTO suppliers (id, tenant_id, name, contact_name, phone, email)
VALUES
    ('33333333-3333-3333-3333-333333333331', '11111111-1111-1111-1111-111111111111', 'PartsHub Inc', 'John Parts', '+1-555-0200', 'john@partshub.example'),
    ('33333333-3333-3333-3333-333333333332', '11111111-1111-1111-1111-111111111111', 'ScreenMasters', 'Sarah Display', '+1-555-0201', 'sarah@screenmasters.example')
ON CONFLICT (id) DO NOTHING;

-- Insert demo inventory
INSERT INTO inventory_items (id, tenant_id, name, category, sku, quantity, min_quantity, cost_price, sale_price, supplier_id)
VALUES
    ('44444444-4444-4444-4444-444444444441', '11111111-1111-1111-1111-111111111111', 'iPhone 14 Screen', 'Screens', 'SCR-IP14-001', 12, 3, 45.00, 89.99, '33333333-3333-3333-3333-333333333331'),
    ('44444444-4444-4444-4444-444444444442', '11111111-1111-1111-1111-111111111111', 'Samsung Battery S23', 'Batteries', 'BAT-SAM-S23', 8, 5, 22.00, 49.99, '33333333-3333-3333-3333-333333333332'),
    ('44444444-4444-4444-4444-444444444443', '11111111-1111-1111-1111-111111111111', 'USB-C Charging Port', 'Ports', 'POR-USBC-001', 25, 10, 3.50, 12.99, '33333333-3333-3333-3333-333333333331')
ON CONFLICT (id) DO NOTHING;

-- Update inventory supplier FKs
UPDATE inventory_items SET supplier_id = '33333333-3333-3333-3333-333333333331' WHERE id = '44444444-4444-4444-4444-444444444441';
UPDATE inventory_items SET supplier_id = '33333333-3333-3333-3333-333333333332' WHERE id = '44444444-4444-4444-4444-444444444442';
UPDATE inventory_items SET supplier_id = '33333333-3333-3333-3333-333333333331' WHERE id = '44444444-4444-4444-4444-444444444443';
