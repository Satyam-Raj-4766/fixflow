-- FixFlow Phase 2: Leads, AMC, Purchase Orders, POS Sales
-- Migration 0002

-- =============================================
-- LEADS
-- =============================================

CREATE TABLE IF NOT EXISTS leads (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    full_name text NOT NULL,
    phone text,
    email text,
    source text DEFAULT 'walk_in' CHECK (source IN ('walk_in','website','social_media','referral','advertisement','other')),
    stage text DEFAULT 'new' CHECK (stage IN ('new','contacted','quoted','won','lost')),
    assigned_to uuid REFERENCES users ON DELETE SET NULL,
    notes text,
    follow_up_date date,
    converted_ticket_id uuid REFERENCES tickets ON DELETE SET NULL,
    created_at timestamptz DEFAULT now()
);

-- =============================================
-- AMC CONTRACTS & SERVICE LOGS
-- =============================================

CREATE TABLE IF NOT EXISTS amc_contracts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    customer_id uuid REFERENCES customers ON DELETE CASCADE NOT NULL,
    contract_number text NOT NULL,
    device_brand text,
    device_model text,
    device_serial text,
    start_date date NOT NULL,
    end_date date NOT NULL,
    total_services int DEFAULT 4,
    services_used int DEFAULT 0,
    parts_covered boolean DEFAULT false,
    price numeric(12,2) DEFAULT 0,
    status text DEFAULT 'active' CHECK (status IN ('active','expired','renewed','cancelled')),
    notes text,
    created_at timestamptz DEFAULT now(),
    UNIQUE (tenant_id, contract_number)
);

CREATE TABLE IF NOT EXISTS amc_service_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_id uuid REFERENCES amc_contracts ON DELETE CASCADE NOT NULL,
    service_date date NOT NULL DEFAULT CURRENT_DATE,
    description text,
    performed_by uuid REFERENCES users ON DELETE SET NULL,
    ticket_id uuid REFERENCES tickets ON DELETE SET NULL,
    created_at timestamptz DEFAULT now()
);

-- =============================================
-- PURCHASE ORDERS & LINE ITEMS
-- =============================================

CREATE TABLE IF NOT EXISTS purchase_orders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    po_number text NOT NULL,
    supplier_id uuid REFERENCES suppliers ON DELETE SET NULL,
    status text DEFAULT 'draft' CHECK (status IN ('draft','ordered','partially_received','received','cancelled')),
    order_date date DEFAULT CURRENT_DATE,
    expected_date date,
    total_amount numeric(12,2) DEFAULT 0,
    notes text,
    created_at timestamptz DEFAULT now(),
    UNIQUE (tenant_id, po_number)
);

CREATE TABLE IF NOT EXISTS purchase_order_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_order_id uuid REFERENCES purchase_orders ON DELETE CASCADE NOT NULL,
    inventory_id uuid REFERENCES inventory_items ON DELETE SET NULL,
    item_name text NOT NULL,
    quantity int NOT NULL DEFAULT 1,
    received_quantity int DEFAULT 0,
    unit_cost numeric(12,2) DEFAULT 0,
    created_at timestamptz DEFAULT now()
);

-- =============================================
-- POS SALES & LINE ITEMS
-- =============================================

CREATE TABLE IF NOT EXISTS pos_sales (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    sale_number text NOT NULL,
    customer_id uuid REFERENCES customers ON DELETE SET NULL,
    sold_by uuid REFERENCES users ON DELETE SET NULL,
    subtotal numeric(12,2) DEFAULT 0,
    discount numeric(12,2) DEFAULT 0,
    tax numeric(12,2) DEFAULT 0,
    total numeric(12,2) DEFAULT 0,
    payment_method text DEFAULT 'cash' CHECK (payment_method IN ('cash','card','upi','stripe','bank_transfer','split')),
    notes text,
    created_at timestamptz DEFAULT now(),
    UNIQUE (tenant_id, sale_number)
);

CREATE TABLE IF NOT EXISTS pos_sale_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id uuid REFERENCES pos_sales ON DELETE CASCADE NOT NULL,
    inventory_id uuid REFERENCES inventory_items ON DELETE SET NULL,
    item_name text NOT NULL,
    quantity int NOT NULL DEFAULT 1,
    unit_price numeric(12,2) DEFAULT 0,
    total numeric(12,2) DEFAULT 0,
    created_at timestamptz DEFAULT now()
);

-- =============================================
-- ENABLE RLS
-- =============================================

ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE amc_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE amc_service_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE pos_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE pos_sale_items ENABLE ROW LEVEL SECURITY;

-- =============================================
-- RLS POLICIES
-- =============================================

-- Leads
CREATE POLICY "leads_tenant_read" ON leads FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "leads_tenant_insert" ON leads FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "leads_tenant_update" ON leads FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "leads_tenant_delete" ON leads FOR DELETE USING (
    tenant_id = current_user_tenant_id() AND current_user_role() IN ('owner','manager')
);

-- AMC Contracts
CREATE POLICY "amc_contracts_tenant_read" ON amc_contracts FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "amc_contracts_tenant_insert" ON amc_contracts FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "amc_contracts_tenant_update" ON amc_contracts FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "amc_contracts_tenant_delete" ON amc_contracts FOR DELETE USING (
    tenant_id = current_user_tenant_id() AND current_user_role() IN ('owner','manager')
);

