# Alivia · Deudas reales, ayuda real

Plataforma web y app Android donde las personas publican sus deudas con el **Estado** (Hacienda, Seguridad Social, ayuntamientos…) o con **bancos** (hipotecas, préstamos, tarjetas…), y donde **benefactores** con capacidad económica pueden revisarlas y decidir pagarlas voluntariamente.

- 🌐 Web: https://melvinfranco99.github.io/alivia/
- 📱 APK Android: https://melvinfranco99.github.io/alivia/alivia.apk (también en [Releases](https://github.com/melvinfranco99/alivia/releases/latest))

## Funcionalidades

| Persona deudora | Benefactor |
|---|---|
| Publica la deuda en 4 pasos: acreedor, importe exacto al céntimo, explicación detallada y pruebas | Explora y filtra por tipo de acreedor, categoría, país, moneda, estado e importe |
| Las **pruebas, la referencia completa y las instrucciones de pago son privadas** | Pulsa “Quiero pagar esta deuda”, indica cuánto cubrir y se presenta |
| Aprueba o rechaza cada solicitud de acceso | Tras la aprobación ve documentos, referencia y cómo pagar **directamente al acreedor** |
| Actualiza el importe cubierto o marca la deuda como pagada | Sigue el estado de sus solicitudes en su panel |

Alivia no recibe ni intermedia dinero: el pago se hace siempre al acreedor oficial.

## Arquitectura

- **React 19 + Vite** (SPA con `HashRouter`, base relativa → funciona en GitHub Pages y dentro del APK).
- **Capacitor 8** para la app Android (carpeta `android/`).
- **Datos** (`src/lib/api.js`) con dos motores intercambiables:
  - **Modo demo** (por defecto): base de datos en `localStorage` con casos de ejemplo. Cuentas: `deudor@demo.alivia` y `benefactor@demo.alivia`, contraseña `demo1234`.
  - **Supabase** (producción): autenticación, Postgres con Row Level Security y almacenamiento privado de pruebas.
- **GitHub Actions** (`.github/workflows/deploy.yml`): en cada push a `main` compila el APK firmado, crea una Release y despliega la web (con el APK incluido) en GitHub Pages.

## Activar el backend real (Supabase)

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. En **SQL Editor** ejecuta `supabase/schema.sql` completo (tablas, RLS, bucket privado `proofs`).
3. En **Authentication → URL Configuration** añade `https://melvinfranco99.github.io/alivia/` como Site URL.
4. En GitHub → *Settings → Secrets and variables → Actions* crea `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (Project Settings → API).
5. Relanza el workflow (*Actions → Build APK y desplegar web → Run workflow*). La web y el APK pasarán a usar Supabase.

Para verificar usuarios (insignia ✓) pon `verified = true` en la tabla `profiles` desde el panel de Supabase.

## Desarrollo local

```bash
npm install
cp .env.example .env    # opcional: datos de Supabase
npm run dev             # web en http://localhost:5173
npm run android:build   # APK de depuración (requiere Android SDK y JDK 21)
```

## Seguridad de las pruebas

- `debt_private` y `proofs` solo son legibles por el titular o por benefactores con solicitud **aprobada** (función `can_see_private`).
- Los archivos viven en un bucket privado; se sirven con URLs firmadas de 30 minutos.
- Solo cuentas con rol `benefactor` pueden solicitar acceso; los usuarios no pueden cambiarse el rol ni auto‑verificarse.
