// Configuração do ranking geral (o quadro de pontos que todos podem ver).
//
// Deixe os dois campos vazios para usar só o ranking de cada aparelho.
// Para ligar o ranking geral, crie um projeto gratuito no Supabase
// (https://supabase.com), rode o script tools/ranking-supabase.sql e copie
// para cá, em Project Settings → API:
//   url   → "Project URL"
//   chave → a chave "anon" / "public" (feita para ficar no site; NUNCA use a "service_role")
window.SONATA_RANKING = {
  url: '',
  chave: '',
};
