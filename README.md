<div align="center">

# 🏋️‍♂️ PLATINUM GYM WEB
### *Club de Fitness Premium & Spa — Plataforma Full-Stack con Infraestructura Cloud*

![Status](https://img.shields.io/badge/Status-Active_Portfolio-d4af37?style=for-the-badge&labelColor=09090b)
![Frontend](https://img.shields.io/badge/Frontend-HTML5_·_CSS3_·_JS_(ES6+)-18181b?style=for-the-badge&labelColor=09090b&logoColor=facc15)
![Backend](https://img.shields.io/badge/Backend-Node.js_·_Express.js-18181b?style=for-the-badge&labelColor=09090b&logoColor=4ade80)
![Cloud](https://img.shields.io/badge/Cloud-Azure_Blob_Storage_·_SAS-09090b?style=for-the-badge&labelColor=18181b&color=d4af37)
![Database](https://img.shields.io/badge/Database-MySQL-09090b?style=for-the-badge&labelColor=18181b&color=eab308)
![Deployment](https://img.shields.io/badge/Deploy-Vercel-09090b?style=for-the-badge&labelColor=18181b&color=d4af37)

<p>
  <strong>Plataforma web integral para incorporación de miembros, gestión de membresías (Steel, Titanium, Platinum VIP), validación de seguridad y emisión de recibos en PDF almacenados en la nube.</strong>
</p>

</div>

---

## ✨ Características Principales

* **🎨 Interfaz Oscura & Dorada de Alta Gama:** Landing page responsiva con tarjeta de crédito interactiva en tiempo real, resumen de suscripción dinámico y vista de facturación/historial de pagos.
* **🔐 Validación Robusta de Contraseña:** Control de longitud (`8–24` caracteres), verificación en tiempo real de mayúsculas, minúsculas, números y caracteres especiales, checklist visual y botón para mostrar/ocultar clave.
* **📄 Generación y Descarga Segura de Recibos PDF:** Creación automática de comprobantes de transacción (`TXN-PLAT-...`) respaldados en **Azure Blob Storage** y entregados mediante **SAS Tokens (Shared Access Signatures)** temporales desde el endpoint `/api/recibo`.
* **🗄️ Persistencia y Resiliencia en Producción:** Integración con **MySQL** (`platinumgym`) para almacenar registros y transacciones, con mecanismos *fail-safe* para entornos serverless o sin acceso directo a base de datos local.

---

## ☁️ Arquitectura & Infraestructura Cloud

```text
[ Cliente Web (HTML5 / CSS3 / JS) ]
        │
        ├── Registro + Validación de Contraseña + Tarjeta Interactiva
        ▼
[ API Backend (Node.js / Express - server.js) ]
        │
        ├──▶ [ Base de Datos MySQL (platinumgym) ]  ──▶ Miembros y transacciones
        │
        └──▶ [ Azure Blob Storage (Contenedor de Recibos) ]
                    │
                    └── Genera SAS Token temporal (15 min) via /api/recibo
                          │
                          ▼
               [ Descarga segura del PDF ]
