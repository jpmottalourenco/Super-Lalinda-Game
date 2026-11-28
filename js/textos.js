// =====================================================================
//  TEXTOS DO JOGO — pode editar à vontade!
//  Só tome cuidado para manter as aspas "..." e as vírgulas no lugar.
// =====================================================================

window.TEXTOS = {
  nomeDela: "Lalinda",
  nomeDele: "João",
  titulo: "Super Lalinda World",
  subtitulo: "Edição especial de 6 meses",
  assinatura: "Feito com amor pelo João",

  // ---------------------------------------------------------------
  //  A CARTA FINAL (aparece quando ela zera o jogo)
  //  Pode quebrar em parágrafos usando \n\n
  // ---------------------------------------------------------------
  mensagemFinal:
    "Parabéns, princesa! Você concluiu o nosso desafio de amor de 6 meses! Fiz esse joguinho para tentar nos lembrar de coisas que amamos e de momentos que tivemos juntos. Espero que tenha gostado da experiência e se divertido.\n\n" +
    "Fico muito feliz de hoje podermos estar comemorando nossos 6 meses de namoro! Eu te amo muito mesmo e te agradeço mais uma vez por me dar o privilégio de viver ao seu lado. Eu enxergo você como uma pessoa realmente muito especial: educada, atenciosa, empática, inteligente e, é claro, linda!\n\n" +
    "Eu sei que em certos momentos não foi fácil, mas fico extremamente realizado e contente que conseguimos chegar até aqui. Os desafios, por vezes, podem tentar nos fazer esquecer quantos momentos lindos, aconchegantes e únicos nós vivemos. Espero que, através dessa brincadeira, você tenha conseguido resgatar algumas das melhores sensações e memórias que temos.\n\n" +
    "Feliz 6 meses, minha princesa! Te amo muito e pode contar comigo sempre! Njan ninne snehikkunnu!",

  // ---------------------------------------------------------------
  //  FIGURINHAS (aparecem embaixo da carta)
  //  Coloque os arquivos na pasta jogo/figurinhas e liste aqui, ex.: ["figurinhas/1.webp", "figurinhas/2.webp"]
  // ---------------------------------------------------------------
  figurinhas: ["figurinhas/1.webp", "figurinhas/2.webp"],

  fases: [
    {
      nome: "Cheiro Infinito",
      intro:
        "O João é viciado no seu cheiro. Ele te ama tanto que quer te cheirar infinitamente, e mandou um exército de narizes atrás de você.",
      objetivo: "Fuja dos narizes! Dá pra pular na cabeça deles.",
      memoria:
        "Primeira vez que fomos na cachu juntos. Me diverti muito e amei esse cheirinho, como amo todos que dou em você.",
      chefao: "João Fungador",
      chefaoEntrada: "Vem cá que eu quero te cheirar!",
      chefaoDerrota: "Tá bom... é que seu cheiro é bom demais!",
      joaoFinal: "Desculpa, Lalinda. Sou viciado em você!",
    },
    {
      nome: "Amor Absoluto",
      intro:
        "Tem tanto amor no ar que dá pra morrer disso. Corações quicando, cupidos atirando flechas... é o amor absoluto.",
      objetivo: "Desvie dos corações, das flechas e dos cupidos para não morrer de amor.",
      memoria: "A noite em que a gente decidiu se amar até o infinito.",
      chefao: "Cupido Supremo",
      chefaoEntrada: "Ninguém escapa do amor absoluto!",
      chefaoDerrota: "Tá bom, vocês já se amam o suficiente...",
      joaoFinal: "Te amo absurdamente, sabia?",
    },
    {
      nome: "Bora pro Brunch",
      intro:
        "O João não gosta de brunch, mas você ama! Desvie das reclamações e das enrolações dele para vocês finalmente irem tomar um brunch.",
      objetivo: "Fuja das reclamações, dos despertadores e dos travesseiros. Dá pra pular em todos eles.",
      memoria:
        "Cafezinho, torradas, hummus e coisinhas para dividir! O João reclamou no caminho, mas olha o sorriso dele aí.",
      chefao: "Soneca Suprema",
      chefaoEntrada: "Só mais 5 minutinhos...",
      chefaoDerrota: "TRIIIM! Tá bom, pode ir pro brunch!",
      joaoFinal: "Com você, eu amo tomar brunch!",
    },
    {
      nome: "Lambidinha",
      intro:
        "A cachoeira está cheia de línguas e bocas querendo te dar uma lambidinha.",
      objetivo: "Evite as línguas e as bocas. E cuidado com a água!",
      memoria:
        "Complexo Águas Lindas: água gelada, lambidinha e muito amor.",
      chefao: "Bocão da Cachoeira",
      chefaoEntrada: "Vem cá, só uma lambidinha!",
      chefaoDerrota: "Blub... blub... blub...",
      joaoFinal: "Bora dar um mergulho?",
    },
    {
      nome: "Quebra e Manda",
      intro: "Primeiro a gente quebra e depois a gente manda! Mas antes, sobreviva às folhas, aos baseados e à fumaça.",
      objetivo: "Fuja das folhas e dos baseados até chegar no jantar. Dá pra pular nos baseados.",
      memoria: "Quebra e manda, tipo top coisas que amamos fazer juntos. Mandou muito no jogo, linda! Missão cumprida.",
      chefao: "O Bolado Gigante",
      chefaoEntrada: "Quebra e manda, chefia!",
      chefaoDerrota: "Deu larica... vai lá comer, vai.",
      joaoFinal: "Agora sim: bora comer!",
    },
  ],

  // ---------------------------------------------------------------
  //  MENSAGENS DE MORTE (sorteia uma da lista)
  // ---------------------------------------------------------------
  mortes: {
    nariz: [
      "Um nariz te alcançou. O João mandou te cheirar.",
      "Cheirada com sucesso. O João agradece.",
      "Fungada fatal.",
    ],
    espirro: ["Atingida por um narizinho voador. Saúde!", "Atchim! Foi em você."],
    joao: [
      "O João te cheirou infinitamente. Ele não consegue parar.",
      "Pega no flagra: cheirada no pescoço.",
    ],
    coracao: ["Você morreu de amor. De novo.", "Overdose de amor.", "Coração demais pra um coração só."],
    flecha: ["Flechada no coração. Não tem cura.", "O cupido acertou em cheio."],
    cupido: ["Atropelada por um cupido.", "O Cupido Supremo não erra."],
    reclamacao: ["Levou uma reclamação na cara: \"brunch de novo?\"", "Reclamação recebida com sucesso."],
    soneca: ["O despertador tocou e você apertou a soneca.", "Só mais 5 minutinhos... e perdeu o brunch."],
    travesseiro: ["Travesseirada! O João quer ficar na cama.", "Afundou no travesseiro. A enrolação venceu."],
    sonecaChefe: ["A Soneca Suprema te fez dormir de novo.", "Perdeu a hora do brunch. Tenta de novo!"],
    lingua: ["Lambidinha certeira. Tá toda babada.", "Levou uma lambida. Eca... ou não?"],
    boca: ["Uma boca te pegou. Beijo roubado.", "Beijada à força pela cachoeira."],
    bocao: ["O Bocão te engoliu. Que beijão.", "Lambida nível chefão."],
    agua: ["Caiu na água... e as bocas estavam esperando.", "Splash! Água gelada demais."],
    folha: ["Uma folha caiu em você. Agora tá tudo em câmera lenta.", "Bateu a brisa."],
    baseado: ["Atropelada por um baseado rolando. Que brisa!", "Pisou na ponta. Queimou o pé."],
    fumaca: ["Inalou demais. Deu larica.", "Ficou chapadinha na fumaça."],
    bolado: ["O Bolado Gigante passou por cima de você.", "Quebrou e mandou... você pro chão."],
    buraco: ["Caiu no buraco. Acontece com as melhores.", "Ops. Faltou chão."],
  },

  gameOver: [
    "Acabaram as vidas, mas o amor não.",
    "Tudo bem. A gente recomeça. A gente sempre recomeça junto.",
  ],
};
