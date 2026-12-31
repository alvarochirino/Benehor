# 03 · Usuarios, vistas y acciones

Trece perfiles. La web y la app usan los mismos permisos: `database/semillas/datos/roles-y-modulos.json` (qué pantallas) y `permisos.json` (qué datos). El servidor los comprueba en cada petición.

Contraseña de todos los usuarios de prueba: `Benehor2026`. No se crean en producción.

| Perfil | Correo de prueba | Abre en | Pestañas de la app (más «Más») |
|---|---|---|---|
| Super usuario | super@benehor.test | Centro de mando | Mando, Pagos, Ventas, Obra |
| Administración | administracion@benehor.test | Centro de mando | Mando, Obra, Pagos, Portería |
| Contratista | contratista@benehor.test | Mi contrato | Contrato, Imágenes |
| Fiscal de obra | fiscal@benehor.test | Fiscalización | Fiscal, Plano, Obra, Empleo |
| Comercial | comercial@benehor.test | Ventas y lotes | Ventas, Plano, Renta, Imágenes |
| Propietario | propietario@benehor.test | Mi lote | Mi lote, Cuenta, Servicios, Avisos |
| Portero | portero@benehor.test | Portería y accesos | Portería |
| Inversor o banco | inversor@benehor.test | Centro de mando | Mando, Ventas, Plano, Obra |
| Filántropo | filantropo@benehor.test | Empleo y capacitación | Empleo, MRV, Imágenes |
| Consultor ambiental | ambiental@benehor.test | Monitoreo MRV | MRV, Plano, Evidencias, Puertas |
| Consultor técnico | tecnico@benehor.test | Centro de mando | Mando, Plano, Obra, TDR |
| Fiduciario | fiduciario@benehor.test | Centro de mando | Mando, Fondos, Socios, Obra |
| Socio saliente | socio@benehor.test | Salida de socios | Socios |

**Vínculos que hay que respetar**

- **Contratista:** el nombre del usuario debe ser igual al «Contratista» del paquete en Avance de obra.
- **Socio:** el nombre del usuario debe ser igual al de su adhesión.
- **Propietario:** se le asigna un lote ya reservado o vendido (`seguridad.usuarios.lote`). En los datos de prueba, el 79, que es el que muestra el prototipo.

## Administrar usuarios

En **Usuarios y bitácora** (web y app), solo el super usuario:

- **Crear y editar:** nombre, correo, cargo, perfil y, en propietarios, lote. Cambiar el correo, el perfil o la contraseña cierra las sesiones de esa persona.
- **Restablecer la contraseña** o **desbloquear** una cuenta bloqueada por intentos fallidos: desde «Editar».
- **Cerrar sesiones:** desde «Editar», por ejemplo si se pierde un teléfono.
- **Desactivar:** impide el ingreso y conserva los registros. Los usuarios no se borran.

Nadie puede desactivarse ni cambiar su propio perfil, y siempre queda un super usuario activo. Cada persona cambia su contraseña tocando su nombre en la web, o en **Más → Cambiar contraseña** en la app.

## Qué hace cada perfil

### Super usuario

Dirige y administra el sistema.

- Todo lo que hacen los demás perfiles
- Validar o rechazar los pagos que declaran los propietarios
- Crear cargos y registrar cobros
- Crear, activar y desactivar usuarios; leer la bitácora

Ve y edita los 32 módulos de la web.

Solo en la web: Asistente, Reportes, Normativa y capacidad, Aeródromo y marina, Fase 1 y crédito, Energía, Agua y saneamiento.

### Administración

Opera el desarrollo día a día.

- Informar avance y asignar paquetes (sin certificar)
- Programar y completar servicios; publicar avisos
- Registrar compromisos, gastos y pagos de Fase 1A
- Solicitar desembolsos (en el prototipo también puede revisarlos)
- Actualizar puertas y permisos, riesgos y mantenimiento
- Portería, pool de renta y revisión de evidencias

**Edita:** Puertas y permisos, App de residentes, Plano maestro, Pool de renta, Avance de obra, TDR y cotizaciones, Presupuesto Fase 1A, Fideicomiso, Operación y mantenimiento, Portería y accesos, Clima, carbono y evidencias, Riesgos.

**Consulta:** Centro de mando, Imágenes del proyecto, Asistente, Reportes, Normativa y capacidad, Aeródromo y marina, Ventas y lotes, Data room, Fiscalización, Costos, Energía, Agua y saneamiento, Empleo y capacitación, Monitoreo MRV.

Solo en la web: Asistente, Reportes, Normativa y capacidad, Aeródromo y marina, Energía, Agua y saneamiento.

### Contratista

Ejecuta sus paquetes de obra. Solo ve lo suyo.

- Informar el avance físico y el costo
- Responder observaciones del fiscal
- Reportar la planilla de empleo del mes

**Edita:** Mi contrato.

**Consulta:** Imágenes del proyecto.

### Fiscal de obra

Controla calidad y avance.

- Certificar u observar avances
- Abrir, devolver y cerrar observaciones
- Validar u observar planillas de empleo

**Edita:** Avance de obra, Fiscalización, Empleo y capacitación.

**Consulta:** Puertas y permisos, Imágenes del proyecto, Plano maestro, TDR y cotizaciones, Data room, Clima, carbono y evidencias, Riesgos, Monitoreo MRV.

