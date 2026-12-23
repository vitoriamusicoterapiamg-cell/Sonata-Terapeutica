// Só para testes no computador: o servidor de verdade, com o reconhecimento de voz trocado por um falso.
// O de verdade roda na conta da Cloudflare e gasta a cota. Este nunca é publicado.
import servidor from '../src/servidor.js';
const AI = {
  async run(modelo, { audio, language }) {
    const b = Uint8Array.from(atob(audio), c => c.charCodeAt(0));
    if (new DataView(b.buffer).getInt16(44, true) === 99) throw new Error('falha falsa');
    return { text: ` ${language} ${b.length} ` };
  },
};
export default { fetch: (req, env, ctx) => servidor.fetch(req, { ...env, AI }, ctx) };
