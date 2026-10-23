// Migrações do documento entre versões do esquema.
//
// Cada documento guarda schemaVersion. Ao carregar, aplicam-se por ordem as migrações
// desde a versão do documento até SCHEMA_VERSION. Assim um convite publicado há dois
// anos continua a abrir no editor e a ser servido sem erros.
//
// Para alterar o esquema: incrementar SCHEMA_VERSION em schema.ts e acrescentar aqui
// a função `from: N` que transforma o documento da versão N na versão N+1.
import { InviteDoc, SCHEMA_VERSION, validateStructure } from './schema';

type AnyDoc = { schemaVersion: number } & Record<string, unknown>;

const MIGRATIONS: Record<number, (doc: AnyDoc) => AnyDoc> = {
  // 1: (doc) => ({ ...doc, schemaVersion: 2, ... }),
};

export class DocumentError extends Error {
  constructor(message: string, readonly issues: string[] = []) {
    super(message);
  }
}

export function migrateDocument(raw: unknown): InviteDoc {
  if (!raw || typeof raw !== 'object' || typeof (raw as AnyDoc).schemaVersion !== 'number') {
    throw new DocumentError('Documento de convite inválido: falta schemaVersion');
  }
  let doc = raw as AnyDoc;
  if (doc.schemaVersion > SCHEMA_VERSION) {
    throw new DocumentError(`Documento criado por uma versão mais recente do editor (v${doc.schemaVersion}). Atualize a página.`);
  }
  while (doc.schemaVersion < SCHEMA_VERSION) {
    const step = MIGRATIONS[doc.schemaVersion];
    if (!step) throw new DocumentError(`Sem migração a partir da versão ${doc.schemaVersion}`);
    doc = step(doc);
  }

  const parsed = InviteDoc.safeParse(doc);
  if (!parsed.success) {
    throw new DocumentError(
      'Documento de convite inválido',
      parsed.error.issues.slice(0, 20).map((i) => `${i.path.join('.')}: ${i.message}`)
    );
  }
  const structural = validateStructure(parsed.data);
  if (structural.length > 0) throw new DocumentError('Estrutura do convite inválida', structural);
  return parsed.data;
}
