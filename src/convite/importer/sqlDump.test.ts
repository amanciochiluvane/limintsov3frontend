import { describe, expect, it } from 'vitest';
import { columnsOf, parseInserts, rowsAsObjects } from './sqlDump';

const DUMP = `
CREATE TABLE \`wp_postmeta\` (
  \`meta_id\` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  \`post_id\` bigint(20) unsigned NOT NULL DEFAULT 0,
  \`meta_key\` varchar(255) DEFAULT NULL,
  \`meta_value\` longtext DEFAULT NULL,
  PRIMARY KEY (\`meta_id\`)
) ENGINE=InnoDB;
INSERT INTO \`wp_postmeta\` VALUES (1,10,'_elementor_data','[{\\"id\\":\\"a1\\",\\"settings\\":{\\"title\\":\\"It\\'s \\\\\\\\ ok\\\\nline\\"}}]'),(2,10,'vazio',NULL),(3,11,'aspas','dois '' apóstrofos');
INSERT INTO \`outra\` VALUES
(5,'x');
`;

describe('leitura do dump MySQL', () => {
  it('extrai linhas com escapes, NULL e números', () => {
    const t = parseInserts(DUMP, ['wp_postmeta']);
    const rows = t.get('wp_postmeta')!;
    expect(rows).toHaveLength(3);
    expect(rows[0][0]).toBe(1);
    // 4 barras no dump → 2 depois do MySQL → 1 depois do JSON; \\n → \n → quebra de linha
    expect(JSON.parse(rows[0][3] as string)[0].settings.title).toBe("It's \\ ok\nline");
    expect(rows[1][3]).toBeNull();
    expect(rows[2][3]).toBe("dois ' apóstrofos");
    expect(t.has('outra')).toBe(false);
  });

  it('indexa por nome de coluna', () => {
    expect(columnsOf(DUMP, 'wp_postmeta')).toEqual(['meta_id', 'post_id', 'meta_key', 'meta_value']);
    const objs = rowsAsObjects(DUMP, 'wp_postmeta', parseInserts(DUMP).get('wp_postmeta')!);
    expect(objs[2]).toMatchObject({ post_id: 11, meta_key: 'aspas' });
  });
});
