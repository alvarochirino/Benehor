// =====================================================================
// Reglas de negocio del servidor. Repiten las de la interfaz para que nadie
// pueda saltarlas llamando a la API: la web y la app reciben el mismo mensaje.
//
//   REGLAS[coleccion](doc, id, db, usuario, previo)
//     doc      documento que se va a guardar (la regla puede completarlo)
//     previo   documento anterior, o undefined si es nuevo
//     Para rechazar: throw reglaNegocio('mensaje para el usuario')
// =====================================================================
import { reglaNegocio } from '../servicios/errores.js';
import { comercial } from './comercial.js';
import { propietarios } from './propietarios.js';
import { obra } from './obra.js';
import { finanzas, anularMov } from './finanzas.js';
import { operacion } from './operacion.js';
import { ambiente } from './ambiente.js';

/** Reglas al borrar: AL_BORRAR[coleccion](db, documento) */
export const AL_BORRAR = {
  movs: anularMov,
  cargos(_db, c) {
    if (c.est !== 'Pendiente') throw reglaNegocio('Solo se borra un cargo pendiente.');
  }
};

export const REGLAS = { ...comercial, ...propietarios, ...obra, ...finanzas, ...operacion, ...ambiente };
