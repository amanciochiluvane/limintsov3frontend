import { Navigate } from 'react-router-dom';
import { useCurrentUser } from '../../hooks/useEventos';
import { useLanguage } from '../../contexts/LanguageContext';
import { toast } from 'react-hot-toast';
import { useEffect } from 'react';

const PrivateRoute = ({ children }) => {
    const { data: currentUser, isLoading, isError } = useCurrentUser();
    const { language } = useLanguage();


    useEffect(() => {
        if (isError) {
            const message = language === 'en' 
                ? 'Session expired or invalid. Please log in again.' 
                : 'Sessão expirada ou inválida. Por favor, inicie sessão novamente.';
            
            toast.error(message);
        }
    }, [isError, language]);

    
    if (isLoading) {
        return (
            <div className="loading-spinner-container222">
                <div className="loading-spinner222"></div>
            </div>
        );
    }

   
    if (isError || !currentUser) {
        return <Navigate to="/criar-conta" replace />;
    }

  
    return children;
};

export default PrivateRoute;