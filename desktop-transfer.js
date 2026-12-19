// Only real paths supplied by the OS or an existing vault entry reach this boundary.
const fs = require("fs").promises;
const path = require("path");
const within = (base, child) => {
  const rel = path.relative(base, child);
  return rel !== ".." && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel);
};
async function vacant(dest) {
  try { await fs.lstat(dest); }
  catch (e) { if (e.code === "ENOENT") return; throw e; }
  throw Object.assign(new Error(path.basename(dest)), {code:"EEXIST"});
}
async function transfer(base, sources, target, outgoing, copy) {
  const root = await fs.realpath(base);
  const dest = await fs.realpath(target);
  const invalid = name => { throw Object.assign(new Error(name), {code:"EINVAL"}); };
  if (within(root,dest) === outgoing || !(await fs.stat(dest)).isDirectory()) invalid(dest);
  const protectedPath = name => { throw Object.assign(new Error(name), {code:"ECONFIG"}); };
  const parts = file => path.resolve(file).split(path.sep).map(s=>s.toLowerCase());
  if (parts(dest).includes(".obsidian")) protectedPath(dest);
  // A loose item beside installed plugins is not itself a plugin. Never
  // extract plugin internals, configuration files or installed packages.
  const plans = [], names = new Set();
  for (const raw of sources) {
    const info = await fs.lstat(raw);
    const src = await fs.realpath(raw);
    const name = path.basename(src);
    const segments=parts(src), config=segments.lastIndexOf(".obsidian");
    const loose=!outgoing && config>=0 && config===segments.length-3 &&
      segments[config+1]==="plugins" && !/^(main[.]js|manifest[.]json|data[.]json|styles[.]css)$/i.test(name);
    if(config>=0&&!loose)protectedPath(raw);
    if (!name || name.startsWith(".") || (!info.isDirectory() && !info.isFile()) ||
        (!loose && within(root,src)!==outgoing) || within(src,root) || within(src,dest) ||
        plans.some(p=>within(p.src,src)||within(src,p.src))) invalid(raw);
    const key = name.normalize("NFC").toLowerCase();
    if (names.has(key)) invalid(name);
    names.add(key);
    const to=path.join(dest,name);
    await vacant(to);
    plans.push({src,to,info,loose});
  }
  // Don't follow nested links into other folders or import vault configuration.
  async function inspect(folder,loose) {
    for (const entry of await fs.readdir(folder,{withFileTypes:true})) {
      if (loose && /^(manifest[.]json|main[.]js|data[.]json)$/i.test(entry.name)) protectedPath(folder);
      if ((!entry.isFile()&&!entry.isDirectory()) || entry.name.toLowerCase()===".obsidian")
        invalid(entry.name);
      if (entry.isDirectory()) await inspect(path.join(folder,entry.name),loose);
    }
  }
  for(const {src,info,loose} of plans) if(info.isDirectory()) await inspect(src,loose);
  let completed=0;
  for (const {src,to,info} of plans) {
    try {
      if (await fs.realpath(target)!==dest) invalid(dest);
      const now=await fs.lstat(src);
      if(now.dev!==info.dev || now.ino!==info.ino || now.isSymbolicLink()) invalid(src);
      await vacant(to);
      if(copy) await fs.cp(src,to,{recursive:true,force:false,errorOnExist:true,preserveTimestamps:true});
      else await fs.rename(src,to);
      completed++;
    } catch(e) { e.completed=completed; throw e; }
  }
  return completed;
}
module.exports=transfer;