### Comercial

Vende y atiende interesados.

- Reservar, vender, confirmar, liberar y marcar en mora
- Agendar y seguir visitas
- Registrar y cancelar reservas de renta
- Cotizar planes de pago

**Edita:** Ventas y lotes, Pool de renta.

**Consulta:** Imágenes del proyecto, Plano maestro.

### Portero

Controla el acceso.

- Registrar ingresos y salidas
- Dar ingreso a visitas agendadas
- Anotar novedades

**Edita:** Portería y accesos.

### Inversor o banco

Banco o inversor. Solo lectura.

- Consultar costos, avance, riesgos, fideicomiso e impacto

**Consulta:** Centro de mando, Puertas y permisos, Imágenes del proyecto, Asistente, Reportes, Plano maestro, Normativa y capacidad, Aeródromo y marina, Ventas y lotes, Pool de renta, Avance de obra, TDR y cotizaciones, Data room, Costos, Fase 1 y crédito, Presupuesto Fase 1A, Fideicomiso, Energía, Agua y saneamiento, Operación y mantenimiento, Clima, carbono y evidencias, Empleo y capacitación, Riesgos, Monitoreo MRV.

Solo en la web: Asistente, Reportes, Normativa y capacidad, Aeródromo y marina, Fase 1 y crédito, Energía, Agua y saneamiento.

### Filántropo

Revisa el empleo generado. Solo lectura.

- Consultar empleo validado, capacitación y monitoreo ambiental

**Consulta:** Imágenes del proyecto, Empleo y capacitación, Monitoreo MRV.

### Consultor ambiental

Monitorea el impacto ambiental.

- Registrar y corregir mediciones MRV
- Cargar evidencias y revisar las de otros
- Marcar condiciones de carbono

**Edita:** Clima, carbono y evidencias, Monitoreo MRV.

**Consulta:** Puertas y permisos, Imágenes del proyecto, Plano maestro, Normativa y capacidad, Data room, Energía, Agua y saneamiento, Riesgos.

Solo en la web: Normativa y capacidad, Energía, Agua y saneamiento.

### Consultor técnico

Asesora en territorio y obra.

- Asignar lotes a tramos y actualizar su estado
- Registrar y retirar ofertas
- Usar la calculadora de capacidad (web)

**Edita:** Plano maestro, Normativa y capacidad, TDR y cotizaciones.

**Consulta:** Centro de mando, Puertas y permisos, Imágenes del proyecto, Asistente, Reportes, Aeródromo y marina, Avance de obra, Data room, Costos, Energía, Agua y saneamiento, Clima, carbono y evidencias, Riesgos, Monitoreo MRV.

Solo en la web: Asistente, Reportes, Normativa y capacidad, Aeródromo y marina, Energía, Agua y saneamiento.

### Fiduciario

Administra las cuentas del fideicomiso.

- Revisar, aprobar, pagar o rechazar desembolsos
- Registrar adhesiones y pagos de salida de socios

**Edita:** Fideicomiso, Salida de socios.

**Consulta:** Centro de mando, Puertas y permisos, Asistente, Reportes, Plano maestro, Avance de obra, Data room, Costos, Fase 1 y crédito, Presupuesto Fase 1A, Riesgos.

Solo en la web: Asistente, Reportes, Fase 1 y crédito.

### Socio saliente

Socio que vende su participación. Solo ve lo suyo.

- Consultar su adhesión, tramos y pagos recibidos

**Consulta:** Salida de socios.

### Propietario

Dueño de un lote. Solo ve el suyo.

- Declarar el pago de una cuota o un cargo con comprobante
- Pedir y cancelar servicios
- Leer avisos; en la app, además, compartir recibos y ver su renta

**Edita:** Mi lote.

**Consulta:** Imágenes del proyecto.

## Notificaciones

Las decide `backend/src/servicios/notificaciones.js`. Llegan a la campana de la web, a la bandeja de la app y, por push, al teléfono. Quien hace el cambio no recibe su propio aviso.

| Qué pasa | Quién se entera |
|---|---|
| El propietario declara un pago | Super usuario |
| El pago se valida o se rechaza | Propietario |
| Se pide o cancela un servicio | Super usuario y administración |
| El servicio se programa o completa | Propietario |
| Nuevo cargo o cobro | Propietario |
| Nuevo aviso | Todos los propietarios |
| Entra alguien a «Lote N» | Propietario de ese lote |
| Se reserva su villa | Propietario de ese lote |
| Lote reservado, vendido, en mora o liberado | Super usuario y comercial |
| Visita agendada | Portero y comercial |
| Novedad en portería | Super usuario y administración |
| Avance informado | Fiscal |
| Avance certificado u observado | Contratista (y administración si se certifica) |
| Observación abierta, devuelta o cerrada | Contratista (si es crítica, también super usuario y administración) |
| Observación respondida | Fiscal |
| Planilla enviada | Fiscal |
| Planilla validada u observada | Contratista (si se valida, también filántropo) |
| Desembolso solicitado | Fiduciario y super usuario |
| Desembolso con decisión | Administración y super usuario |
| Pago de salida | Socio |
| Evidencia cargada o revisada | Administración, consultor ambiental y quien la cargó |
| Oxígeno bajo 5 mg/L en canales | Super usuario y administración |
