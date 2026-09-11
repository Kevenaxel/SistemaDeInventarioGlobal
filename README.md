GlobalPOS ERP - Sistema Integral de Gestión de Inventarios y Punto de Venta

Sistema web empresarial desacoplado para el control de inventarios multialmacén, punto de venta (POS), cuentas por cobrar (créditos/fiados), compras y arqueo de caja. Diseñado con arquitectura modular multi-empresa (Multi-Tenant) y preparado para cumplir con normativas fiscales de El Salvador (IVA 13%).
🚀 Arquitectura y Tecnologías

    Frontend: React + Vite, Tailwind CSS, TanStack React Query, React Router DOM, React Hot Toast y Lucide React.

    Backend: Node.js, Express, arquitectura modular por dominios (Auth, Products, Inventory, Sales, Credits, Purchases).

    Persistencia y ORM: Prisma ORM conectado a PostgreSQL / MySQL.

    Seguridad: Autenticación por JSON Web Tokens (JWT), encriptación con BcryptJS y control de acceso basado en roles (RBAC) con aislamiento estricto por companyId.


    SistemaDeInventarioGlobal/
    ├── backend/
    │   ├── prisma/
    │   │   └── schema.prisma           # Modelos de BD relacional
    │   ├── src/
    │   │   ├── config/                 # Conexión prisma y configuración
    │   │   ├── middlewares/            # Autenticación JWT y validación de roles
    │   │   ├── modules/
    │   │   │   ├── auth/               # Registro y login multi-tenant
    │   │   │   ├── products/           # Artículos, categorías y códigos
    │   │   │   ├── inventory/          # Existencias por sucursal y kardex      
    │   │   │   ├── sales/              # Facturación POS y detalle de tickets
    │   │   │   └── credits/            # Cuentas por cobrar y abonos
    │   │   └── shared/                 # Utilidades globales
    │   ├── .env                        # Variables de entorno del backend
    │   └── server.js                   # Entry point de la API
    └── frontend/
    ├── src/
    │   ├── components/             # Layouts y componentes reutilizables
    │   ├── context/                # Contextos globales (Auth, Carrito)
    │   ├── hooks/                  # Hooks personalizados
    │   ├── pages/                  # Vistas: POS, Inventario, Créditos, Arqueo
    │   ├── services/api.js         # Instancia de Axios configurada
    │   ├── App.jsx                 # Componente orquestador con barra lateral
    │   └── main.jsx                # Montaje de la aplicación
    └── index.html                  # Plantilla HTML con Tailwind integrado




    ⚙️ Configuración e Instalación
    1. Prerrequisitos

    Node.js (v18 o superior)

    Servidor PostgreSQL o MySQL activo

    2. Configurar el Backend
 
    Entra a la carpeta del backend e instala las dependencias:
     cd backend
     npm install express @prisma/client cors dotenv bcryptjs jsonwebtoken
     npm install -D nodemon prisma

    3. Crea y configura tu archivo backend/.env:
    PORT=3000
    DATABASE_URL="postgresql://usuario:contraseña@localhost:5432/inventario_db?schema=public"
    JWT_SECRET="globalpos_super_secret_jwt_2026"



    4. Genera las tablas con Prisma:
    npx prisma db push
    # O si usas migraciones formales:
    # npx prisma migrate dev --name init

    5. Inicia el servidor de desarrollo:
    npm run dev


    6. Configurar el Frontend

    En una nueva terminal, ve a la carpeta del frontend e instala los paquetes:
    cd frontend
    npm install react react-dom react-router-dom @tanstack/react-query axios react-hot-toast lucide-react
    npm install -D vite @vitejs/plugin-react tailwindcss @tailwindcss/vite




    7.Crea el archivo frontend/.env:
    VITE_API_URL="http://localhost:3000/api"



    🔌 Principales Endpoints de la API

    Autenticación:

        POST /api/auth/register — Registro de nuevo comercio y admin.

        POST /api/auth/login — Autenticación y obtención de JWT.

    Catálogo e Inventario:

        GET /api/products — Catálogo general de productos.

        POST /api/products — Registro y alta de nuevo artículo.

        GET /api/inventory?branchId=1 — Existencias filtradas por sucursal.

    Punto de Venta (POS) & Clientes:

        POST /api/sales — Venta atómica: descuenta inventario y crea cuenta por cobrar si es a crédito.

        GET /api/sales — Listado de transacciones.

        POST /api/customers — Creación rápida de clientes.

    Cuentas por Cobrar (Créditos/Fiados):

        GET /api/credits — Consulta de saldos por cobrar e historial.

        POST /api/credits/:id/pay — Aplicación de abono individual.

        POST /api/credits/customer/pay-global — Aplicación de abono en cascada a deudas más antiguas.

    Caja y Control Operativo:

        POST /api/cash/expense — Salida menor de caja para arqueo exacto.

        GET /api/dashboard — Métricas y KPIs de facturación.



    ¿En qué programa se gestiona y qué herramientas/frameworks se utilizan?

    Motor de Base de Datos: PostgreSQL (gestionado en tu equipo local en el puerto 5432 con la base inventario_db, o visualizado mediante interfaces como pgAdmin 4 o DBeaver).

    ORM (Object-Relational Mapping): Prisma ORM (@prisma/client y prisma CLI), el cual interpreta el archivo de definición backend/prisma/schema.prisma y genera las migraciones directamente en PostgreSQL.

    Backend Framework: Node.js con Express.js, utilizando arquitectura modular por dominios (modules/ y middlewares/), tokens JWT para sesiones y BcryptJS para encriptación de contraseñas.

    Frontend Framework: React (v18/v19) empaquetado con Vite, estilizado con Tailwind CSS, peticiones con Axios y caché/estado asíncrono con TanStack React Query.

    2. Base de Datos Completa (Esquema de Prisma)

    Este modelo abarca la arquitectura Multi-Tenant (Company), control de accesos (User y roles), catálogo estructurado (Product, Category, Brand, Unit, Supplier), existencias y auditoría (Inventory, InventoryMovement), punto de venta (Sale, SaleItem), compras (Purchase, PurchaseItem), cuentas por cobrar/fiados (Credit, CreditPayment) y arqueos de caja (CashShift, CashMovement).

    Guarda este contenido en el archivo backend/prisma/schema.prisma:

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ==========================================
// ENUMS (TIPOS ENUMERADOS)
// ==========================================

