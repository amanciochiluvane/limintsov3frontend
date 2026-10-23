import { useState, useEffect } from "react";
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './styleForms.css';
import { motion, AnimatePresence } from "framer-motion";

export default function FormDadosProtagonistas({ onSuccess }) {
    const [protagonista1, setProtagonista1] = useState({
        id: null,
        tipo: '',
        primeiro_nome: '',
        ultimo_nome: '',
        email: '',
        contacto: '',
        nome_pai: '',
        nome_mae: ''
    });

    const [protagonista2, setProtagonista2] = useState({
        id: null,
        tipo: 'Noiva',
        primeiro_nome: '',
        ultimo_nome: '',
        email: '',
        contacto: '',
        nome_pai: '',
        nome_mae: ''
    });

    const [loading, setLoading] = useState(false);
    const [tipoEvento, setTipoEvento] = useState('');
    const token = sessionStorage.getItem('token');

    useEffect(() => {
        fetchProtagonistasData();
    }, []);

    const fetchProtagonistasData = async () => {
        try {
            const eventoResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!eventoResponse.ok) {
                throw new Error('Failed to fetch event');
            }

            const eventoData = await eventoResponse.json();
            const fetchedTipoEvento = eventoData.tipo_evento;
            setTipoEvento(fetchedTipoEvento);

            const isSingleProtagonist = fetchedTipoEvento === 'Aniversário/Graduação/Batismo/Crisma';

            setProtagonista1(prev => ({
                ...prev,
                tipo: isSingleProtagonist ? 'Aniversariante' : 'Noivo'
            }));

            const response = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/protagonistas/${eventoData.id}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch protagonists');
            }

            const protagonistasData = await response.json();
          
            const prot1Data = protagonistasData.find(p => p.tipo === (isSingleProtagonist ? p.tipo : 'Noivo')) || {};
            const prot2Data = !isSingleProtagonist ? protagonistasData.find(p => p.tipo === 'Noiva') || {} : {};

            setProtagonista1({
                id: prot1Data.id || null,
                tipo: isSingleProtagonist ? prot1Data.tipo : 'Noivo',
                primeiro_nome: prot1Data.primeiro_nome || '',
                ultimo_nome: prot1Data.ultimo_nome || '',
                email: prot1Data.email || '',
                contacto: prot1Data.contacto || '',
                nome_pai: prot1Data.nome_pai || '',
                nome_mae: prot1Data.nome_mae || ''
            });

            if (!isSingleProtagonist) {
                setProtagonista2({
                    id: prot2Data.id || null,
                    tipo: 'Noiva',
                    primeiro_nome: prot2Data.primeiro_nome || '',
                    ultimo_nome: prot2Data.ultimo_nome || '',
                    email: prot2Data.email || '',
                    contacto: prot2Data.contacto || '',
                    nome_pai: prot2Data.nome_pai || '',
                    nome_mae: prot2Data.nome_mae || ''
                });
            }
        } catch (error) {
            toast.error('Erro ao carregar dados dos protagonistas');
            console.error('Erro ao buscar protagonistas:', error);
        }
    };

    const handleInputChange = (tipo, field, value) => {
        if (tipo === 'protagonista1') {
            setProtagonista1(prev => ({ ...prev, [field]: value }));
        } else {
            setProtagonista2(prev => ({ ...prev, [field]: value }));
        }
    };

    const handleSubmit = async (tipo, e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const dataToSend = tipo === 'protagonista1' ? protagonista1 : protagonista2;
            const url = dataToSend.id 
                ? `${import.meta.env.VITE_APP_BACKEND_URL}/api/protagonistas/${dataToSend.id}`
                : `${import.meta.env.VITE_APP_BACKEND_URL}/api/protagonistas`;

            const method = dataToSend.id ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(dataToSend)
            });

            if (!response.ok) {
                throw new Error('Failed to save protagonist');
            }

            toast.success(`Dados do ${dataToSend.tipo.toLowerCase()} salvos com sucesso!`);
            await fetchProtagonistasData();

            const isSingleProtagonist = tipoEvento === 'Aniversário/Graduação/Batismo/Crisma';
            if (isSingleProtagonist || tipo === 'protagonista2') {
                onSuccess();
            }
        } catch (error) {
            toast.error(`Erro ao salvar dados do ${tipo === 'protagonista1' ? protagonista1.tipo.toLowerCase() : 'noiva'}`);
            console.error(`Erro ao salvar ${tipo}:`, error);
        } finally {
            setLoading(false);
        }
    };

    const isSingleProtagonist = tipoEvento === 'Aniversário/Graduação/Batismo/Crisma';

    return (
        <motion.div 
            className="form-popup-form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            aria-labelledby="form-title"
        >
            <div className="form-header">
                <motion.h3 
                    id="form-title"
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2 }}
                >
                    Dados Básicos
                    <motion.div 
                        className="header-decoration"
                        initial={{ width: 0 }}
                        animate={{ width: '100%' }}
                        transition={{ delay: 0.4, duration: 0.8 }}
                    />
                </motion.h3>
            </div>

            <AnimatePresence>
                <motion.section 
                    key="protagonist1-section"
                    className="protagonista-section"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                >
                    <div className="protagonista-header">
                        <div className="protagonista-title">
                            <h4>Dados do {protagonista1.tipo}</h4>
                        </div>
                    </div>

                    <form onSubmit={(e) => handleSubmit('protagonista1', e)}>
                        <div className="form-grid">
                            <div className="form-group11">
                                <label htmlFor="primeiro-nome-prot1">Primeiro Nome</label>
                                <motion.div whileHover={{ scale: 1.01 }}>
                                    <input
                                        id="primeiro-nome-prot1"
                                        type="text"
                                        value={protagonista1.primeiro_nome}
                                        onChange={(e) => handleInputChange('protagonista1', 'primeiro_nome', e.target.value)}
                                        placeholder="Primeiro nome"
                                        required
                                        aria-required="true"
                                    />
                                </motion.div>
                            </div>
                            <div className="form-group11">
                                <label htmlFor="ultimo-nome-prot1">Último Nome</label>
                                <motion.div whileHover={{ scale: 1.01 }}>
                                    <input
                                        id="ultimo-nome-prot1"
                                        type="text"
                                        value={protagonista1.ultimo_nome}
                                        onChange={(e) => handleInputChange('protagonista1', 'ultimo_nome', e.target.value)}
                                        placeholder="Último nome"
                                        required
                                        aria-required="true"
                                    />
                                </motion.div>
                            </div>
                            <div className="form-group11">
                                <label htmlFor="email-prot1">Email</label>
                                <motion.div whileHover={{ scale: 1.01 }}>
                                    <input
                                        id="email-prot1"
                                        type="email"
                                        value={protagonista1.email}
                                        onChange={(e) => handleInputChange('protagonista1', 'email', e.target.value)}
                                        placeholder="Email"
                                    />
                                </motion.div>
                            </div>
                            <div className="form-group11">
                                <label htmlFor="contacto-prot1">Contacto</label>
                                <motion.div whileHover={{ scale: 1.01 }}>
                                    <input
                                        id="contacto-prot1"
                                        type="tel"
                                        value={protagonista1.contacto}
                                        onChange={(e) => handleInputChange('protagonista1', 'contacto', e.target.value)}
                                        placeholder="Contacto"
                                    />
                                </motion.div>
                            </div>
                            {!isSingleProtagonist && (
                                <>
                                    <div className="form-group11">
                                        <label htmlFor="nome-pai-prot1">Nome do Pai</label>
                                        <motion.div whileHover={{ scale: 1.01 }}>
                                            <input
                                                id="nome-pai-prot1"
                                                type="text"
                                                value={protagonista1.nome_pai}
                                                onChange={(e) => handleInputChange('protagonista1', 'nome_pai', e.target.value)}
                                                placeholder="Nome do pai"
                                            />
                                        </motion.div>
                                    </div>
                                    <div className="form-group11">
                                        <label htmlFor="nome-mae-prot1">Nome da Mãe</label>
                                        <motion.div whileHover={{ scale: 1.01 }}>
                                            <input
                                                id="nome-mae-prot1"
                                                type="text"
                                                value={protagonista1.nome_mae}
                                                onChange={(e) => handleInputChange('protagonista1', 'nome_mae', e.target.value)}
                                                placeholder="Nome da mãe"
                                            />
                                        </motion.div>
                                    </div>
                                </>
                            )}
                        </div>
                        <motion.div 
                            className="form-actions"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                        >
                            <motion.button 
                                type="submit" 
                                disabled={loading} 
                                className="submit-btn"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.97 }}
                            >
                                {loading ? (
                                    <span className="loading">
                                        <span className="spinner"></span> Salvando...
                                    </span>
                                ) : (
                                    `Salvar ${protagonista1.tipo}`
                                )}
                            </motion.button>
                        </motion.div>
                    </form>
                </motion.section>

                {!isSingleProtagonist && (
                    <motion.section 
                        key="protagonist2-section"
                        className="protagonista-section"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.4 }}
                    >
                        <div className="protagonista-header">
                            <div className="protagonista-title">
                                <h4>Dados da Noiva</h4>
                            </div>
                        </div>

                        <form onSubmit={(e) => handleSubmit('protagonista2', e)}>
                            <div className="form-grid">
                                <div className="form-group11">
                                    <label htmlFor="primeiro-nome-prot2">Primeiro Nome</label>
                                    <motion.div whileHover={{ scale: 1.01 }}>
                                        <input
                                            id="primeiro-nome-prot2"
                                            type="text"
                                            value={protagonista2.primeiro_nome}
                                            onChange={(e) => handleInputChange('protagonista2', 'primeiro_nome', e.target.value)}
                                            placeholder="Primeiro nome"
                                            required
                                            aria-required="true"
                                        />
                                    </motion.div>
                                </div>
                                <div className="form-group11">
                                    <label htmlFor="ultimo-nome-prot2">Último Nome</label>
                                    <motion.div whileHover={{ scale: 1.01 }}>
                                        <input
                                            id="ultimo-nome-prot2"
                                            type="text"
                                            value={protagonista2.ultimo_nome}
                                            onChange={(e) => handleInputChange('protagonista2', 'ultimo_nome', e.target.value)}
                                            placeholder="Último nome"
                                            required
                                            aria-required="true"
                                        />
                                    </motion.div>
                                </div>
                                <div className="form-group11">
                                    <label htmlFor="email-prot2">Email</label>
                                    <motion.div whileHover={{ scale: 1.01 }}>
                                        <input
                                            id="email-prot2"
                                            type="email"
                                            value={protagonista2.email}
                                            onChange={(e) => handleInputChange('protagonista2', 'email', e.target.value)}
                                            placeholder="Email"
                                        />
                                    </motion.div>
                                </div>
                                <div className="form-group11">
                                    <label htmlFor="contacto-prot2">Contacto</label>
                                    <motion.div whileHover={{ scale: 1.01 }}>
                                        <input
                                            id="contacto-prot2"
                                            type="tel"
                                            value={protagonista2.contacto}
                                            onChange={(e) => handleInputChange('protagonista2', 'contacto', e.target.value)}
                                            placeholder="Contacto"
                                        />
                                    </motion.div>
                                </div>
                                <div className="form-group11">
                                    <label htmlFor="nome-pai-prot2">Nome do Pai</label>
                                    <motion.div whileHover={{ scale: 1.01 }}>
                                        <input
                                            id="nome-pai-prot2"
                                            type="text"
                                            value={protagonista2.nome_pai}
                                            onChange={(e) => handleInputChange('protagonista2', 'nome_pai', e.target.value)}
                                            placeholder="Nome do pai"
                                        />
                                    </motion.div>
                                </div>
                                <div className="form-group11">
                                    <label htmlFor="nome-mae-prot2">Nome da Mãe</label>
                                    <motion.div whileHover={{ scale: 1.01 }}>
                                        <input
                                            id="nome-mae-prot2"
                                            type="text"
                                            value={protagonista2.nome_mae}
                                            onChange={(e) => handleInputChange('protagonista2', 'nome_mae', e.target.value)}
                                            placeholder="Nome da mãe"
                                        />
                                    </motion.div>
                                </div>
                            </div>
                            <motion.div 
                                className="form-actions"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 }}
                            >
                                <motion.button 
                                    type="submit" 
                                    disabled={loading} 
                                    className="submit-btn"
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.97 }}
                                >
                                    {loading ? (
                                        <span className="loading">
                                            <span className="spinner"></span> Salvando...
                                        </span>
                                    ) : (
                                        'Salvar Noiva'
                                    )}
                                </motion.button>
                            </motion.div>
                        </form>
                    </motion.section>
                )}
            </AnimatePresence>
        </motion.div>
    );
}