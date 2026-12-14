// Atlas data model. All facts here come from OpenStreetMap; fields without
// verified material stay empty and render as "aguardando material".
import boundary from "./boundary.json";
import type { Feature, Polygon } from "geojson";

export type CategoryId = "turismo" | "cultura" | "historia" | "arte" | "projetos" | "lazer";

export const categories: { id: CategoryId; label: string }[] = [
  { id: "turismo", label: "Turismo" },
  { id: "cultura", label: "Cultura" },
  { id: "historia", label: "História" },
  { id: "arte", label: "Arte" },
  { id: "projetos", label: "Projetos e comunidade" },
  { id: "lazer", label: "Lazer" },
];

export type Source = { label: string; url?: string };
export type Media = { type: "image" | "video" | "audio"; url: string; caption?: string; source?: Source; position?: string; grupo?: string }; // position: enquadramento da foto (ex.: "50% 10%" = mostra mais o alto)

export type Place = {
  id: string;
  name: string;
  category: CategoryId | "centro";
  icon?: "escola" | "campo" | "triathlon" | "bale" | "luta" | "caixa" | "cruz" | "praia" | "prancha" | "arvore" | "paleta"; // ícone do marcador no mapa
  coords: [number, number]; // [lng, lat]
  description?: string;
  history?: string;
  quotes?: { text: string; author: string }[]; // falas de entrevistas ("Na voz de quem faz")
  media: Media[];
  people: string[];
  projects: string[];
  stories: string[];
  sources: Source[];
  years?: [number, number]; // timeline visibility, future use
};

export type Person = { id: string; name: string; role?: string; bio?: string; places: string[]; projects: string[]; works: string[]; sources: Source[] };
export type Project = { id: string; name: string; responsible?: string; description?: string; places: string[]; people: string[]; media: Media[]; sources: Source[] };
export type Story = { id: string; title: string; personId?: string; placeId?: string; transcript?: string; audio?: string; sources: Source[] };

const osm = (type: string, id: number): Source => ({
  label: `OpenStreetMap — ${type}/${id}`,
  url: `https://www.openstreetmap.org/${type}/${id}`,
});

// Fotos registradas pela equipe de cybercartografia; as pessoas retratadas autorizaram o uso.
const FOTO_EQUIPE: Source = { label: "Foto: equipe de cybercartografia" };

const base = { media: [], people: [], projects: [], stories: [] };

export const territory = boundary as unknown as Feature<Polygon>;