-- AMC Service Logs (access through contract's tenant)
CREATE POLICY "amc_service_logs_tenant_read" ON amc_service_logs FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM amc_contracts c WHERE c.id = amc_service_logs.contract_id AND c.tenant_id = current_user_tenant_id()
    )
);
CREATE POLICY "amc_service_logs_tenant_insert" ON amc_service_logs FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM amc_contracts c WHERE c.id = amc_service_logs.contract_id AND c.tenant_id = current_user_tenant_id()
    )
);

-- Purchase Orders
CREATE POLICY "purchase_orders_tenant_read" ON purchase_orders FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "purchase_orders_tenant_insert" ON purchase_orders FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "purchase_orders_tenant_update" ON purchase_orders FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "purchase_orders_tenant_delete" ON purchase_orders FOR DELETE USING (
    tenant_id = current_user_tenant_id() AND current_user_role() IN ('owner','manager')
);

-- Purchase Order Items (access through PO's tenant)
CREATE POLICY "po_items_tenant_read" ON purchase_order_items FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM purchase_orders po WHERE po.id = purchase_order_items.purchase_order_id AND po.tenant_id = current_user_tenant_id()
    )
);
CREATE POLICY "po_items_tenant_insert" ON purchase_order_items FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM purchase_orders po WHERE po.id = purchase_order_items.purchase_order_id AND po.tenant_id = current_user_tenant_id()
    )
);
CREATE POLICY "po_items_tenant_update" ON purchase_order_items FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM purchase_orders po WHERE po.id = purchase_order_items.purchase_order_id AND po.tenant_id = current_user_tenant_id()
    )
);
CREATE POLICY "po_items_tenant_delete" ON purchase_order_items FOR DELETE USING (
    EXISTS (
        SELECT 1 FROM purchase_orders po WHERE po.id = purchase_order_items.purchase_order_id AND po.tenant_id = current_user_tenant_id()
    )
);

-- POS Sales
CREATE POLICY "pos_sales_tenant_read" ON pos_sales FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "pos_sales_tenant_insert" ON pos_sales FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "pos_sales_tenant_update" ON pos_sales FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);

-- POS Sale Items (access through sale's tenant)
CREATE POLICY "pos_sale_items_tenant_read" ON pos_sale_items FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM pos_sales s WHERE s.id = pos_sale_items.sale_id AND s.tenant_id = current_user_tenant_id()
    )
);
CREATE POLICY "pos_sale_items_tenant_insert" ON pos_sale_items FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM pos_sales s WHERE s.id = pos_sale_items.sale_id AND s.tenant_id = current_user_tenant_id()
    )
);

-- =============================================
-- AUTO-GENERATE NUMBERS (triggers)
-- =============================================

-- Auto-generate PO number
CREATE OR REPLACE FUNCTION generate_po_number()
RETURNS TRIGGER AS $$
DECLARE
    next_num int;
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(po_number FROM '[0-9]+') AS int)), 0) + 1
    INTO next_num
    FROM purchase_orders
    WHERE tenant_id = NEW.tenant_id;

    NEW.po_number := 'PO-' || LPAD(next_num::text, 5, '0');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_po_number ON purchase_orders;
CREATE TRIGGER trigger_generate_po_number
    BEFORE INSERT ON purchase_orders
    FOR EACH ROW
    WHEN (NEW.po_number IS NULL)
    EXECUTE FUNCTION generate_po_number();

-- Auto-generate sale number
CREATE OR REPLACE FUNCTION generate_sale_number()
RETURNS TRIGGER AS $$
DECLARE
    next_num int;
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(sale_number FROM '[0-9]+') AS int)), 0) + 1
    INTO next_num
    FROM pos_sales
    WHERE tenant_id = NEW.tenant_id;

    NEW.sale_number := 'SALE-' || LPAD(next_num::text, 5, '0');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_sale_number ON pos_sales;
CREATE TRIGGER trigger_generate_sale_number
    BEFORE INSERT ON pos_sales
    FOR EACH ROW
    WHEN (NEW.sale_number IS NULL)
    EXECUTE FUNCTION generate_sale_number();

-- Auto-generate AMC contract number
CREATE OR REPLACE FUNCTION generate_contract_number()
RETURNS TRIGGER AS $$
DECLARE
    next_num int;
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(contract_number FROM '[0-9]+') AS int)), 0) + 1
    INTO next_num
    FROM amc_contracts
    WHERE tenant_id = NEW.tenant_id;

    NEW.contract_number := 'AMC-' || LPAD(next_num::text, 5, '0');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_contract_number ON amc_contracts;
CREATE TRIGGER trigger_generate_contract_number
    BEFORE INSERT ON amc_contracts
    FOR EACH ROW
    WHEN (NEW.contract_number IS NULL)
    EXECUTE FUNCTION generate_contract_number();

-- =============================================
-- EXPOSE TABLES TO DATA API
-- =============================================

GRANT ALL ON leads TO anon, authenticated;
GRANT ALL ON amc_contracts TO anon, authenticated;
GRANT ALL ON amc_service_logs TO anon, authenticated;
GRANT ALL ON purchase_orders TO anon, authenticated;
GRANT ALL ON purchase_order_items TO anon, authenticated;
GRANT ALL ON pos_sales TO anon, authenticated;
GRANT ALL ON pos_sale_items TO anon, authenticated;

-- Grant function execution
GRANT EXECUTE ON FUNCTION generate_po_number() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION generate_sale_number() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION generate_contract_number() TO anon, authenticated;
