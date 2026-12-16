# Fechas, recurrencia y recordatorios locales

Especificación propuesta para la [issue #12](https://github.com/ralaindev/Tareapps/issues/12).
FE01 tiene implementación experimental local; el estado de verificación está en
`TECH_PLAN.md`. La implementación se divide en entregas revisables;
sin cuentas, sincronización, servicios de notificaciones remotos ni infraestructura de pago.

## FE01 — Fecha límite opcional

| Selección | Dato persistido | Al cambiar la zona del dispositivo |
| --- | --- | --- |
| Sin fecha | Ninguno | Nada cambia. |
| Día sin hora | Fecha civil ISO `YYYY-MM-DD` | Sigue mostrando el mismo día. Solo se considera vencida cuando la fecha local actual es posterior. No se convierte en un instante UTC. |
| Día y hora | Fecha y hora civiles, zona IANA elegida (por defecto la actual) e instante UTC resuelto | El instante no cambia. Mostrar la hora de la zona elegida, identificando esa zona si difiere de la actual. |

Validar fechas reales; no corregir silenciosamente un 31 de febrero. En un salto horario,
mover una hora inexistente hacia delante por la duración del salto; si hay dos instantes
para la misma hora, elegir el primero. Mostrar la resolución antes de guardar una fecha
introducida a mano. En las recurrencias, resolver cada fecha candidata con las reglas de
su zona, sin desplazar las fechas posteriores por un ajuste puntual. Mantener el instante
resuelto de las ocurrencias ya creadas aunque se actualicen las reglas del sistema.

El vencimiento no mueve tareas, no altera el orden canónico ni cambia la búsqueda. En
Detallada, una fecha pasada se marca «Vencida» en Pendiente o En progreso; Hecho conserva
la fecha sin marcarla. El indicador se recalcula al volver a primer plano y al entrar en
el siguiente minuto mientras el tablero esté abierto, sin enviar notificaciones. Compacta
conserva solo el título. No se altera el comportamiento de tareas existentes sin fecha.

## FE02 — Recurrencia por completado

- Requiere fecha límite como ancla. Frecuencias iniciales: diaria, semanal (mismo día de la
  semana) y mensual (mismo número de día, o último día del mes si no existe). Mantener siempre
  el ancla: 31 de enero → último día de febrero → 31 de marzo. No usar saltos de 24 horas
  en UTC para reglas de calendario. Una serie de días sin hora guarda también su zona IANA,
  para determinar el día de referencia al generar sin depender de viajes del usuario.
- Al mover la ocurrencia más reciente a Hecho, crear en Pendiente la primera posición que:
  **(a)** sea posterior a la posición de esa ocurrencia y **(b)** tenga fecha civil o instante
  estrictamente posterior al momento del completado (día local en zona de la serie para fechas
  sin hora). Completar pronto no adelanta el calendario; completar tarde omite posiciones
  vencidas y no crea atrasos en lote. Copiar título y descripción; si hay checklist, copiar
  sus textos y orden con IDs nuevos y marcas desactivadas. Una ocurrencia creada no se
  vuelve a generar al reabrir una tarea histórica o cambiar su estado otra vez.
- Editar el contenido o la fecha de una ocurrencia afecta solo a esa tarea. Cambiar la regla
  o su ancla exige detener la serie anterior y activar explícitamente una nueva. Detener no
  borra ocurrencias. Eliminar una ocurrencia no genera otra; eliminar la última activa detiene
  la serie, y deshacer el borrado restaura también ese vínculo si no se ha modificado.
- La transición a Hecho y la creación del sucesor se confirman en la misma transacción.
  El Deshacer de ese movimiento retira el sucesor solo si sigue intacto; si cambió, rechazar
  toda la reversión con un mensaje, nunca borrar los cambios nuevos. Revertir transaccionalmente
  la posición de la serie para poder completar de nuevo sin duplicados. Archivar no genera.

### Identidad y reintentos

Asignar a cada serie un UUID estable y numerar posiciones a partir de su ancla, incluyendo
las omitidas. Restricción única `(seriesId, position)` y cursor de última posición emitida
en SQLite. Revalidar el origen y su revisión al escribir, dentro de la cola y transacción;
repetir el mismo comando no cambia el cursor ni inserta otra fila. Borrar un sucesor no
rebobina el cursor; solo el Deshacer exitoso de su generación puede hacerlo. Mantener IDs
al exportar o importar en una futura entrega, sin unir series solo porque tengan igual título.

La app local solo garantiza unicidad en una base. Si en el futuro hay varias réplicas de la
misma serie, la unicidad local no evita decisiones divergentes al completar offline en instantes
distintos. Antes de sincronizar, exigir una autoridad que acepte una sola transición por
ocurrencia de origen, aplique un único cursor y reconcilie conflictos explícitamente. La clave de
posición deduplica la misma ocurrencia, no resuelve por sí sola dos sucesores de posiciones
distintas. Esa coordinación queda fuera de la entrega local.

## FE03 — Aviso local opcional

Un aviso por ocurrencia activa con fecha y hora: en la fecha límite o 15 minutos antes.
Las fechas sin hora no habilitan avisos; para recibir uno hay que escoger una hora. No
programar avisos vencidos ni crear avisos para ocurrencias saltadas. Si se activa en una
serie, copiar la preferencia al sucesor y programar solo después de que exista.

- Pedir permiso solo al activar el primer aviso. Si está denegado, no insistir; permitir
  guardar y completar la tarea, mostrar «Avisos desactivados por el sistema» y ofrecer
  acceso a Ajustes iniciado por el usuario. Al volver a primer plano, comprobar de nuevo.
- Después de guardar una edición, reconciliar el aviso deseado con el registrado en el
  sistema. Quitar fecha, desactivar aviso, completar, archivar o borrar cancela el anterior;
  restaurar o deshacer lo vuelve a evaluar solo si la hora sigue siendo futura. Detener una
  serie no cambia avisos de las tareas ya creadas que permanecen activas.
- SQLite es la fuente de verdad: guardar el deseo antes de llamar al SO. Identificar cada
  solicitud por tarea y revisión del aviso; al arrancar o volver a primer plano, eliminar
  solicitudes antiguas o duplicadas y reintentar conciliaciones fallidas. Si la programación
  falla, no revertir la tarea ni mostrar el aviso como programado. Un aviso ya entregado
  no se puede retirar como si nunca se hubiera visto.

Texto de ayuda: **«Los avisos dependen del sistema. Pueden retrasarse o no aparecer.»**
No pedir permisos de alarma exacta en la primera entrega. No prometer puntualidad ni entrega
con permisos revocados, modos de concentración, ahorro de batería o reinicios. Un aviso tampoco
ejecuta ninguna acción en la tarea ni hace avanzar la recurrencia en segundo plano.

## Entregas y verificación prevista

| Entrega | Evidencia necesaria antes de integrar |
| --- | --- |
| 1. Fechas | Funciones puras para fecha civil e instante; migración aditiva sobre el esquema integrado en ese momento, con rollback y reapertura SQLite; probar año bisiesto, medianoche en viaje, salto y solapamiento horario. Revisar formulario, temas y texto ampliado. |
| 2. Recurrencia | Transacción y restricción de unicidad; probar enero→febrero→marzo, completado temprano/tardío, doble pulsación/reintento tras reinicio, error de inserción, Deshacer con sucesor intacto o editado, y borrado o archivo sin generación. |
| 3. Avisos | Consultar Expo SDK efectivo y soporte de notificaciones locales antes de elegir API o compilación. Probar permiso concedido/denegado/revocado, edición, cancelación, reinicio y reparación tras fallo. Verificar en Android e iOS compatibles; un test simulado no demuestra entrega del SO. |

Esta rama de integración local usa Archivo en v3 y FE01 en v4. La antigua v3 de FE01
solo se usó en pruebas aisladas y es migrable a v4; no se distribuye. Checklist queda
para una versión posterior.
FE02 y FE03 siguen siendo diseño; no se han añadido dependencias ni permisos nativos.
