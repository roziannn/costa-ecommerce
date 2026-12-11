# Costa Ecommerce — Entity Relationship Diagram

The diagram represents the Sprint 0 relational model. Store-owned entities carry \`store_id\`; global identity and permission catalog tables are intentional exceptions. Historical order line and address fields are snapshots and therefore are not foreign-keyed back to mutable product/address masters.

\`\`\`mermaid
erDiagram
  CORE_Stores ||--o{ CORE_StoreSettings : has
  CORE_Stores ||--o{ CORE_StoreDomains : resolves
  CORE_Stores ||--o{ CORE_StoreThemes : configures
  CORE_Stores o|--o{ CORE_Roles : scopes
  CORE_Users ||--o{ CORE_UserRoles : assigned
  CORE_Roles ||--o{ CORE_UserRoles : grants
  CORE_Roles ||--o{ CORE_RolePermissions : contains
  CORE_Permissions ||--o{ CORE_RolePermissions : included
  CORE_Users ||--o{ CORE_Sessions : owns
  CORE_Stores ||--o{ CORE_Customers : serves
  CORE_Users o|--o| CORE_Customers : account_link
  CORE_Customers ||--o{ CORE_CustomerAddresses : saves
  CORE_Customers ||--o{ CORE_Wishlists : owns
  CORE_Wishlists ||--o{ CORE_WishlistItems : contains
  CORE_Products ||--o{ CORE_WishlistItems : saved
  CORE_Stores ||--o{ CORE_Brands : defines
  CORE_Stores ||--o{ CORE_Categories : organizes
  CORE_Categories o|--o{ CORE_Categories : parent
  CORE_Stores ||--o{ CORE_Products : owns
  CORE_Brands o|--o{ CORE_Products : brands
  CORE_Products ||--o{ CORE_ProductVariants : offers
  CORE_Products ||--o{ CORE_ProductImages : displays
  CORE_Products ||--o{ CORE_ProductCategories : assigned
  CORE_Categories ||--o{ CORE_ProductCategories : groups
  CORE_Stores ||--o{ CORE_ProductAttributes : defines
  CORE_ProductAttributes ||--o{ CORE_ProductAttributeValues : options
  CORE_ProductVariants ||--o{ CORE_Inventories : stocked
  CORE_Inventories ||--o{ CORE_InventoryMovements : records
  CORE_Inventories ||--o{ CORE_StockReservations : reserves
  CORE_Orders o|--o{ CORE_StockReservations : allocates
  CORE_Stores ||--o{ CORE_Carts : owns
  CORE_Customers o|--o{ CORE_Carts : account_cart
  CORE_Carts ||--o{ CORE_CartItems : contains
  CORE_ProductVariants ||--o{ CORE_CartItems : selected
  CORE_Stores ||--o{ CORE_Orders : receives
  CORE_Customers o|--o{ CORE_Orders : places
  CORE_Orders ||--o{ CORE_OrderItems : snapshots
  CORE_Orders ||--o{ CORE_OrderAddresses : snapshots
  CORE_Orders ||--o{ CORE_OrderStatusHistories : tracks
  CORE_Stores ||--o{ CORE_PaymentProviders : configures
  CORE_PaymentProviders o|--o{ CORE_PaymentMethods : supplies
  CORE_Stores ||--o{ CORE_PaymentMethods : offers
  CORE_Orders ||--o{ CORE_Payments : payable
  CORE_PaymentMethods o|--o{ CORE_Payments : selected
  CORE_Payments ||--o{ CORE_PaymentTransactions : attempts
  CORE_Payments ||--o{ CORE_PaymentProofs : evidenced
  CORE_Payments ||--o{ CORE_Refunds : refunds
  CORE_Stores ||--o{ CORE_ShippingCouriers : configures
  CORE_ShippingCouriers ||--o{ CORE_ShippingServices : offers
  CORE_ShippingServices ||--o{ CORE_ShippingRates : prices
  CORE_Stores ||--o{ CORE_ShippingRates : owns
  CORE_Orders ||--o| CORE_Shipments : ships
  CORE_Shipments ||--o{ CORE_ShipmentTrackingHistories : tracks
  CORE_Stores ||--o{ CORE_MediaAssets : stores
  CORE_Stores ||--o{ CORE_Pages : publishes
  CORE_Pages ||--o{ CORE_PageSections : composes
  CORE_MediaAssets o|--o{ CORE_PageSections : illustrates
  CORE_Stores ||--o{ CORE_NavigationMenus : configures
  CORE_NavigationMenus ||--o{ CORE_NavigationItems : contains
  CORE_NavigationItems o|--o{ CORE_NavigationItems : nests
  CORE_Stores ||--o{ CORE_Discounts : offers
  CORE_Stores ||--o{ CORE_Vouchers : issues
  CORE_Vouchers ||--o{ CORE_VoucherUsages : redeemed
  CORE_Orders ||--o| CORE_VoucherUsages : applies
  CORE_Customers o|--o{ CORE_VoucherUsages : uses
  CORE_Stores ||--o{ CORE_DigitalProductFiles : stores
  CORE_Products ||--o{ CORE_DigitalProductFiles : delivers
  CORE_Products ||--o{ CORE_DigitalProductLicenses : licenses
  CORE_Customers ||--o{ CORE_DigitalProductLicenses : owns
  CORE_Orders ||--o{ CORE_DigitalProductLicenses : grants
  CORE_DigitalProductLicenses ||--o{ CORE_DigitalProductDownloads : authorizes
  CORE_DigitalProductFiles ||--o{ CORE_DigitalProductDownloads : downloaded
  CORE_Stores ||--o{ CORE_Reviews : receives
  CORE_Products ||--o{ CORE_Reviews : reviewed
  CORE_Customers ||--o{ CORE_Reviews : writes
  CORE_Stores o|--o{ CORE_Notifications : scopes
  CORE_Users o|--o{ CORE_Notifications : receives
  CORE_Stores o|--o{ CORE_AuditLogs : audits
  CORE_Users o|--o{ CORE_AuditLogs : acts
  CORE_Stores ||--o{ CORE_StoreReports : summarizes
\`\`\`

## Integrity notes

- The cart owner is exactly one of a customer or guest token; the SQL migration enforces this with a CHECK constraint.
- Inventory quantities and reservation quantities are non-negative; SQL constraints prevent invalid balances.
- Order item and order address records deliberately retain transaction snapshots if master records change.
- Payment status and order fulfillment status are separate state machines.
- Payment provider configuration JSON must contain non-secret options and secret-manager key references only.
- Cross-store references are additionally protected by trusted store context in application repositories. Before multi-store production, add composite tenant foreign keys and PostgreSQL RLS policies, then test cross-tenant access explicitly.
