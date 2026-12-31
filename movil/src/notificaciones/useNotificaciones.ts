import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { rutaDe } from '../modulos';

/**
 * Con sesión iniciada: al tocar una notificación (también con la app cerrada) abre el módulo que indica;
 * con la app abierta muestra el mensaje dentro de la app y actualiza los datos.
 */
export function useNotificaciones(activo: boolean, mostrar: (m: string) => void) {
  const router = useRouter(),
    qc = useQueryClient(),
    atendida = useRef<string | null>(null);
  useEffect(() => {
    if (!activo || Platform.OS === 'web') return;
    const abrir = (r: Notifications.NotificationResponse | null) => {
      if (!r || r.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER || atendida.current === r.notification.request.identifier) return;
      atendida.current = r.notification.request.identifier;
      void qc.invalidateQueries();
      const destino = rutaDe(String(r.notification.request.content.data?.modulo ?? '')) ?? '/notificaciones';
      setTimeout(() => router.push(destino as never), 0);
      void Notifications.clearLastNotificationResponseAsync();
    };
    void Notifications.getLastNotificationResponseAsync()
      .then(abrir)
      .catch(() => undefined);
    const toque = Notifications.addNotificationResponseReceivedListener(abrir);
    const llegada = Notifications.addNotificationReceivedListener(n => {
      void qc.invalidateQueries();
      const { title, body } = n.request.content;
      if (title || body) mostrar([title, body].filter(Boolean).join(': '));
    });
    return () => {
      toque.remove();
      llegada.remove();
    };
  }, [activo, router, qc, mostrar]);
}
