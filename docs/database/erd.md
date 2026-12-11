# Costa Ecommerce — Conceptual ERD

This is a target domain relationship map, not a claim that every entity is already implemented. Current Drizzle tables are in src/db/schema/core.ts.

## Core and identity
- CORE_Stores 1:N CORE_StoreSettings
- CORE_Stores 1:N CORE_StoreDomains
- CORE_Stores 1:N CORE_StoreThemes
- CORE_Users 1:N CORE_UserRoles; CORE_Roles 1:N CORE_UserRoles
- CORE_Roles 1:N CORE_RolePermissions; CORE_Permissions 1:N CORE_RolePermissions
- CORE_Users 1:N CORE_Sessions

## Customers and catalog
- CORE_Stores 1:N CORE_Customers; CORE_Users 0..1:0..1 CORE_Customers (optional account link)
- CORE_Customers 1:N CORE_CustomerAddresses
- CORE_Stores 1:N CORE_Categories and CORE_Products
- CORE_Products 1:N CORE_ProductVariants
- CORE_Products N:M CORE_Categories through CORE_ProductCategories

## Inventory and cart
- CORE_ProductVariants 1:N CORE_Inventories
- CORE_Inventories 1:N CORE_InventoryMovements
- CORE_ProductVariants 1:N CORE_StockReservations
- CORE_Customers 1:N CORE_Carts (optional owner); guest cart uses hashed guest token
- CORE_Carts 1:N CORE_CartItems

## Orders, payments, shipping
- CORE_Stores 1:N CORE_Orders
- CORE_Orders 1:N CORE_OrderItems and CORE_OrderStatusHistories
- CORE_Orders 1:N CORE_Payments; CORE_Payments 1:N CORE_PaymentTransactions, CORE_PaymentProofs, CORE_Refunds
- CORE_Orders 0..1:1 CORE_Shipments; CORE_Shipments 1:N CORE_ShipmentTrackingHistories

## CMS and other domains
- CORE_Stores 1:N CORE_Pages; CORE_Pages 1:N CORE_PageSections
- CORE_PageSections may reference CORE_MediaAssets
- CORE_Stores 1:N CORE_Vouchers; CORE_Vouchers 1:N CORE_VoucherUsages
- CORE_Products may reference CORE_DigitalProductFiles and download entitlements

## Modeling constraints
- Every store-owned entity needs store_id, including child rows where it strengthens tenant-safe constraints.
- Product/category is many-to-many and needs a join table with store-safe foreign keys.
- Cart ownership needs an explicit exactly-one-owner rule: customer or guest token.
- Order item, address, product title, SKU, price, discount, tax, and shipping values are immutable snapshots.
- Payment and fulfillment are independent state machines.
- This conceptual map will be converted into Mermaid ER syntax and full FK definitions as domain schemas are reviewed.
