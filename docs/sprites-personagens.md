# Sprites dos personagens

Os sprites são feitos em duas etapas:

1. **Gerar a folha de desenhos** numa ferramenta de imagem (a mesma usada para a Tia Vitória),
   enviando junto a imagem de referência da turminha.
2. **Preparar a folha** com os scripts de `tools/sprites/`, que tiram o fundo, os textos e as
   sombras, alinham os pés e montam a grade final com fundo transparente.

## Pedido para a ferramenta de imagem

Troque `[PERSONAGEM]` pela descrição da tabela abaixo:

> Crie uma folha de sprites do personagem [PERSONAGEM] da imagem de referência, no mesmo estilo
> cartoon, com o mesmo rosto, cabelo, roupa e cores. Duas fileiras: na de cima, 8 quadros da
> animação de andar; na de baixo, 8 quadros da animação de pular (parada, preparação agachada,
> impulso, subida, auge do pulo, descida, aterrissagem agachada e parada). Visto de lado, olhando
> para a direita. O personagem deve ter exatamente o mesmo tamanho em todos os quadros e nas
> duas fileiras. Fundo branco liso. Sem textos, números, sombras no chão, molduras ou cenário.
> Os quadros não podem encostar uns nos outros.

| Arquivo | Personagem | Cor da roupa (para alinhar) |
|---|---|---|
| `theo` ✅ pronto | menino de cabelo castanho cacheado, camiseta azul com uma nota musical branca, calça jeans escura e tênis | `2F6FD0` |
| `bela` ✅ pronto | menina loira de rabo de cavalo com laço rosa, vestido rosa com golinha branca e sapatinho preto | `EC6FA0` |
| `davi` ✅ pronto | menino negro de cabelo curto, camiseta amarela com uma nota musical branca, calça jeans escura e tênis | `F4B81F` |
| `jade` ✅ pronto | menina negra de cabelo roxo cacheado bem volumoso, vestido roxo, brincos e colar dourados | `9152BE` |

## Preparar a folha

```
python3 tools/sprites/extrair.py folha-do-theo.png /tmp/theo
python3 tools/sprites/montar.py /tmp/theo assets/sprites/theo theo 2F6FD0 203
```

O último número (203) é a altura do personagem parado: use 203 em todos, para ficarem do mesmo
tamanho da Tia Vitória. O resultado é `assets/sprites/theo/theo-sprites.png`, no mesmo formato da Tia Vitória
(8 colunas × 4 linhas; linha 0 andar →, 1 andar ←, 2 pular →, 3 pular ←).

O script aceita folha com fundo branco ou transparente, com ou sem rótulos e números, desde que
os 16 desenhos estejam separados uns dos outros. Se a ferramenta desenhar o personagem de tamanhos
diferentes nas duas fileiras, o script iguala pela pose parada.
