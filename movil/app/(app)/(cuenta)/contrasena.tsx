import { useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { mensajeDe } from '@/api/cliente';
import { api } from '@/api/endpoints';
import { texto, useTema } from '@/tema';
import { Boton, Campo, Pantalla, Texto, useMensaje } from '@/componentes/ui';

/** Mismas reglas que backend/src/rutas/auth.js: 10 o más caracteres, letras y números. */
const regla = (s: string) =>
  s.length < 10 ? 'Debe tener al menos 10 caracteres.' : !/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(s) || !/\d/.test(s) ? 'Debe combinar letras y números.' : null;

export default function CambiarContrasena() {
  const c = useTema(),
    router = useRouter(),
    mostrar = useMensaje();
  const [actual, setActual] = useState(''),
    [nueva, setNueva] = useState(''),
    [repetida, setRepetida] = useState(''),
    [error, setError] = useState<string | null>(null),
    [enviando, setEnviando] = useState(false);
  const guardar = async () => {
    const e = !actual
      ? 'Escriba su contraseña actual.'
      : (regla(nueva) ?? (nueva !== repetida ? 'La nueva contraseña no coincide con la repetida.' : null));
    setError(e);
    if (e) return;
    setEnviando(true);
    try {
      await api.auth.cambiarContrasena(actual, nueva);
      mostrar('Contraseña actualizada. Se cerraron sus otras sesiones.');
      router.back();
    } catch (x) {
      setError(mensajeDe(x));
    } finally {
      setEnviando(false);
    }
  };
  return (
    <Pantalla volver titulo="Cambiar contraseña">
      <Campo
        etiqueta="Contraseña actual"
        value={actual}
        onChangeText={setActual}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
      />
      <Campo
        etiqueta="Nueva contraseña"
        value={nueva}
        onChangeText={setNueva}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        ayuda="Mínimo 10 caracteres, combinando letras y números."
      />
      <Campo
        etiqueta="Repita la nueva contraseña"
        value={repetida}
        onChangeText={setRepetida}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={guardar}
      />
      {error && <Text style={[texto(14, 600), { color: c.bad }]}>{error}</Text>}
      <Boton titulo="Guardar contraseña" cargando={enviando} onPress={guardar} />
      <Texto tenue tam={12}>
        Al cambiarla se cierran las sesiones abiertas en otros equipos; este teléfono sigue conectado.
      </Texto>
    </Pantalla>
  );
}
