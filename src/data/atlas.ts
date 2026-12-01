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
export type Media = { type: "image" | "video" | "audio"; url: string; caption?: string; source?: Source; position?: string }; // position: enquadramento da foto (ex.: "50% 10%" = mostra mais o alto)

export type Place = {
  id: string;
  name: string;
  category: CategoryId | "centro";
  icon?: "escola" | "campo" | "triathlon" | "bale" | "luta" | "caixa"; // ícone do marcador no mapa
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
  { ...base, id: "moema", name: "Centro Educacional Moema Távora", category: "projetos", icon: "escola", coords: [-38.5500944, -3.712199], sources: [osm("way", 950115008)] },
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
    coords: [-38.542656395346675, -3.713700922002114], // ponto do ícone (a maquete fica um pouco ao norte-nordeste, em cima do espigão)
    description:
      "\u201cBingolão\u201d é o nome pelo qual os moradores conhecem esta caixa d\u2019água, que se ergue na faixa de terra junto ao mar, entre os espigões do Pirambu. Seu corpo cilíndrico, de cor acinzentada, é coberto de pichações. No mapa, ela aparece em maquete, de forma ilustrativa e sem compromisso com as proporções reais.",
    media: [
      { type: "image", url: "/lugares/bingolao/foto-01.jpg" },
      { type: "image", url: "/lugares/bingolao/foto-02.jpg" },
    ],
    sources: [{ label: "Nome e localização informados pelos moradores, registrados pela equipe do projeto" }],
  },
];

export const people: Person[] = [];
export const projects: Project[] = [];
export const stories: Story[] = []; // "Voz do Pirambu"

