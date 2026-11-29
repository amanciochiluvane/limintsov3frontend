// Fase 1: o convite do evento só é visto e editado pela equipa (admin). O cliente não tem o editor.
// Para o abrir aos clientes (fase 2): VITE_EDITOR_CLIENTE=true no frontend e EDITOR_CLIENTE=true no
// backend; depois, o admin liga-o evento a evento ("Cliente pode usar o editor").
export const editorDoCliente = import.meta.env.VITE_EDITOR_CLIENTE === 'true';