enum Role {
  ADMIN
  CASHIER
  INVENTORY_MANAGER
}

enum MovementType {
  ENTRY
  EXIT
  ADJUSTMENT
  TRANSFER
  RETURN
}

enum PaymentMethod {
  CASH
  CARD
  TRANSFER
  CREDIT
  MIXED
}

enum CreditStatus {
  PENDING
  PARTIAL
  PAID
  OVERDUE
}

enum SaleStatus {
  COMPLETED
  CANCELLED
  REFUNDED
  PENDING
}

enum CashShiftStatus {
  OPEN
  CLOSED
}

enum CashMovementType {
  EXPENSE       // Salidas menores de gaveta
  WITHDRAWAL    // Retiro a banco
  DEPOSIT       // Ingreso manual de efectivo
}

// ==========================================
// NÚCLEO MULTI-TENANT (EMPRESAS / COMERCIOS)
// ==========================================

model Company {
  id            Int            @id @default(autoincrement())
  name          String         // Nombre comercial
  legalName     String?        // Razón social
  nit           String?
  nrc           String?        // Registro fiscal
  phone         String?
  email         String?
  address       String?
  isActive      Boolean        @default(true)
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt

  users         User[]
  branches      Branch[]
  categories    Category[]
  brands        Brand[]
  units         Unit[]
  suppliers     Supplier[]
  products      Product[]
  customers     Customer[]
  sales         Sale[]
  purchases     Purchase[]
  credits       Credit[]
  cashShifts    CashShift[]
}

// ==========================================
// USUARIOS Y SUCURSALES
// ==========================================

model User {
  id            Int                 @id @default(autoincrement())
  name          String
  email         String              @unique
  password      String
  role          Role                @default(CASHIER)
  isActive      Boolean             @default(true)
  createdAt     DateTime            @default(now())
  updatedAt     DateTime            @updatedAt

  companyId     Int
  company       Company             @relation(fields: [companyId], references: [id], onDelete: Cascade)

  sales         Sale[]
  movements     InventoryMovement[]
  cashShifts    CashShift[]
  cashMovements CashMovement[]
  purchases     Purchase[]
}

model Branch {
  id            Int                 @id @default(autoincrement())
  name          String
  address       String?
  phone         String?
  createdAt     DateTime            @default(now())
  updatedAt     DateTime            @updatedAt

  companyId     Int
  company       Company             @relation(fields: [companyId], references: [id], onDelete: Cascade)

  inventories   Inventory[]
  sales         Sale[]
  cashShifts    CashShift[]
  purchases     Purchase[]
}

// ==========================================
// CATÁLOGO: CATEGORÍAS, MARCAS, UNIDADES Y PROVEEDORES
// ==========================================

model Category {
  id            Int                 @id @default(autoincrement())
  name          String
  companyId     Int
  company       Company             @relation(fields: [companyId], references: [id], onDelete: Cascade)
  products      Product[]

  @@unique([companyId, name])
}

model Brand {
  id            Int                 @id @default(autoincrement())
  name          String
  companyId     Int
  company       Company             @relation(fields: [companyId], references: [id], onDelete: Cascade)
  products      Product[]

  @@unique([companyId, name])
}

