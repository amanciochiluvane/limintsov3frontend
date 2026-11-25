// Entrada da equipa no painel admin.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { LuEye, LuEyeOff } from 'react-icons/lu';
import { iniciarSessao, mensagemErro } from '../dados';
import '../admin.css';

export function Entrar() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aEntrar, setAEntrar] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const entrar = async () => {
    setErro(null);
    setAEntrar(true);
    try {
      await iniciarSessao({ username, password });
      // o "sem sessão" guardado mandava de volta para aqui
      qc.removeQueries({ queryKey: ['adminUser'] });
      navigate('/admin', { replace: true });
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível entrar. Verifique os dados.'));
      setAEntrar(false);
    }
  };

  return (
    <div className="adm-entrar">
      <form onSubmit={(e) => { e.preventDefault(); entrar(); }}>
        <img src="/logo.png" alt="Limintso" className="adm-logo" />
        <h1>Painel da <em>equipa</em></h1>
        <p>Entre para gerir eventos e convites.</p>
        {erro && <p className="adm-erro" role="alert">{erro}</p>}
        <label className="adm-campo">Utilizador
          <input className="adm-input" required autoFocus autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} disabled={aEntrar} />
        </label>
        <div className="adm-campo">
          <label htmlFor="adm-pass">Palavra-passe</label>
          <span className="adm-pass">
            <input id="adm-pass" className="adm-input" required type={ver ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={aEntrar} />
            <button type="button" className="adm-icone" onClick={() => setVer(!ver)} aria-label={ver ? 'Esconder a palavra-passe' : 'Mostrar a palavra-passe'}>{ver ? <LuEyeOff size={17} /> : <LuEye size={17} />}</button>
          </span>
        </div>
        <button className="adm-btn primario largo" disabled={aEntrar}>{aEntrar ? 'A entrar…' : 'Entrar'}</button>
      </form>
    </div>
  );
}
