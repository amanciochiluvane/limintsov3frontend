import { lazy, Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import Carregando from './Carregando';
import { useCurrentUser } from '../hooks/useEventos';

const EnviosEmailAviso = lazy(() => import('./EnviosEmailAviso/EnviosEmailAviso'));

const UserRoute = ({ children }) => {
  const {
    data: user,
    isLoading,
    isError,
  } = useCurrentUser();

 
  if (isLoading) {
    return <Carregando />;
  }


  if (isError || !user) {
    return <Navigate to="/login" replace />;
  }


  

  return (
    <>
      {children}
      {/* convites por email a sair aos poucos: progresso em qualquer página */}
      <Suspense fallback={null}><EnviosEmailAviso eventoId={user?.user?.evento_id} /></Suspense>
    </>
  );
};

export default UserRoute;