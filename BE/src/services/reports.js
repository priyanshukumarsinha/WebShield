const fs = require('fs/promises');
const path = require('path');

const KEEP_MS = 30 * 24 * 60 * 60 * 1000;
const LIMIT = 5000;
const CLEAN_EVERY_MS = 60 * 1000;
const isId = (id) => /^[0-9a-f]{24}$/.test(id); // also keeps "../" out of the file name

/**
 * Saves shared reports as files and deletes them after 30 days.
 * Only the scanner's own results are saved, so nobody can share a made-up report.
 */
const createReports = (folder, now = Date.now) => {
  const fileOf = (id) => path.join(folder, `${id}.json`);

  let cleaned = -Infinity;

  // Looks at every file, so it runs at most once a minute and never twice at the same time
  const removeOld = async () => {
    if (now() - cleaned < CLEAN_EVERY_MS) return;
    cleaned = now();
    const files = await Promise.all(
      (await fs.readdir(folder)).map(async (name) => {
        const file = path.join(folder, name);
        return { file, saved: (await fs.stat(file)).mtimeMs };
      })
    );
    const newestFirst = files.sort((a, b) => b.saved - a.saved);
    const old = newestFirst.filter(({ saved }, i) => i >= LIMIT || now() - saved > KEEP_MS);
    await Promise.all(old.map(({ file }) => fs.rm(file, { force: true })));
  };

  return {
    async save(result) {
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(fileOf(result.id), JSON.stringify(result));
      await removeOld();
    },

    async read(id) {
      if (!isId(id)) return null;
      try {
        const { mtimeMs } = await fs.stat(fileOf(id));
        if (now() - mtimeMs > KEEP_MS) return null;
        return JSON.parse(await fs.readFile(fileOf(id), 'utf8'));
      } catch (error) {
        if (error.code === 'ENOENT') return null;
        throw error;
      }
    }
  };
};

module.exports = { createReports };
