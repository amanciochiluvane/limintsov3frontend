// Espera de ecrã inteiro. Só aparece se demorar, para não piscar nas ligações rápidas.
export default function Carregando() {
  return <div className="carregando-app" role="status" aria-label="A carregar"><span /></div>;
}