model Unit {
  id            Int                 @id @default(autoincrement())
  name          String              // Ej: Unidad, Caja, Libra
  abbreviation  String              // Ej: und, cja, lb
  companyId     Int
  company       Company             @relation(fields: [companyId], references: [id], onDelete: Cascade)
  products      Product[]

  @@unique([companyId, name])
}

model Supplier {
  id            Int                 @id @default(autoincrement())
  name          String              // Razón social o negocio
  contact       String?             // Asesor o contacto
  phone         String?
  email         String?
  nrc           String?
  address       String?
  createdAt     DateTime            @default(now())
  updatedAt     DateTime            @updatedAt

  companyId     Int
  company       Company             @relation(fields: [companyId], references: [id], onDelete: Cascade)

  products      Product[]
  purchases     Purchase[]
}

// ==========================================
// PRODUCTOS Y EXISTENCIAS
// ==========================================

model Product {
  id             Int                 @id @default(autoincrement())
  code           String
  barcode        String?
  name           String
  description    String?
  purchasePrice  Decimal             @db.Decimal(10, 2)
  salePrice      Decimal             @db.Decimal(10, 2)
  wholesalePrice Decimal?            @db.Decimal(10, 2)
  minStock       Int                 @default(5)
  hasIva         Boolean             @default(false)
  ivaRate        Decimal             @default(13.0) @db.Decimal(5, 2)
  isDeclarable   Boolean             @default(true)
  expiryDate     DateTime?
  isActive       Boolean             @default(true)
  createdAt      DateTime            @default(now())
  updatedAt      DateTime            @updatedAt

  companyId      Int
  company        Company             @relation(fields: [companyId], references: [id], onDelete: Cascade)

  categoryId     Int
  category       Category            @relation(fields: [categoryId], references: [id])

  brandId        Int?
  brand          Brand?              @relation(fields: [brandId], references: [id])

  unitId         Int?
  unit           Unit?               @relation(fields: [unitId], references: [id])

  supplierId     Int?
  supplier       Supplier?           @relation(fields: [supplierId], references: [id])

  inventories    Inventory[]
  saleItems      SaleItem[]
  purchaseItems  PurchaseItem[]
  movements      InventoryMovement[]

  @@unique([companyId, code])
  @@unique([companyId, barcode])
}

model Inventory {
  id            Int                 @id @default(autoincrement())
  productId     Int
  branchId      Int
  quantity      Int                 @default(0)
  updatedAt     DateTime            @updatedAt

  product       Product             @relation(fields: [productId], references: [id], onDelete: Cascade)
  branch        Branch              @relation(fields: [branchId], references: [id], onDelete: Cascade)

  @@unique([productId, branchId])
}

model InventoryMovement {
  id             Int                @id @default(autoincrement())
  productId      Int
  userId         Int
  type           MovementType
  quantity       Int
  quantityBefore Int
  quantityAfter  Int
  reason         String?
  createdAt      DateTime           @default(now())

  product        Product            @relation(fields: [productId], references: [id])
  user           User               @relation(fields: [userId], references: [id])
}

// ==========================================
// CLIENTES, VENTAS Y DETALLE
// ==========================================

model Customer {
  id            Int                 @id @default(autoincrement())
  name          String
  phone         String?
  email         String?
  address       String?
  createdAt     DateTime            @default(now())
  updatedAt     DateTime            @updatedAt

  companyId     Int
  company       Company             @relation(fields: [companyId], references: [id], onDelete: Cascade)

  sales         Sale[]
  credits       Credit[]
}

model Sale {
  id            Int                 @id @default(autoincrement())
  saleNumber    String
  customerId    Int?
  userId        Int
  branchId      Int
  paymentMethod PaymentMethod       @default(CASH)
  status        SaleStatus          @default(COMPLETED)

  subtotal      Decimal             @default(0.00) @db.Decimal(10, 2)
  discount      Decimal             @default(0.00) @db.Decimal(10, 2)
  taxAmount     Decimal             @default(0.00) @db.Decimal(10, 2)
  total         Decimal             @db.Decimal(10, 2)
  amountPaid    Decimal             @default(0.00) @db.Decimal(10, 2)
  changeAmount  Decimal             @default(0.00) @db.Decimal(10, 2)

  notes         String?
  createdAt     DateTime            @default(now())

  companyId     Int
  company       Company             @relation(fields: [companyId], references: [id], onDelete: Cascade)

  customer      Customer?           @relation(fields: [customerId], references: [id])
  user          User                @relation(fields: [userId], references: [id])
  branch        Branch              @relation(fields: [branchId], references: [id])
  items         SaleItem[]
  credit        Credit?

  cashShiftId   Int?
  cashShift     CashShift?          @relation(fields: [cashShiftId], references: [id])

  @@unique([companyId, saleNumber])
}

