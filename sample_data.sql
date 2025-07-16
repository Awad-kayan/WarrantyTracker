-- Sample data for Sales Pipeline & Order Management System
-- This will create realistic test data for the complete workflow

-- Insert sample customers
INSERT INTO customers (name, email, phone, company, address, createdAt, updatedAt) VALUES
('Ahmed Hassan', 'ahmed@techcorp.com', '+971-50-123-4567', 'TechCorp Solutions', '123 Business Bay, Dubai, UAE', NOW(), NOW()),
('Sarah Johnson', 'sarah@netpro.com', '+971-55-987-6543', 'NetPro Systems', '456 DIFC, Dubai, UAE', NOW(), NOW()),
('Mohammed Ali', 'mohammed@smartnet.ae', '+971-52-555-1234', 'SmartNet Technologies', '789 Downtown, Abu Dhabi, UAE', NOW(), NOW()),
('Lisa Wang', 'lisa@cloudtech.com', '+971-56-777-8888', 'CloudTech Innovations', '321 Marina, Dubai, UAE', NOW(), NOW()),
('Omar Khalil', 'omar@securelink.ae', '+971-54-333-9999', 'SecureLink Networks', '654 Jumeirah, Dubai, UAE', NOW(), NOW());

-- Insert sample products
INSERT INTO products (name, category, price, description, stockQuantity, createdAt, updatedAt) VALUES
('Cisco Catalyst 9300-48P', 'Switches', 2500.00, '48-port Gigabit Ethernet switch with PoE+', 25, NOW(), NOW()),
('Ubiquiti UniFi AP-AC-HD', 'Access Points', 350.00, 'High-density 802.11ac Wave 2 access point', 50, NOW(), NOW()),
('Juniper SRX320', 'Routers', 1200.00, 'Services Gateway with firewall and VPN', 15, NOW(), NOW()),
('Aruba 2930F-48G', 'Switches', 1800.00, '48-port Layer 3 managed switch', 20, NOW(), NOW()),
('Cisco Meraki MR46', 'Access Points', 450.00, 'Wi-Fi 6 cloud-managed access point', 30, NOW(), NOW()),
('Fortinet FortiGate 60F', 'Firewalls', 800.00, 'Next-generation firewall appliance', 18, NOW(), NOW()),
('TP-Link Omada EAP670', 'Access Points', 180.00, 'AX5400 Wi-Fi 6 access point', 40, NOW(), NOW()),
('HPE Aruba 6300M', 'Switches', 3200.00, '48-port 10GbE managed switch', 12, NOW(), NOW());

-- Insert sample quotations
INSERT INTO quotations (quotationNumber, customerId, totalAmount, status, validUntil, notes, createdAt, updatedAt) VALUES
('QUO-2025-001', 1, 5250.00, 'accepted', '2025-08-15', 'Network upgrade for main office', NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day'),
('QUO-2025-002', 2, 3600.00, 'pending', '2025-08-20', 'Wireless infrastructure for new branch', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
('QUO-2025-003', 3, 2400.00, 'accepted', '2025-08-25', 'Security upgrade with firewall', NOW() - INTERVAL '3 days', NOW()),
('QUO-2025-004', 4, 7200.00, 'draft', '2025-08-30', 'Complete network overhaul', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
('QUO-2025-005', 5, 1350.00, 'accepted', '2025-08-18', 'Access point installation', NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day');

-- Insert sample quotation items
INSERT INTO quotation_items (quotationId, productId, quantity, unitPrice, totalPrice, createdAt, updatedAt) VALUES
-- QUO-2025-001 items
(1, 1, 2, 2500.00, 5000.00, NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day'),
(1, 2, 1, 350.00, 350.00, NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day'),
-- QUO-2025-002 items
(2, 2, 8, 350.00, 2800.00, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
(2, 6, 1, 800.00, 800.00, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
-- QUO-2025-003 items
(3, 3, 2, 1200.00, 2400.00, NOW() - INTERVAL '3 days', NOW()),
-- QUO-2025-004 items
(4, 1, 1, 2500.00, 2500.00, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
(4, 4, 2, 1800.00, 3600.00, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
(4, 5, 2, 450.00, 900.00, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
(4, 7, 1, 180.00, 180.00, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
-- QUO-2025-005 items
(5, 2, 3, 350.00, 1050.00, NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day'),
(5, 7, 1, 180.00, 180.00, NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day');

-- Insert sample orders (converted from accepted quotations)
INSERT INTO orders (orderNumber, customerId, quotationId, totalAmount, status, orderDate, expectedDeliveryDate, notes, createdAt, updatedAt) VALUES
('ORD-2025-001', 1, 1, 5250.00, 'confirmed', NOW() - INTERVAL '1 day', NOW() + INTERVAL '7 days', 'Converted from QUO-2025-001', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
('ORD-2025-002', 3, 3, 2400.00, 'processing', NOW(), NOW() + INTERVAL '5 days', 'Converted from QUO-2025-003', NOW(), NOW());

-- Insert sample order items
INSERT INTO order_items (orderId, productId, quantity, unitPrice, totalPrice, createdAt, updatedAt) VALUES
-- ORD-2025-001 items
(1, 1, 2, 2500.00, 5000.00, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
(1, 2, 1, 350.00, 350.00, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
-- ORD-2025-002 items
(2, 3, 2, 1200.00, 2400.00, NOW(), NOW());

-- Insert sample invoices (generated from shipped orders)
INSERT INTO invoices (invoiceNumber, customerId, orderId, totalAmount, status, issueDate, dueDate, notes, createdAt, updatedAt) VALUES
('INV-2025-001', 1, 1, 5250.00, 'paid', NOW() - INTERVAL '1 day', NOW() + INTERVAL '29 days', 'Generated from ORD-2025-001', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day');

-- Insert sample invoice items
INSERT INTO invoice_items (invoiceId, productId, quantity, unitPrice, totalPrice, createdAt, updatedAt) VALUES
-- INV-2025-001 items
(1, 1, 2, 2500.00, 5000.00, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
(1, 2, 1, 350.00, 350.00, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day');

-- Update product stock quantities after orders
UPDATE products SET stockQuantity = stockQuantity - 2 WHERE id = 1; -- Cisco Catalyst 9300-48P
UPDATE products SET stockQuantity = stockQuantity - 1 WHERE id = 2; -- Ubiquiti UniFi AP-AC-HD
UPDATE products SET stockQuantity = stockQuantity - 2 WHERE id = 3; -- Juniper SRX320