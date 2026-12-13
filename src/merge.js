export const rows = (db, sql, bind) =>
  db.exec({
    bind: bind?.length ? bind : undefined,
    returnValue: 'resultRows',
    rowMode: 'object',
    sql,
  })

const linkSql = `
DROP TABLE IF EXISTS other_keep;
UPDATE entities SET name = trim(name) WHERE kind = 'other' AND name IS NOT NULL AND name != trim(name);
CREATE TEMP TABLE other_keep AS
SELECT min(id) id, name, sum(ifnull(debt, 0)) debt
FROM entities
WHERE kind = 'other' AND name IS NOT NULL AND trim(name) != ''
GROUP BY name;
UPDATE entities SET debt = (SELECT debt FROM other_keep WHERE other_keep.id = entities.id)
WHERE id IN (SELECT id FROM other_keep);
UPDATE records SET entity_id = (
  SELECT k.id FROM other_keep k
  JOIN entities cur ON cur.id = records.entity_id
  WHERE cur.kind = 'other' AND cur.name = k.name
)
WHERE entity_id IN (SELECT id FROM entities WHERE kind = 'other' AND name IS NOT NULL AND trim(name) != '');
DELETE FROM entities
WHERE kind = 'other' AND name IS NOT NULL AND trim(name) != ''
AND id NOT IN (SELECT id FROM other_keep);
DROP TABLE other_keep;`

const adoptSql = `
INSERT INTO entities (name, kind, debt)
SELECT DISTINCT trim(r.party), 'other', 0
FROM records r
WHERE r.entity_id IS NULL AND r.party IS NOT NULL AND trim(r.party) != ''
AND NOT EXISTS (
  SELECT 1 FROM entities e
  WHERE e.kind = 'other' AND e.name = trim(r.party)
);
UPDATE records SET entity_id = (
  SELECT e.id FROM entities e
  WHERE e.kind = 'other' AND e.name = trim(records.party)
  ORDER BY e.id LIMIT 1
)
WHERE entity_id IS NULL AND party IS NOT NULL AND trim(party) != '';`

export const linkOthers = (db) => db.exec(linkSql)
export const adoptOthers = (db) => db.exec(adoptSql)
