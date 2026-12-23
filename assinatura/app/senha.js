// A senha não sai do aparelho: o que vai para o servidor é uma chave feita a partir dela.
// Usado pela página dos jogos e pelo painel. Mudar qualquer valor aqui invalida as senhas já criadas.
const soWhats = t => String(t || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
async function chaveDaSenha(whatsapp, senha) {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', enc.encode(senha.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: enc.encode('sonata-terapeutica:' + soWhats(whatsapp)) }, base, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