model SaleItem {
  id            Int                 @id @default(autoincrement())
  saleId        Int
  productId     Int
  quantity      Int
  unitPrice     Decimal             @db.Decimal(10, 2)
  purchasePrice Decimal             @default(0.00) @db.Decimal(10, 2)
  taxAmount     Decimal             @default(0.00) @db.Decimal(10, 2)
  subtotal      Decimal             @db.Decimal(10, 2)

  sale          Sale                @relation(fields: [saleId], references: [id], onDelete: Cascade)
  product       Product             @relation(fields: [productId], references: [id])
}

// ==========================================
// COMPRAS A PROVEEDORES
// ==========================================

model Purchase {
  id             Int                @id @default(autoincrement())
  invoiceNumber  String
  supplierId     Int
  branchId       Int
  userId         Int
  total          Decimal            @db.Decimal(10, 2)
  taxAmount      Decimal            @default(0.00) @db.Decimal(10, 2)
  notes          String?
  createdAt      DateTime           @default(now())

  companyId      Int
  company        Company            @relation(fields: [companyId], references: [id], onDelete: Cascade)

  supplier       Supplier           @relation(fields: [supplierId], references: [id])
  branch         Branch             @relation(fields: [branchId], references: [id])
  user           User               @relation(fields: [userId], references: [id])
  items          PurchaseItem[]
}

model PurchaseItem {
  id            Int                 @id @default(autoincrement())
  purchaseId    Int
  productId     Int
  quantity      Int
  unitCost      Decimal             @db.Decimal(10, 2)
  subtotal      Decimal             @db.Decimal(10, 2)

  purchase      Purchase            @relation(fields: [purchaseId], references: [id], onDelete: Cascade)
  product       Product             @relation(fields: [productId], references: [id])
}

// ==========================================
// CRÉDITOS Y FIADOS (CUENTAS POR COBRAR)
// ==========================================

model Credit {
  id            Int                 @id @default(autoincrement())
  saleId        Int                 @unique
  customerId    Int
  totalAmount   Decimal             @db.Decimal(10, 2)
  amountPaid    Decimal             @default(0.00) @db.Decimal(10, 2)
  balance       Decimal             @db.Decimal(10, 2)
  status        CreditStatus        @default(PENDING)
  dueDate       DateTime?
  notes         String?
  createdAt     DateTime            @default(now())
  updatedAt     DateTime            @updatedAt

  companyId     Int
  company       Company             @relation(fields: [companyId], references: [id], onDelete: Cascade)

  sale          Sale                @relation(fields: [saleId], references: [id])
  customer      Customer            @relation(fields: [customerId], references: [id])
  payments      CreditPayment[]
}

model CreditPayment {
  id            Int                 @id @default(autoincrement())
  creditId      Int
  amount        Decimal             @db.Decimal(10, 2)
  paymentMethod PaymentMethod       @default(CASH)
  notes         String?
  createdAt     DateTime            @default(now())

  credit        Credit              @relation(fields: [creditId], references: [id], onDelete: Cascade)
}

// ==========================================
// ARQUEO, APERTURA Y CIERRE DE CAJA
// ==========================================

model CashShift {
  id            Int                 @id @default(autoincrement())
  branchId      Int
  userId        Int
  status        CashShiftStatus     @default(OPEN)

  openingCash   Decimal             @db.Decimal(10, 2) // Fondo inicial
  expectedCash  Decimal?            @db.Decimal(10, 2) // Calculado por el sistema
  countedCash   Decimal?            @db.Decimal(10, 2) // Dinero físico contado
  difference    Decimal?            @db.Decimal(10, 2) // Faltante o sobrante
  notes         String?

  openedAt      DateTime            @default(now())
  closedAt      DateTime?

  companyId     Int
  company       Company             @relation(fields: [companyId], references: [id], onDelete: Cascade)

  branch        Branch              @relation(fields: [branchId], references: [id])
  user          User                @relation(fields: [userId], references: [id])
  sales         Sale[]
  movements     CashMovement[]
}

model CashMovement {
  id            Int                 @id @default(autoincrement())
  cashShiftId   Int
  userId        Int
  type          CashMovementType
  amount        Decimal             @db.Decimal(10, 2)
  description   String
  createdAt     DateTime            @default(now())

  cashShift     CashShift           @relation(fields: [cashShiftId], references: [id], onDelete: Cascade)
  user          User                @relation(fields: [userId], references: [id])
}


Comandos de Sincronización en la Terminal

Para sincronizar este esquema y actualizar el cliente dentro de tu carpeta backend:
cd backend
npx prisma db push
npx prisma generate
```[cite: 1]
