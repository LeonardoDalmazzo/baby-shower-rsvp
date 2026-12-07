# Chá de bebê do Arthur

A abertura cinematográfica usa a rolagem para controlar sete cenas sobre anéis laranja e um círculo azul meia-noite. O botão **Ver mais** leva ao convite, que reúne a contagem regressiva, o endereço, a programação e a confirmação de presença por e-mail.

## Executar no VS Code

1. Abra a pasta do projeto no VS Code com a extensão Live Server.
2. Clique com o botão direito em `index.html` e escolha **Open with Live Server**.
3. Role para avançar ou retroceder. Use os marcadores na base da tela para saltar entre as cenas. **Ver mais** fecha a íris e abre `convite.html`.

O Live Server permite conferir a abertura, o convite, a contagem e o layout do formulário. Para testar o processamento do RSVP, use um servidor com PHP. Se o PHP estiver instalado localmente, rode `php -S 127.0.0.1:8000` na pasta do projeto e acesse `http://127.0.0.1:8000/index.html`.

## Configurar o RSVP na HostGator

1. Em [rsvp.php](rsvp.php), preencha `RSVP_TO` com o e-mail que receberá as confirmações e `RSVP_FROM` com uma caixa criada no domínio hospedado. Se a hospedagem fornecer essas variáveis de ambiente, elas têm prioridade sobre os valores do arquivo.
2. Publique `index.html`, `convite.html`, `rsvp.php` e as pastas `assets/`, `css/` e `js/` no mesmo diretório público do site. Use a hospedagem PHP da HostGator para processar o formulário.
3. Faça uma confirmação de teste pela página publicada e verifique a caixa de entrada do destinatário. O formulário usa a função `mail()` do PHP e envia somente o nome do convidado e a confirmação, sem banco de dados. Se a mensagem não chegar, verifique também o spam e os registros de e-mail do domínio. [Ajuda da HostGator sobre falhas de envio](https://suporte.hostgator.com.br/hc/pt-br/articles/30811296502803-Como-resolver-falhas-de-envio-e-recebimento-de-e-mails)

## Atualizar o convite

- Edite [convite.html](convite.html) para atualizar endereço, mapa ou programação. O nome do grupo pode ser inserido na seção **Programação** quando for confirmado.
- A música de fundo começa quando o visitante toca em **Ativar música**. Para trocar a faixa, substitua o MP3 em `assets/audio/` ou ajuste o `data-src` do elemento `<audio>` em `convite.html`.
- A contagem usa a data do elemento `[data-event-time]` em `convite.html`. Ao alterar o evento, atualize o texto exibido, o atributo `datetime` e a data no corpo do e-mail em `rsvp.php`.
- O RSVP aceita confirmações inclusive durante todo o dia 25 de fevereiro de 2027 no horário de São Paulo. Se o prazo mudar, atualize a data visível e `data-closes-at` em `convite.html`, a mensagem de encerramento em [js/convite.js](js/convite.js) e o horário de corte e sua mensagem em `rsvp.php`.

## Ajustar a abertura

| Cena | Intervalo | Escala |
| --- | --- | --- |
| Boas-vindas | 0%–13% | 0,66 → 1 |
| Apresentação | 13%–28% | 3,5 → 0,05 |
| Créditos | 28%–45% | 0,1 → 1 |
| Déborah M. | 45%–60% | 0,1 → 1 |
| Lucas G. | 60%–76% | 0,1 → 1 |
| Personagens clássicos | 76%–90% | 0,18 → 1 |
| Ver mais | 90%–100% | 0,5 → 1 |

- **Cenas e progressão**. Edite `TIMELINE` em [js/scroll-animation.js](js/scroll-animation.js). Cada `end` marca o fim da cena no progresso total de 0 a 1 e o início da seguinte. Mantenha os finais em ordem crescente e o último em 1. `scale` e `offset` controlam a escala e o deslocamento vertical, em frações do diâmetro do círculo. `fade` indica onde a entrada termina e a saída começa, em frações da cena. `preview` indica onde o marcador leva o visitante. Na apresentação, `baseScale` relaciona a escala 3,5 à largura máxima do título SVG.
- **Anéis, paleta e rolagem**. Edite as variáveis em [css/styles.css](css/styles.css). `--iris-size` define o diâmetro do círculo e da máscara, `--ring-width` ajusta a largura dos anéis e `--timeline-height` define a altura total da página em unidades de viewport. O padrão é 680.
- **Textos e curvas**. Edite os textos e os caminhos SVG em [index.html](index.html). Ao renomear um título em arco, atualize também o respectivo `h2` acessível e o nome no marcador.
- **Retratos**. Substitua [debora.webp](assets/images/debora.webp) e [lucas.webp](assets/images/lucas.webp) em `assets/images/`. As imagens provisórias têm 480 × 480 px e fundo transparente. Prefira fotos quadradas com uma margem ao redor do cabelo. Atualize o atributo `alt` de cada imagem para descrever a fotografia definitiva.
- **Efeitos e transição**. Ajuste `BURST_POSITIONS` em [js/particles.js](js/particles.js) para alterar a posição dos fogos e o ponto da cena em que aparecem. [css/animations.css](css/animations.css) reúne a seta, a pulsação e o fechamento de íris. O destino está nos links de [index.html](index.html).

A preferência de movimento reduzido mantém as sete cenas com cortes diretos, encurta a rolagem para 300 unidades de viewport e abre o convite imediatamente. Sem JavaScript, o link **Pular abertura** dá acesso ao convite, e o PHP exibe o resultado do formulário em uma página de retorno.

## Recursos visuais

- [Storyboard](assets/images/referencia.webp) montado a partir dos seis SVGs fornecidos. Os anéis da abertura são renderizados em CSS.
- Fonte [Lilita One](https://fonts.google.com/specimen/Lilita+One), distribuída sob a [SIL Open Font License](assets/fonts/OFL.txt).
- Ícones Angle Down, Angle Right, Location Dot e Music do [Font Awesome Free 6.7.2](https://github.com/FortAwesome/Font-Awesome/tree/6.7.2), de Fonticons, Inc., sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Retratos de pessoas fictícias gerados com o ImageGen integrado a partir do pedido abaixo.

<details>
<summary>Prompts dos retratos</summary>

> Create a photorealistic placeholder portrait of a fictional adult for a Brazilian baby-shower opening. Warm, joyful real studio photography, natural skin texture, centered front-facing head and shoulders, friendly smile, soft golden key and rim light, plain cream crew-neck clothing visible below the neck. Keep the full head including hair within the frame with a small amount of padding and make head prominent. Square image, isolated with a genuine transparent background and a clean natural hair edge. No text, graphic, frame, or prop.

- **Déborah**. Subject is a woman in her early 30s, medium-light warm skin, dark brown softly wavy shoulder-length hair tucked behind one ear and brown eyes.
- **Lucas**. Subject is a man in his early 30s, medium tan skin, dark brown short curly hair and neatly trimmed dark beard.

</details>
