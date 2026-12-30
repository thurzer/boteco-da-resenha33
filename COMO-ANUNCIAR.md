# Como colocar um patrocinador no jogo

O jogo tem um quadro dentro do bar e cinco outdoors na cidade. O que aparece neles sai do arquivo `anuncios.json`.
Sem nenhum patrocinador, aparece "ANUNCIE AQUI".

## Editar pelo celular

1. Abra este repositório no github.com, toque em `anuncios.json` e depois no lápis (editar).
2. Cole o modelo abaixo e troque pelos dados reais.
3. Toque em **Commit changes**. Em um ou dois minutos o jogo já mostra, sem precisar de versão nova.

```json
{
  "contato": "Chame no Instagram @seuperfil",
  "pix": "",
  "anuncios": [
    { "nome": "Nome do negócio", "frase": "Uma frase curta", "link": "https://exemplo.com", "cor": "#8a4b10", "ate": "2027-01-31" },
    { "nome": "Outro negócio", "imagem": "anuncios/outro.jpg", "link": "https://exemplo.com" }
  ]
}
```

- `contato`: aparece na placa vazia. É público: só coloque o que quer que todo mundo veja.
- `pix`: se preencher, aparece "ajude o bar" com botão de copiar. Use uma **chave aleatória**, nunca CPF ou telefone.
- `nome` (até 32 letras) é obrigatório. `frase` (até 70), `link`, `cor` e `ate` (último dia no ar) são opcionais.
- `imagem`: envie o arquivo para a pasta `anuncios/` (botão **Add file > Upload files**). Formato deitado 16:9, por exemplo 1024 x 576.
- Para tirar o "ANUNCIE AQUI" do rodízio quando há menos de 4 patrocinadores, acrescente `"anuncie": false`.
- Se a placa voltar a ficar vazia depois de editar, quase sempre é vírgula ou aspas faltando.
- No link do Claude aparece só o que foi junto na última versão, porque lá o jogo não busca arquivos de fora.

## Para ganhar dinheiro de verdade

- O caminho mais realista é vender o espaço direto para negócios conhecidos (lanchonete, barbearia, loja da região), por mês.
- O jogo **não conta** quantas pessoas viram ou tocaram. Para mostrar resultado, use um link curto que conte os cliques.
- Só use nome, logo e imagem de quem autorizou.
- O GitHub Pages não é feito para hospedar um negócio. Se começar a render, mude o jogo para uma hospedagem própria.
