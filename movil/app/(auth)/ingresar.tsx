import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { mensajeDe } from '../../src/api/cliente';
import { api } from '../../src/api/endpoints';
import type { Rol } from '../../src/api/tipos';
import { useSesion } from '../../src/sesion';
import { etiqueta, texto, titulo, useTema } from '../../src/tema';
import { Escena, Vidrio, type NombreEscena } from '../../src/componentes/escena';
import { Boton, Campo, Texto } from '../../src/componentes/ui';

const LOGO = require('../../assets/logo-blanco.png');
/** Imagen de fondo de cada perfil, igual que en la web (ESC_R en frontend/js/nucleo/navegacion.js). */
const ESCENA: Partial<Record<Rol, NombreEscena>> = {
  contratista: 'obra',
  fiscal: 'obra',
  portero: 'acceso',
  comercial: 'villas',
  prop: 'villas',
  filantropo: 'servicios',
  operativo: 'servicios',
  ambiental: 'bosque',
  tecnico: 'plano'
};

/** Ingreso de todos los perfiles. Con DEMO_MODE=true el servidor ofrece los usuarios de prueba. */
export default function Ingresar() {
  const c = useTema(),
    { ingresar } = useSesion();
  const [email, setEmail] = useState(''),
    [clave, setClave] = useState(''),
    [error, setError] = useState<string | null>(null),
    [enviando, setEnviando] = useState(false);
  const perfiles = useQuery({ queryKey: ['perfiles'], queryFn: api.auth.perfiles }).data?.perfiles ?? [],
    elegido = perfiles.find(p => p.email === email);

  const enviar = async () => {
    if (!email.trim() || !clave) return setError('Escriba su correo y su contraseña.');
    setError(null);
    setEnviando(true);
    try {
      await ingresar(email, clave);
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#06282B' }}>
      <Escena nombre={(elegido && ESCENA[elegido.rol]) || 'bahia'} />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', padding: 16, gap: 32 }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={{ gap: 8, paddingTop: 40, paddingHorizontal: 8 }}>
              <Image source={LOGO} style={{ width: 220, height: 45 }} resizeMode="contain" accessibilityLabel="Benehor" />
              <Text style={[titulo(40), { color: '#FFFFFF', marginTop: 24 }]}>Paraíso Escondido, en un solo lugar</Text>
              <Text style={[texto(16), { color: '#E3F2F0' }]}>Obra, ventas, portería, finanzas e impacto de Sarteneja, según su perfil.</Text>
            </View>
            <Vidrio tipo="hoja" estilo={{ borderRadius: 24 }}>
              <View style={{ padding: 24, gap: 16 }}>
                <Text style={[titulo(24), { color: c.ink }]}>Ingresar</Text>
                {perfiles.length > 0 && (
                  <>
                    <Text style={[etiqueta(), { color: c.muted }]}>Elija un usuario de prueba</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={{ marginHorizontal: -24 }}
                      contentContainerStyle={{ paddingHorizontal: 24, gap: 8 }}
                    >
                      {perfiles.map(p => (
                        <Pressable
                          key={p.email}
                          onPress={() => {
                            setEmail(p.email);
                            setClave(p.pass ?? '');
                            setError(null);
                          }}
                          accessibilityRole="button"
                          accessibilityState={{ selected: p === elegido }}
                          style={{
                            width: 152,
                            gap: 8,
                            padding: 16,
                            borderRadius: 16,
                            borderWidth: 2,
                            borderColor: p === elegido ? c.primary : c.line,
                            backgroundColor: c.surface
                          }}
                        >
                          <View
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 16,
                              backgroundColor: p.color,
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <Text style={[texto(12, 700), { color: '#FFFFFF' }]}>{p.ini}</Text>
                          </View>
                          <Texto negrita tam={14}>
                            {p.cargo}
                          </Texto>
                          <Texto tenue tam={12}>
                            {p.desc}
                          </Texto>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </>
                )}
                <Campo
                  etiqueta="Correo"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  textContentType="username"
                  returnKeyType="next"
                />
                <Campo
                  etiqueta="Contraseña"
                  value={clave}
                  onChangeText={setClave}
                  secureTextEntry
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={enviar}
                />
                {error && (
                  <Text accessibilityLiveRegion="polite" style={[texto(14, 600), { color: c.bad }]}>
                    {error}
                  </Text>
                )}
                <Boton titulo={elegido ? `Ingresar como ${elegido.cargo.toLowerCase()}` : 'Ingresar'} onPress={enviar} cargando={enviando} />
                <Texto tenue tam={12}>
                  Si olvidó su contraseña, pídala a la administración. Tras cinco intentos fallidos la cuenta se bloquea 15 minutos.
                </Texto>
              </View>
            </Vidrio>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
