import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import { Icono } from '../componentes/iconos';
import { texto, useTema } from '../tema';

export const useBandeja = () => useQuery({ queryKey: ['notificaciones'], queryFn: api.notificaciones.lista, refetchInterval: 30_000 });

/** Campana del encabezado: cuántas notificaciones faltan leer. */
export function Campana() {
  const c = useTema(),
    router = useRouter(),
    n = useBandeja().data?.sinLeer ?? 0;
  return (
    <Pressable
      onPress={() => router.push('/notificaciones')}
      accessibilityRole="button"
      accessibilityLabel={n ? `Notificaciones: ${n} sin leer` : 'Notificaciones'}
      style={{
        position: 'absolute',
        right: 16,
        top: 16,
        zIndex: 2,
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(6,40,43,0.6)'
      }}
    >
      <Icono nombre="avisos" color="#FFFFFF" />
      {n > 0 && (
        <View
          style={{
            position: 'absolute',
            top: 2,
            right: 0,
            minWidth: 20,
            height: 20,
            borderRadius: 10,
            paddingHorizontal: 4,
            backgroundColor: c.gold,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Text style={[texto(12, 700), { color: '#FFFFFF' }]}>{n > 9 ? '9+' : n}</Text>
        </View>
      )}
    </Pressable>
  );
}
