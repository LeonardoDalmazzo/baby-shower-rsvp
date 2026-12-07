# Chá de bebê do Arthur

A abertura cinematográfica usa a rolagem para controlar oito cenas sobre anéis laranja e um círculo azul meia-noite. O botão **Ver mais** leva ao convite, que reúne a contagem regressiva, o endereço, a programação e a confirmação de presença por e-mail.

## Executar no VS Code

1. Abra a pasta do projeto no VS Code com a extensão Live Server.
2. Clique com o botão direito em `index.html` e escolha **Open with Live Server**.
3. Role para avançar ou retroceder. Use os marcadores na base da tela para saltar entre as cenas. **Ver mais** fecha a íris e abre `convite.html`.

O Live Server permite conferir a abertura, o convite, a contagem e o layout do formulário. Para testar o processamento do RSVP, use um servidor com PHP. Se o PHP estiver instalado localmente, rode `php -S 127.0.0.1:8000` na pasta do projeto e acesse `http://127.0.0.1:8000/index.html`.

## Configurar o RSVP na HostGator

1. Em [rsvp.php](rsvp.php), preencha `RSVP_TO` com o e-mail que receberá as confirmações e `RSVP_FROM` com uma caixa criada no domínio hospedado. Se a hospedagem fornecer essas variáveis de ambiente, elas têm prioridade sobre os valores do arquivo.
2. Publique `index.html`, `convite.html`, `rsvp.php` e as pastas `assets/`, `css/` e `js/` no mesmo diretório público do site. Use a hospedagem PHP da HostGator para processar o formulário.
3. Faça uma confirmação de teste pela página publicada e verifique a caixa de entrada do destinatário. O formulário usa a função `mail()` do PHP e encaminha nome, telefone, confirmação de presença e mensagem opcional ao destinatário configurado. Os dados ficam no e-mail, sem lista pública ou banco de dados. Se a mensagem não chegar, verifique também o spam e os registros de e-mail do domínio. [Ajuda da HostGator sobre falhas de envio](https://suporte.hostgator.com.br/hc/pt-br/articles/30811296502803-Como-resolver-falhas-de-envio-e-recebimento-de-e-mails)

## Atualizar o convite

- Edite [convite.html](convite.html) para atualizar endereço, mapa ou programação. A faixa, a seção da feijoada e a cena do Grupo Tudo Azul reúnem os dados do evento.
- A abertura tenta tocar a música ao entrar e aguarda um gesto se necessário. O controle pausa e retoma a faixa. As duas páginas compartilham a preferência e a posição na mesma aba por meio de `js/music.js`. Para trocar a música, substitua `assets/audio/looney-tunes-theme.mp3`. Em visitas diretas ao convite, use **Ativar música**.
- A contagem usa a data do elemento `[data-event-time]` em `convite.html`. Ao alterar o evento, atualize o texto exibido, o atributo `datetime` e a data no corpo do e-mail em `rsvp.php`.
- O RSVP aceita confirmações inclusive durante todo o dia 25 de fevereiro de 2027 no horário de São Paulo. Se o prazo mudar, atualize a data visível e `data-closes-at` em `convite.html`, a mensagem de encerramento em [js/convite.js](js/convite.js) e o horário de corte e sua mensagem em `rsvp.php`.

## Ajustar a abertura

A sequência passa por boas-vindas, apresentação, créditos em arco com a foto do casal, Déborah M., Lucas G., casal no quadriciclo, turma dos Looney Tunes e **Ver mais**. Cada fotografia atinge seu tamanho máximo aos 82% da cena e mantém esse enquadramento junto ao círculo azul enquanto desaparece a partir de 86%.

- **Cenas e progressão**. Edite `TIMELINE` em [js/scroll-animation.js](js/scroll-animation.js). Cada `end` marca o fim da cena no progresso total de 0 a 1 e o início da seguinte. Mantenha os finais em ordem crescente e o último em 1. `scale` e `offset` controlam a escala e o deslocamento vertical, em frações do diâmetro do círculo. `fade` indica onde a entrada termina e a saída começa, em frações da cena. `preview` indica onde o marcador leva o visitante. Na apresentação, `baseScale` relaciona a escala 3,5 à largura máxima do título SVG.
- **Anéis, paleta e rolagem**. Edite as variáveis em [css/styles.css](css/styles.css). `--iris-size` define o diâmetro do círculo e da máscara, `--ring-width` ajusta a largura dos anéis e `--timeline-height` define a altura total da página em unidades de viewport. O padrão é 795.
- **Textos e curvas**. Edite os textos e os caminhos SVG em [index.html](index.html). Ao renomear um título em arco, atualize também o respectivo `h2` acessível e o nome no marcador.
- **Fotografias**. Os retratos individuais com fundo transparente estão em `deborah-m.webp` e `lucas-g.webp`. As fotos `casal.webp` e `casal-01.webp` mantêm enquadramentos próprios. Todas ficam em `assets/images/`.
- **Efeitos e transição**. Ajuste `BURST_POSITIONS` em [js/particles.js](js/particles.js) para alterar a posição dos fogos e o ponto da cena em que aparecem. [css/animations.css](css/animations.css) reúne a seta, a pulsação e o fechamento de íris. O destino está nos links de [index.html](index.html).

A preferência de movimento reduzido mantém as oito cenas com cortes diretos, encurta a rolagem para 346 unidades de viewport e abre o convite imediatamente. Sem JavaScript, o link **Pular abertura** dá acesso ao convite, e o PHP exibe o resultado do formulário em uma página de retorno.

## Recursos visuais

- [Storyboard](assets/images/referencia.webp) montado a partir dos seis SVGs fornecidos. Os anéis da abertura são renderizados em CSS.
- Fonte [Lilita One](https://fonts.google.com/specimen/Lilita+One), distribuída sob a [SIL Open Font License](assets/fonts/OFL.txt).
- Ícones Angle Down, Angle Right, Location Dot, Music, Play e Pause do [Font Awesome Free 6.7.2](https://github.com/FortAwesome/Font-Awesome/tree/6.7.2), de Fonticons, Inc., sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
