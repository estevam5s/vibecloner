import { DIAS_PACOTE } from "./tipos";
export const ETAPAS: [string, string, string][] = [
  ["Confere o endereço", "O sistema resolve o nome do site e recusa qualquer endereço de rede interna. Depois abre um navegador novo, sem cookie e sem conta nenhuma.", "Só entra o que qualquer visitante veria."],
  ["Rola a página e grava", "A rolagem vai do topo ao fim para acordar as imagens que só carregam na hora e as animações que esperam por você.", "Vira o arquivo recording.webm, em 1280 x 800."],
  ["Fotografa de 10% em 10%", "Cada parada rende uma captura na largura que você escolheu. Tablet e celular ganham a deles.", "Até 13 imagens por página."],
  ["Lê estrutura e estilos", "Cada elemento visível é anotado com posição, tamanho e estilo calculado. Entram também variáveis, quebras, quadros de animação, GSAP, Lottie, Lenis e Three.js.", "Fica na pasta analysis, em JSON."],
  ["Mexe na página", "O mouse passa por um exemplo de cada botão, link e cartão para anotar o que muda. O menu do celular é aberto, e o tema escuro é pedido.", "Antes e depois ficam em hover-states.json."],
  ["Guarda os arquivos", "Imagens, ícones, folhas de estilo e fontes são baixados. O que o site não deixou baixar é listado, não escondido.", "O que faltou está em limitations.json."],
  ["Percorre as outras rotas", "Se você pediu, três abas seguem os links de cada página e o sitemap.xml. Vem primeiro o menu e um exemplo de cada tipo de página, depois as repetidas.", "Cada rota ganha a cópia, a foto e um lugar no mapa."],
  ["Monta a cópia e compara", "A página é remontada sem os scripts e aberta sem internet. A foto dela é comparada com a original, e a diferença vira uma nota.", "É a fidelidade que aparece no painel."],
  ["Escreve o prompt", "Medidas, cores, tipografia, seções na ordem e a pilha detectada viram um texto pronto para o Claude Code.", "Dá para trocar o alvo e refazer na hora."],
];
export const ARQUIVOS: [string, string, string][] = [
  ["PROMPT.md", "O pedido de reconstrução, com medidas, cores, tipografia, seções e a ordem do trabalho.", "Comece por ele"],
  ["clone/index.html", "Cópia estática que abre no navegador sem internet. Com mais de uma rota, os links entre elas funcionam.", "HTML"],
  ["vivo/", "A cópia com os scripts do site. Rode node vivo/servir.mjs e ela abre no seu computador, sem falar com a internet.", "Node.js"],
  ["sections/", "Foto e código de cada seção, na ordem da página.", "JPG e HTML"],
  ["html/page.html", "A página já montada pelo navegador, útil quando o site é feito em React ou Vue.", "HTML"],
  ["css/", "As regras na ordem original, as variáveis, as quebras e os quadros de animação.", "CSS e JSON"],
  ["screenshots/", "A página de 10% em 10% da rolagem.", "JPG"],
  ["responsive/", "Tablet em 768 px e celular em 390 px, com foto e medidas.", "JPG e JSON"],
  ["recording.webm", "A rolagem inteira em vídeo, para ver o movimento.", "WebM"],
  ["analysis/", "Árvore de elementos, tipografia, paleta, grade, bibliotecas de animação e plano de reconstrução.", "JSON"],
  ["assets/", "Imagens, ícones, estilos e fontes, com um índice que diz de onde veio cada um.", "Arquivos"],
  ["fonts/", "As fontes declaradas, já ligadas em um CSS.", "CSS e JSON"],
  ["clone/<rota>/", "A cópia de cada rota do site, na mesma organização de endereços.", "HTML"],
  ["pages/", "Foto de cada rota e as medidas das primeiras.", "JPG e JSON"],
  ["sitemap.json", "O mapa do site: o que foi copiado, o que falhou e o que ficou na fila.", "JSON"],
  ["limitations.json", "O que não foi possível guardar e o motivo.", "JSON"],
];
export const BIBLIOTECAS: [string, string, string][] = [
  ["CSS puro", "Completo", "Quadros, variáveis, transições e pseudoelementos."], ["GSAP e ScrollTrigger", "Bom", "Gatilhos, início, fim, scrub e fixação, quando a biblioteca está visível na página."], ["Framer Motion", "Parcial", "As propriedades que o React deixa ler."],
  ["Lottie", "Bom", "O endereço da animação e os dados, quando acessíveis."], ["Lenis e rolagem suave", "Bom", "A configuração em uso."], ["Three.js, WebGL e canvas", "Só visual", "A cena não é copiável. Use o vídeo e as capturas como referência."], ["Vídeo de fora", "Só o endereço", "Players do YouTube e do Vimeo entram como um bloco do mesmo tamanho."],
];
export const USOS: { titulo: string; texto: string; img: string; lista: string[] }[] = [
  { titulo: "Trocar a tecnologia de um site seu", img: "mesa", texto: "O site está num construtor antigo e o código não vem junto. A captura entrega as medidas exatas para refazer em Next.js, React, Vue ou HTML.", lista: ["Escolha o modo Fiel", "Peça todas as rotas", "Compare seção por seção com as fotos"] },
  { titulo: "Partir de uma referência, com a sua marca", img: "paleta", texto: "No modo Adaptar, o prompt pede a mesma grade, o mesmo ritmo e o mesmo movimento, e proíbe reaproveitar logotipo, nome, depoimentos e números.", lista: ["Escolha o modo Adaptar", "Escreva o nome da marca", "Acrescente seus pedidos nas notas"] },
  { titulo: "Estudar como um site foi feito", img: "movimento", texto: "Veja a escala de tipos, a paleta por uso, as quebras e os gatilhos de animação de uma página que você admira.", lista: ["Abra as abas Cores e Tipografia", "Assista à gravação", "Compare duas capturas lado a lado"] },
];
export const PERGUNTAS: [string, string][] = [
  ["É gratuito mesmo?", "Sim. Por enquanto não há plano pago nem pedido de cartão. O que existe é um limite de 8 capturas por dia para cada conta, porque cada captura liga um navegador inteiro no servidor."],
  ["O resultado já é um site pronto?", "Não. O pacote traz uma cópia estática, uma cópia viva que roda no seu computador e o prompt com tudo medido. Quem escreve o código novo é você ou o Claude Code, a partir dele."],
  ["Ele copia o site inteiro?", "Copia todas as rotas que um visitante alcança, até 400 por captura. Se o tempo acabar antes, a aba Rotas lista o que faltou e um botão continua dali. Área com senha, resultado de busca e o que o robots.txt fecha ficam de fora."],
  ["Quanto tempo leva?", "Perto de um minuto para uma página comum. Páginas longas, com vídeo e mais rotas, podem passar de cinco. O limite é de quatorze minutos."],
  ["Posso copiar o site de outra pessoa?", "Você pode estudar qualquer página pública. Publicar é outra história: marca, textos, fotos e fontes continuam sendo de quem os fez. Use o modo Adaptar e publique só o que for seu ou autorizado."],
  ["Funciona em página com login?", "Não. O navegador entra como um visitante sem conta. Para páginas atrás de senha, a extensão do Chrome captura o que está aberto no seu próprio navegador."],
  ["Por que um site foi recusado?", "Os motivos mais comuns: ele mostra uma verificação contra robôs, responde com erro, não abre a tempo ou aponta para uma rede interna. Não contornamos verificações."],
  ["As animações vêm junto?", "Vêm descritas e gravadas em vídeo. CSS e GSAP costumam sair completos. Cena em WebGL não se copia: fica só como referência visual."],
  ["Por quanto tempo o pacote fica guardado?", `Por ${DIAS_PACOTE} dias. Depois o ZIP e as fotos são apagados e continuam no painel o resumo, as cores, a tipografia e o prompt.`],
  ["Sou dono de um site e não quero que ele seja capturado.", "Escreva pela página de contato com o assunto Bloqueio de domínio, de um e-mail do próprio domínio. Depois de conferir, o endereço passa a ser recusado para todo mundo."],
  ["Dá para usar por programa?", "Dá. No painel você cria uma chave e chama a API para capturar, acompanhar e baixar. Os limites são os mesmos da tela."],
];
