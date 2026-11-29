import { useQuery } from '@tanstack/react-query';
import * as mesasService from '../services/mesasService';

/** Mesas do evento (id e nome). */
export const useMesas = (eventoId) => {
  return useQuery({
    queryKey: ['mesas', eventoId],
    queryFn: () => mesasService.getMesas(eventoId),
    enabled: !!eventoId,
  });
};

export default { useMesas };
