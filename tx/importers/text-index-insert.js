//
// Writing a text index (text-match.js) with node:sqlite
//

/**
 * Insert rows into a table using a single prepared statement
 *
 * @param {import('../../library/sql/node-sqlite').SqliteDatabase} db
 * @param {string} table
 * @param {string[]} columns
 * @param {Array<Array>} rows - each the values of the columns, in order
 */
function insertRows(db, table, columns, rows) {
  if (rows.length === 0) {
    return;
  }
  const placeholders = columns.map(() => '?').join(', ');
  const stmt = db.statement(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`);
  for (const row of rows) {
    stmt.run(row);
  }
}

module.exports = { insertRows };