export const places: Place[] = [
  {
    ...base,
    id: "moema",
    name: "Moema Távora",
    category: "projetos",
    icon: "escola",
    coords: [-38.5500944, -3.712199],
    description: "A Escola de Ensino Médio em Tempo Integral Moema Távora é uma instituição pública estadual que faz parte da história e do cotidiano do Pirambu. Mais do que oferecer o ensino básico, a escola reúne diferentes oportunidades de formação, buscando atender aos interesses e às necessidades dos estudantes. Sua estrutura conta com laboratório de informática, laboratórios voltados ao ensino de Química e Biologia, biblioteca, quadra esportiva e espaços destinados a atividades pedagógicas e culturais.\n\nAlém das disciplinas regulares, a escola oferece iniciativas que ampliam as possibilidades de aprendizagem, como preparação para vestibulares, incluindo o ENEM e a UECE, turmas olímpicas, aulas de capoeira e violão, além de formações profissionalizantes em áreas como Turismo e Informática. Segundo relatos de estudantes, esse trabalho também conta com professores concursados e qualificados, que contribuem para a formação acadêmica e pessoal dos jovens.\n\nA biblioteca, por exemplo, não funciona apenas como local de consulta, mas também como espaço de leitura, descanso e convivência. A quadra permite a realização de atividades esportivas, enquanto as aulas culturais e os projetos educacionais oferecem outras formas de expressão e desenvolvimento. Dessa maneira, o Moema Távora representa uma importante oportunidade para os jovens do bairro, mostrando que uma escola pública de comunidade pode oferecer diferentes caminhos para quem deseja estudar, desenvolver habilidades e construir um futuro.",
    history: "A história do Moema Távora começou oficialmente em 17 de outubro de 1975, quando a instituição foi criada pelo Decreto Estadual nº 11.493, inicialmente como Centro Educacional Moema Távora. O ensino médio foi implantado posteriormente, por meio do Decreto nº 26.414, de 18 de outubro de 2001. Esses registros mostram que a escola passou por diferentes etapas de funcionamento e ampliação ao longo de sua trajetória.\n\nUm estudo acadêmico produzido na Universidade Estadual do Ceará (UECE), sobre a história do Pirambu entre 1968 e 1986, também apresenta informações sobre a origem da instituição. O pesquisador Raimundo Nonato Nogueira de Oliveira registra que a escola foi construída no espaço onde anteriormente funcionava o Salão Paroquial Lar de Todos. O trabalho também relaciona a construção da escola à presença política da família Távora na história do bairro, destacando sua participação na formação de equipamentos e espaços comunitários da região.\n\nAo longo dos anos, a instituição ampliou suas atividades e passou a oferecer novas oportunidades de formação. Um dos momentos mais recentes dessa trajetória ocorreu em 1º de julho de 2024, quando o Decreto Estadual nº 36.105 oficializou a mudança de nome para Escola de Ensino Médio em Tempo Integral Moema Távora. A mudança acompanhou a ampliação do atendimento em tempo integral. Em 2025, a própria direção informou que a escola ainda estava consolidando essa transição, processo que aparece concluído na lista oficial da rede estadual publicada em 2026.\n\nHoje, o Moema Távora continua fazendo parte da educação pública do Pirambu, reunindo ensino, esporte, cultura e formação profissional. Sua história demonstra como uma instituição escolar pode acompanhar as transformações de uma comunidade e continuar sendo um espaço de oportunidades para diferentes gerações.",
    media: [
      { type: "image", url: "/lugares/moema/foto-01.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-02.jpg", grupo: "Biblioteca", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-03.jpg", grupo: "Biblioteca", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-04.jpg", grupo: "Capoeira", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-05.jpg", grupo: "Capoeira", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-06.jpg", grupo: "Capoeira", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-07.jpg", grupo: "Capoeira", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-08.jpg", grupo: "Capoeira", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-09.jpg", grupo: "Capoeira", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-10.jpg", grupo: "Lab de Informática", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-11.jpg", grupo: "Lab de Informática", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-12.jpg", grupo: "Lab de Química e Biologia", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-13.jpg", grupo: "Lab de Química e Biologia", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-14.jpg", grupo: "Lab de Química e Biologia", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-15.jpg", grupo: "Lab de Química e Biologia", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-16.jpg", grupo: "Lab de Química e Biologia", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-17.jpg", grupo: "Lab de Química e Biologia", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-18.jpg", grupo: "Lab de Química e Biologia", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-19.jpg", grupo: "Lab de Química e Biologia", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-20.jpg", grupo: "Lab de Química e Biologia", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-21.jpg", grupo: "Pátio e espaços comuns", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-22.jpg", grupo: "Pátio e espaços comuns", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-23.jpg", grupo: "Pátio e espaços comuns", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-24.jpg", grupo: "Pátio e espaços comuns", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-25.jpg", grupo: "Pátio e espaços comuns", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-26.jpg", grupo: "Pátio e espaços comuns", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-27.jpg", grupo: "Pátio e espaços comuns", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-28.jpg", grupo: "Pátio e espaços comuns", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-29.jpg", grupo: "Pátio e espaços comuns", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-30.jpg", grupo: "Estudantes", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-31.jpg", grupo: "Estudantes", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/moema/foto-32.jpg", source: FOTO_EQUIPE },
    ],
    sources: [
      osm("way", 950115008),
      { label: "Diário Oficial do Estado do Ceará – Decreto nº 36.105/2024", url: "https://imagens.seplag.ce.gov.br/PDF/20240703/do20240703p01.pdf#page=17" },
      { label: "UECE – A Igreja Católica no Pirambu: as relações de poder presentes no discurso da Teologia da Libertação e da Renovação Carismática Católica (1968–1986)", url: "https://www.uece.br/ppsacwp/wp-content/uploads/sites/94/2021/11/DISSERTA%C3%87%C3%83O-MESTRADO-RAIMUNDO-NONATO-NOGUEIRA-DE-OLIVEIRA-2014.pdf#page=113" },
      { label: "Conselho Estadual de Educação – Parecer nº 1170/2002", url: "https://www.ce.gov.br/cee/wp-content/uploads/sites/49/2018/06/PAR1170.2002.pdf" },
      { label: "Governo do Ceará – Seduc promove encontros de diretores escolares de Fortaleza para diálogos sobre gestão (2025)", url: "https://www.ce.gov.br/2025/02/27/seduc-promove-encontros-de-diretores-escolares-de-fortaleza-para-dialogos-sobre-gestao/" },
      { label: "Seduc – Lista atualizada das escolas estaduais do Ceará (2026)", url: "https://www.ce.gov.br/seduc/wp-content/uploads/sites/63/2026/07/lista_escolas_estaduais_ceara_2026.pdf#page=9" },
    ],
  },
  {
    ...base,
    id: "polo",
    name: "Polo",
    category: "lazer",
    icon: "campo",
    coords: [-38.5444985, -3.714376],
    description:
      "O Polo do Pirambu é um espaço público destinado ao esporte, ao lazer e à convivência comunitária. Sua estrutura conta com um campo de futebol com grama sintética, vestiários, arquibancadas, duas quadras poliesportivas, um campo de areia, espaço de ginástica e parque infantil. O lugar atende pessoas de diferentes idades e também promove atividades esportivas gratuitas, como escolinhas de futebol para crianças, jovens e adolescentes, e até atividade de corrida em grupo, assim incentivando a inclusão social e a qualidade de vida, fazendo com que relacionamentos e histórias se desenvolvam neste lugar.",
    history:
      "Antes de se tornar uma Areninha, o espaço onde hoje está localizado o equipamento já funcionou como kartódromo e campo de futebol. Posteriormente, passou por uma transformação promovida pela Prefeitura de Fortaleza, sendo entregue à população durante a gestão do prefeito Roberto Cláudio, em uma cerimônia realizada no dia 12 de março. A iniciativa fez parte de um projeto municipal de implantação de espaços esportivos em comunidades, especialmente em áreas que enfrentavam problemas sociais e de violência. Além da construção da estrutura, foi prevista a participação dos moradores na administração do espaço por meio de um Conselho Gestor comunitário. Histórico elaborado com base nas informações divulgadas pela Prefeitura de Fortaleza.",
    media: [
      { type: "image", url: "/lugares/polo/foto-01.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-02.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-03.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-04.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-05.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-06.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-07.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-08.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-09.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-10.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-11.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-12.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/polo/foto-13.jpg", source: FOTO_EQUIPE },
    ],
    sources: [{ label: "Publicação da Prefeitura de Fortaleza" }],
  },
  {
    ...base,
    id: "atitude",
    name: "Atitude Atletas",
    category: "projetos",
    icon: "triathlon",
    coords: [-38.55475428229919, -3.707933553504622],
    description:
      "A Escolinha de Triathlon Atitude Atletas é um projeto social que oferece, gratuitamente, a crianças e adolescentes do Pirambu a chance de praticar um esporte olímpico: o triathlon, que une natação, ciclismo e corrida. Os participantes treinam as três modalidades com acompanhamento de profissionais, uniformes e equipamentos fornecidos pela iniciativa. Em material institucional divulgado em 2025, o projeto informou atender 80 crianças e adolescentes, no contraturno escolar.\n\nPara o professor Márcio, responsável pelo núcleo, o esporte é uma ferramenta de cidadania: ajuda a construir um projeto de vida, com objetivos e metas, e ensina a lidar com um resultado ruim e a insistir para melhorar. Também se trabalham a convivência, as regras, a disciplina e o respeito, sempre respeitando as etapas de cada criança. Ele defende que o esporte seja inclusivo, com profissionais preparados para incluir pessoas com deficiência física e intelectual.",
    history:
      "O professor de educação física Márcio já acompanhava atletas que disputavam competições quando a Federação de Triathlon do Ceará (FETRIECE) o convidou a montar um núcleo. Esse núcleo virou modelo em Fortaleza e, na época da gestão de Juraci, foram abertos mais seis núcleos pela cidade. Quando a metodologia de trabalho começou a mudar, o professor seguiu um caminho independente: abriu um núcleo na comunidade do Poço da Draga, por volta de 2004, e depois outro no Pirambu, passando a conduzir dois núcleos independentes.\n\nEm 2022, o Pirambu ganhou uma nova estrutura com a Escolinha de Triathlon, em parceria com o Instituto Escolinha de Triathlon Formando Campeões, que trouxe bicicletas, uniformes, equipamentos de natação, professores e monitores. Os treinos aproveitam o próprio território: a natação acontece na Praia dos Pocinhos e o ciclismo, nas ruas do Pirambu.\n\nHistórico elaborado com base em entrevista com o professor Márcio, nas informações do Instituto Escolinha de Triathlon e em veículos de comunicação locais.",
    quotes: [
      { text: "O esporte é uma ferramenta pra gente trabalhar cidadania. No esporte ele vai aprender que não basta ter talento, nem um bom potencial: você precisa ter dedicação, comprometimento, porque é isso que vai trazer o resultado de excelência.", author: "Professor Márcio, em entrevista à equipe do projeto" },
      { text: "Quando eu digo bem direcionado, é respeitando as etapas, não queimando etapa.", author: "Professor Márcio, em entrevista à equipe do projeto" },
      { text: "Que esse trabalho possa virar um programa, um modelo de metodologia de trabalho, que a gente possa replicar essa experiência e expandi-la por todo o país.", author: "Professor Márcio, em entrevista à equipe do projeto" },
    ],
    media: Array.from({ length: 13 }, (_, i): Media => ({ type: "image", url: `/lugares/atitude/foto-${String(i + 1).padStart(2, "0")}.jpg` })),
    sources: [
      { label: "Entrevista com o professor Márcio (Atitude Atletas), realizada pela equipe do projeto" },
      { label: "Instituto Escolinha de Triathlon – Atitude Atletas", url: "https://escolinhadetriathlon.com/nucleos/escolinha-atitude-atletas/" },
      { label: "On Board Sports – Escolinha de Triathlon transforma realidade de crianças de Fortaleza (2022)", url: "https://onboardsports.net/2022/07/28/escolinha-de-triathlon-atitude-atletas-transforma-realidade-de-criancas-de-fortaleza/" },
      { label: "Pirambu News – Escolinha de Triathlon no Pirambu propõe cidadania através do esporte (2022)", url: "https://pirambunews.com.br/escolinha-de-triathlon-propoe-cidadania-atraves-do-esporte/" },
      { label: "Instituto Escolinha de Triathlon – Vídeo institucional, temporada 2025", url: "https://www.youtube.com/watch?v=RIMP8lFa7gI" },
      { label: "World Triathlon – Informações sobre a modalidade", url: "https://triathlon.org/" },
      { label: "Instagram do Atitude Atletas" },
    ],
  },
  {
    ...base,
    id: "bjp",
    name: "Ballet Jovem do Pirambu (BJP)",
    category: "arte",
    icon: "bale",
    coords: [-38.55125086572825, -3.7135290572263417],
    description:
      "O Ballet Jovem do Pirambu (BJP) é um coletivo artístico e formativo que utiliza a dança como instrumento de inclusão social, expressão cultural e desenvolvimento pessoal. Suas atividades envolvem o ballet clássico e a dança contemporânea, oferecendo oportunidades para crianças, adolescentes, jovens e adultos desenvolverem habilidades artísticas, disciplina, confiança e convivência. Além do aprendizado técnico, o projeto valoriza a história, a memória e a identidade do território, incentivando os participantes a reconhecerem suas origens e expressarem suas vivências por meio da arte.\n\nDurante uma visita realizada em 2 de outubro de 2026, a professora Isabel destacou que iniciativas culturais exercem influência positiva na vida dos jovens da periferia, pois oferecem oportunidades e alternativas por meio da arte. Ela também ressaltou o caráter inclusivo do projeto: não é necessário ter experiência anterior com a dança para participar, desde que haja interesse e que a pessoa esteja dentro da faixa etária atendida pela turma. Dessa forma, o BJP amplia o acesso à cultura e fortalece o sentimento de pertencimento à comunidade.",
    history:
      "O Ballet Jovem do Pirambu foi idealizado pela bailarina e professora Raizer Xavier, conhecida como Ray Xavier, moradora e cria do próprio bairro. Sua trajetória na dança começou ainda na infância, em projetos sociais da comunidade, e depois buscou aperfeiçoamento em instituições de formação artística. Segundo o relato da professora Isabel, Ray também desenvolveu atividades no Centro Cultural Chico da Silva antes de criar seu próprio coletivo.\n\nEm 2015, o projeto ganhou identidade própria, reunindo 22 bailarinas. A escolha do nome passou por discussões, pois havia o receio de que a associação com o Pirambu provocasse preconceito em outros espaços. Manter o nome foi uma forma de valorizar as origens e a identidade da comunidade, com orgulho do território de onde vieram. Em dez anos, mais de 800 jovens passaram pelo projeto, que funciona na sede de outro projeto social, o Ballet Talita Cumi. Entre seus trabalhos está o espetáculo Pra Onde o Vento Sopra, que usa a dança para resgatar a memória do bairro e debater ancestralidade e identidade do Pirambu.\n\nHistórico elaborado com base na entrevista realizada com a professora Isabel e em informações divulgadas pelo Mapa Cultural do Ceará, pelo jornal O POVO e pelo Diário do Nordeste.",
    quotes: [
      { text: "A Rayssa, a Ray Xavier, dava aula no Chico da Silva e sempre teve a vontade de ter a própria escola. Aí ela criou o Ballet Jovem. Discutiram muito sobre o nome, porque quando diziam “Ballet Jovem do Pirambu”, o pessoal tinha um certo preconceito. Mas o Pirambu representa o que nós somos, de onde a gente veio. Então ficou esse nome.", author: "Professora Isabel, em entrevista à equipe do projeto" },
      { text: "Projetos influenciam de forma positiva a vida das crianças, jovens e adolescentes na periferia. Porque, se você não tem algo que lhe prenda, que seja a cultura, que seja a arte, você vai ser levado por outro caminho.", author: "Professora Isabel, em entrevista à equipe do projeto" },
      { text: "Nós não temos um pré-requisito pra dançar. Se você tem vontade e está dentro da faixa etária, você pode participar. O ballet é até 29 anos, é um ballet adulto: se você tem interesse e ainda está dentro da faixa etária, pode participar.", author: "Professora Isabel, em entrevista à equipe do projeto" },
    ],
    media: Array.from({ length: 12 }, (_, i): Media => ({ type: "image", url: `/lugares/bjp/foto-${String(i + 1).padStart(2, "0")}.jpg` })),
    sources: [
      { label: "Entrevista com a professora Isabel (Ballet Jovem do Pirambu), realizada pela equipe do projeto em 2 de outubro de 2026" },
      { label: "Mapa Cultural do Ceará – Ballet Jovem do Pirambu", url: "https://mapacultural.secult.ce.gov.br/agente/129190/" },
      { label: "O POVO – Ballet Jovem do Pirambu celebra 10 anos de atuação no território (2026)", url: "https://mais.opovo.com.br/jornal/vidaearte/2026/01/07/bale-jovem-do-pirambu-celebra-10-anos-de-atuacao-no-territorio.html" },
      { label: "Diário do Nordeste – Orgulho do Pirambu: Ballet Jovem completa 10 anos transformando vidas e histórias do bairro em arte", url: "https://diariodonordeste.verdesmares.com.br/verso/orgulho-do-pirambu-bale-jovem-completa-10-anos-transformando-vidas-e-historias-do-bairro-em-arte-1.3678281" },
    ],
  },
  {
    ...base,
    id: "cria",
    name: "Cria da Luta",
    category: "projetos",
    icon: "luta",
    coords: [-38.547164, -3.7156949],
    description:
      "O Cria da Luta é uma iniciativa esportiva localizada na comunidade do Grande Pirambu, em Fortaleza, que utiliza as artes marciais como instrumento de inclusão social e desenvolvimento pessoal. Orientado pelos professores responsáveis pelo projeto, o espaço oferece às crianças e aos jovens a oportunidade de praticar esportes, desenvolver habilidades físicas e aprender valores como disciplina, respeito, determinação e responsabilidade.\n\nDurante uma entrevista realizada em 15 de setembro de 2026, o professor Jamil destacou que a principal motivação para criar a iniciativa foi proporcionar à comunidade uma oportunidade que ele próprio não teve durante sua infância. Seu objetivo é incentivar os participantes a desenvolverem seu potencial e, futuramente, formar atletas que possam alcançar níveis profissionais. Dessa forma, o projeto amplia o acesso ao esporte e oferece aos jovens uma oportunidade de aprendizado, convivência e construção de novas perspectivas dentro da própria comunidade.",
    history:
      "O Cria da Luta surgiu a partir da experiência pessoal do professor Jamil, que também participou de projetos sociais durante sua trajetória. Ao perceber que a comunidade do Grande Pirambu não contava com uma iniciativa semelhante, decidiu investir na criação de um espaço que oferecesse às crianças e aos jovens oportunidades de acesso ao esporte. Segundo seu relato, a intenção era trazer para dentro da própria comunidade aquilo que ele precisou buscar em outros bairros, permitindo que novos talentos pudessem ser descobertos e desenvolvidos.\n\nEntretanto, a manutenção do projeto representa um grande desafio, pois os investimentos necessários para sua estrutura e funcionamento são custeados pelos próprios responsáveis, sem apoio financeiro ou patrocínios externos. Mesmo diante dessas dificuldades, o professor Jamil continua buscando parcerias para garantir a continuidade das atividades. Durante a entrevista, deixou uma mensagem aos participantes: que aproveitem a oportunidade oferecida, pois iniciativas gratuitas como essa ainda são difíceis de encontrar e podem representar uma transformação importante em suas vidas.\n\nHistórico elaborado com base na entrevista realizada com o professor Jamil e em informações públicas sobre a Associação Cria da Luta.",
    quotes: [
      { text: "Eu quis trazer aqui pra comunidade o que eu nunca tive. Aqui nunca teve, e eu quis implantar isso justamente pra trazer pras crianças, tentar formar um campeão aqui dentro da nossa comunidade.", author: "Professor Jamil Silveira, em entrevista à equipe do projeto" },
      { text: "A gente fez um investimento grande, conseguiu construir o projeto e tudo, mas não consegue manter ele sozinho, sem apoio, sem patrocínio. É o que a gente vem buscando; é custeado pela gente mesmo.", author: "Professor Jamil Silveira, em entrevista à equipe do projeto" },
      { text: "Hoje dificilmente você encontra alguém querendo dar aula de graça. Aqui na nossa comunidade está tendo essa oportunidade, e o que eu digo é que aproveitem.", author: "Professor Jamil Silveira, em entrevista à equipe do projeto" },
    ],
    media: Array.from({ length: 7 }, (_, i): Media => ({ type: "image", url: `/lugares/cria/foto-${String(i + 1).padStart(2, "0")}.jpg` })),
    sources: [
      { label: "Entrevista com o professor Jamil Silveira (Cria da Luta), realizada pela equipe do projeto em 15 de setembro de 2026" },
      { label: "Associação Cria da Luta – Informações cadastrais", url: "https://juridicoonline.com.br/empresa/60217079000139-associacao-cria-da-luta" },
      { label: "Academia Cria da Luta – Cadastro de estabelecimento esportivo", url: "https://www.mundo.fitness/empresa/17233/academia-cria-da-luta" },
    ],
  },
  {
    ...base,
    id: "bingolao",
    name: "Bingolão",
    category: "cultura",
    icon: "caixa",
    coords: [-38.542854, -3.713538], // ponto do ícone, no canto noroeste da faixa de areia (a maquete fica um pouco ao norte-nordeste)
    description:
      "\u201cBingolão\u201d é o nome pelo qual os moradores conhecem esta caixa d\u2019água, que se ergue na faixa de terra junto ao mar, entre os espigões do Pirambu. Seu corpo cilíndrico, de cor acinzentada, é coberto de pichações. No mapa, ela aparece em maquete, de forma ilustrativa e sem compromisso com as proporções reais.",
    media: [
      { type: "image", url: "/lugares/bingolao/foto-01.jpg" },
      { type: "image", url: "/lugares/bingolao/foto-02.jpg" },
      { type: "image", url: "/lugares/bingolao/foto-03.jpg" },
      { type: "image", url: "/lugares/bingolao/foto-04.jpg" },
    ],
    sources: [{ label: "Nome e localização informados pelos moradores, registrados pela equipe do projeto" }],
  },
  {
    ...base,
    id: "paroquia",
    name: "Paróquia Nossa Senhora das Graças",
    category: "historia",
    icon: "cruz",
    coords: [-38.55133, -3.710877], // ponto do ícone; a igreja (-38.551359, -3.711187) fica logo ao sul
    description: "A Paróquia Nossa Senhora das Graças é um importante espaço religioso e comunitário do Pirambu. Além de reunir fiéis em missas e celebrações, a igreja teve participação na organização dos moradores e nas lutas por melhores condições de vida. Sua atuação contribuiu para fortalecer os vínculos comunitários e a mobilização popular, tornando-se parte da memória e da identidade do bairro.",
    history: "Criada em 1958, a paróquia teve como primeiro vigário o padre Hélio Campos, que marcou sua trajetória ao incentivar a organização dos moradores. A igreja tornou-se um ponto de articulação comunitária, participando de mobilizações por moradia, saneamento e outros direitos. Essa atuação esteve ligada à organização da Grande Marcha do Pirambu, em 1962, quando milhares de pessoas foram às ruas reivindicar melhorias para o bairro. Nas décadas seguintes, a paróquia continuou acolhendo movimentos populares e grupos comunitários, consolidando sua importância na história do Pirambu.",
    media: [{ type: "image", url: "/lugares/paroquia/foto-01.jpg", source: FOTO_EQUIPE }],
    sources: [
      { label: "Arquidiocese de Fortaleza – Paróquia Nossa Senhora das Graças", url: "https://www.arquidiocesedefortaleza.org.br/arquidiocese/regioes/regiao-episcopal-metropolitana-nossa-senhora-da-assuncao/paroquias-da-regiao/paroquia-nossa-senhora-das-gracas/" },
      { label: "UECE – A Igreja Católica no Pirambu", url: "https://www.uece.br/ppsacwp/wp-content/uploads/sites/94/2021/11/DISSERTA%C3%87%C3%83O-MESTRADO-RAIMUNDO-NONATO-NOGUEIRA-DE-OLIVEIRA-2014.pdf" },
      { label: "O POVO – A Grande Marcha do Pirambu", url: "https://mais.opovo.com.br/jornal/reportagem/2021/12/29/ha-60-anos-o-pirambu-marchou-pelo-direito-a-moradia-em-fortaleza.html" },
    ],
  },
  {
    ...base,
    id: "pocinhos",
    name: "Praia dos Pocinhos",
    category: "lazer",
    icon: "praia",
    coords: [-38.547254, -3.711213], // posição escolhida pelo Emanuel no mapa (Rua Santa Inês, 321 era a referência)
    description: "A Praia dos Pocinhos é um dos espaços naturais de lazer do Pirambu. Conhecida pelas pequenas piscinas naturais que se formam durante a maré baixa, atrai moradores de diferentes partes do bairro, especialmente famílias que aproveitam o local nos fins de semana. Além de proporcionar lazer e contato com a natureza, a matéria do Pirambu News registra que as piscinas naturais e as barracas representam fonte de sustento para trabalhadores locais.",
    history: "Os Pocinhos fazem parte da orla do Pirambu, região marcada pela relação histórica dos moradores com o mar. O local ganhou reconhecimento no bairro por suas piscinas naturais, que aparecem conforme a maré baixa. Em 2022, a praia esteve envolvida em discussões sobre a retirada das barracas comerciais pela Prefeitura, situação que mobilizou trabalhadores e moradores preocupados com a manutenção de suas fontes de renda. Apesar da falta de registros públicos sobre a origem do nome e a formação histórica específica do lugar, os Pocinhos permanecem como uma referência de lazer e convivência para a comunidade.",
    media: [
      { type: "image", url: "/lugares/pocinhos/foto-01.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/pocinhos/foto-02.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/pocinhos/foto-03.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/pocinhos/foto-04.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/pocinhos/foto-05.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/pocinhos/foto-06.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/pocinhos/foto-07.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/pocinhos/foto-08.jpg", source: FOTO_EQUIPE },
    ],
    sources: [
      { label: "Pirambu News – Prefeitura notifica barracas da Praia dos Pocinhos (2022)", url: "https://pirambunews.com.br/prefeitura-de-fortaleza-da-10-dias-para-retirada-de-barracas-da-praia-dos-pocinhos/" },
      { label: "Prefeitura de Fortaleza – Diagnóstico e Plano de Participação", url: "https://acervo.fortaleza.ce.gov.br/download-file/documentById?id=14c2824b-f28d-4754-9c11-4d2ce2883760" },
    ],
  },
  {
    ...base,
    id: "ruan",
    name: "Ruan Gomes Surf",
    category: "projetos",
    icon: "prancha",
    coords: [-38.542465, -3.714051], // coordenada informada pelo Emanuel
    description: "As aulas de surfe representam uma oportunidade de aproximar os moradores do bairro do esporte e dos benefícios que ele proporciona. A iniciativa busca compartilhar conhecimentos adquiridos pelo professor ao longo de sua trajetória, incentivando crianças, adolescentes e adultos a praticarem atividades físicas e desenvolverem uma relação mais próxima com o mar. Além dos benefícios para a saúde, o projeto carrega o desejo de deixar um legado positivo para a comunidade, ampliando o acesso ao esporte.",
    quotes: [
      { text: "Tentar passar um pouco do que eu aprendi no esporte pra molecada, não só pra molecada, mas também para os alunos particulares. É tentar deixar um legado importante para o meu bairro.", author: "Ruan Gomes, em entrevista à equipe do projeto" },
      { text: "O esporte é fundamental pra adolescentes, pra criançada, pra todas as idades. Fazer algum tipo de esporte: jogar bola, uma corrida, uma natação, pedalar. Isso é essencial, é saúde.", author: "Ruan Gomes, em entrevista à equipe do projeto" },
    ],
    media: [
      { type: "image", url: "/lugares/ruan/foto-01.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/ruan/foto-02.jpg", grupo: "Praia da Leste", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/ruan/foto-03.jpg", grupo: "Praia da Leste", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/ruan/foto-04.jpg", grupo: "Praia da Leste", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/ruan/foto-05.jpg", grupo: "Praia da Leste", source: FOTO_EQUIPE },
    ],
    sources: [{ label: "Entrevista com Ruan Gomes (aulas de surfe), realizada pela equipe do projeto" }],
  },
  {
    ...base,
    id: "chafariz",
    name: "Pracinha do Chafariz",
    category: "lazer",
    icon: "arvore",
    coords: [-38.548757, -3.712422], // coordenada informada pelo Emanuel
    description: "A Pracinha do Chafariz é um espaço público de convivência no Pirambu. Além de fazer parte do cotidiano dos moradores, já recebeu eventos culturais gratuitos, apresentações artísticas e atividades que aproximam a arte da população. Sua utilização em iniciativas como o Festival Arruaça demonstra a importância dos espaços públicos para a cultura e a participação comunitária.",
    history: "Não foram encontradas informações públicas confiáveis sobre a data de construção da praça ou a origem de seu nome. Entretanto, há registros de sua utilização em atividades culturais desde, pelo menos, 2017, quando recebeu apresentações e oficinas da primeira edição do Festival Arruaça.",
    media: [
      { type: "image", url: "/lugares/chafariz/foto-01.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/chafariz/foto-02.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/chafariz/foto-03.jpg", source: FOTO_EQUIPE },
    ],
    sources: [
      { label: "Prefeitura de Fortaleza – Vila das Artes e Festival Arruaça" },
      { label: "O POVO – Festival de arte de rua reúne manifestações artísticas" },
    ],
  },
  {
    ...base,
    id: "chicodasilva",
    name: "Centro Cultural Chico da Silva",
    category: "cultura",
    icon: "paleta",
    coords: [-38.550009, -3.711303], // coordenada informada pelo Emanuel
    description: "O Centro Cultural Chico da Silva é um espaço de formação, convivência e valorização da cultura no Pirambu. Ao longo de sua trajetória, recebeu atividades artísticas e educativas, oferecendo oportunidades de aprendizado e expressão para crianças, jovens e moradores. Também contribuiu para fortalecer a produção cultural local, sendo um espaço de encontro e participação comunitária.",
    history: "Inaugurado em 1993 pela iniciativa das Irmãs da Redenção, o Centro Cultural Chico da Silva recebeu esse nome em homenagem ao artista que marcou a história do Pirambu. Ligado à Sociedade da Redenção, o espaço já recebeu cursos de teatro, capoeira e balé, além de reuniões com educadores e famílias. Em 2017, também foi local de criação do coletivo teatral Trup’irambu, em parceria com o CEDECA Ceará.",
    media: [
      { type: "image", url: "/lugares/chicodasilva/foto-01.jpg", source: FOTO_EQUIPE },
      { type: "image", url: "/lugares/chicodasilva/foto-02.jpg", source: FOTO_EQUIPE },
    ],
    sources: [
      { label: "Sociedade da Redenção – Nossa História", url: "https://sociedadedaredencao.org.br/index.php/quem-somos/" },
      { label: "Estudo acadêmico – Disputando a juventude: o papel da Igreja e da cultura", url: "https://www.encontro2024.anpocs.org.br/arquivo/downloadpublic?q=eyJwYXJhbXMiOiJ7XCJJRF9BUlFVSVZPXCI6XCIyNzQ3XCJ9IiwiaCI6ImExMDM0ZWFjOThlNmRmZDgxMDk2OTBmZGQyNmE0ZjQwIn0%3D" },
      { label: "Mapa Cultural do Ceará – Coletivo Trup’irambu", url: "https://cultura.pedrabranca.ce.gov.br/agente/40295/" },
    ],
  },
];

export const people: Person[] = [];
export const projects: Project[] = [];
export const stories: Story[] = []; // "Voz do Pirambu"

