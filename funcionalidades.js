
// ==========================================
// CONFIGURAÇÃO DA API TMDB
// ==========================================

const apiKey = "1453e467eb527f984e293ade2e4a7512";
const enderecoAPI = "https://api.themoviedb.org/3";
const enderecoImagens = "https://image.tmdb.org/t/p/w500";

let filmeAtualDados = null;

// Gêneros da TMDB
const generosFilmes = {
  28: "Ação",
  12: "Aventura",
  16: "Animação",
  35: "Comédia",
  80: "Crime",
  99: "Documentário",
  18: "Drama",
  10751: "Família",
  14: "Fantasia",
  36: "História",
  27: "Terror",
  10402: "Música",
  9648: "Mistério",
  10749: "Romance",
  878: "Ficção científica",
  10770: "Cinema TV",
  53: "Suspense",
  10752: "Guerra",
  37: "Faroeste"
};

// ==========================================
// AVALIAÇÕES SALVAS NO NAVEGADOR
// ==========================================

function carregarAvaliacoes() {
  try {
    return JSON.parse(localStorage.getItem("avaliacoes_filmes")) || {};
  } catch {
    return {};
  }
}

let avaliacoes = carregarAvaliacoes();

function salvarAvaliacoes() {
  localStorage.setItem("avaliacoes_filmes", JSON.stringify(avaliacoes));
}

// ==========================================
// MENU PARA CELULAR
// ==========================================

const botaoMenu = document.getElementById("menu-toggle");
const menuPrincipal = document.getElementById("menu-principal");

botaoMenu.addEventListener("click", () => {
  const aberto = menuPrincipal.classList.toggle("aberto");

  botaoMenu.setAttribute("aria-expanded", aberto);
  botaoMenu.setAttribute(
    "aria-label",
    aberto ? "Fechar menu" : "Abrir menu"
  );

  botaoMenu.textContent = aberto ? "✕" : "☰";
});

menuPrincipal.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    menuPrincipal.classList.remove("aberto");
    botaoMenu.setAttribute("aria-expanded", "false");
    botaoMenu.setAttribute("aria-label", "Abrir menu");
    botaoMenu.textContent = "☰";
  });
});

// ==========================================
// FUNÇÕES DE CONSULTA À TMDB
// ==========================================

async function consultarTMDB(caminho) {
  if (!apiKey || apiKey === "COLE_SUA_CHAVE_TMDB_AQUI") {
    throw new Error("Você precisa configurar sua chave da TMDB.");
  }

  const separador = caminho.includes("?") ? "&" : "?";

  const resposta = await fetch(
    `${enderecoAPI}${caminho}${separador}api_key=${apiKey}&language=pt-BR`
  );

  if (!resposta.ok) {
    throw new Error("Não foi possível consultar a TMDB.");
  }

  return await resposta.json();
}

// ==========================================
// CRIAR CARTÕES DE FILMES
// ==========================================

function criarCardFilme(filme) {
  const card = document.createElement("article");
  card.className = "filme-card";
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `Ver detalhes de ${filme.title}`);

  const imagem = document.createElement("img");

  imagem.src = filme.poster_path
    ? enderecoImagens + filme.poster_path
    : "";

  imagem.alt = filme.poster_path
    ? `Pôster de ${filme.title}`
    : `Imagem indisponível para ${filme.title}`;

  imagem.loading = "lazy";

  imagem.onerror = () => {
    imagem.removeAttribute("src");
    imagem.alt = "Pôster indisponível";
  };

  const info = document.createElement("div");
  info.className = "filme-info";

  const titulo = document.createElement("h3");
  titulo.textContent = filme.title;

  const ano = document.createElement("p");
  ano.textContent = filme.release_date
    ? filme.release_date.substring(0, 4)
    : "Ano indisponível";

  info.appendChild(titulo);
  info.appendChild(ano);

  card.appendChild(imagem);
  card.appendChild(info);

  card.addEventListener("click", () => abrirFilme(filme));

  card.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      abrirFilme(filme);
    }
  });

  return card;
}

function mostrarFilmes(elemento, filmes) {
  elemento.innerHTML = "";

  if (!filmes || filmes.length === 0) {
    elemento.innerHTML = '<p class="mensagem">Nenhum filme encontrado.</p>';
    return;
  }

  filmes.forEach(filme => {
    elemento.appendChild(criarCardFilme(filme));
  });
}

// ==========================================
// CARREGAR FILMES INICIAIS
// ==========================================

async function carregarFilmesIniciais() {
  const destaque = document.getElementById("filmes-destaque");
  const populares = document.getElementById("filmes-populares");

  try {
    const [dadosDestaque, dadosPopulares] = await Promise.all([
      consultarTMDB("/movie/popular?page=1"),
      consultarTMDB("/movie/top_rated?page=1")
    ]);

    mostrarFilmes(destaque, dadosDestaque.results);
    mostrarFilmes(populares, dadosPopulares.results);

  } catch (erro) {
    console.error(erro);

    destaque.innerHTML =
      '<p class="mensagem">Não foi possível carregar os filmes.</p>';

    populares.innerHTML =
      '<p class="mensagem">Não foi possível carregar os filmes.</p>';
  }
}

// ==========================================
// PESQUISAR FILMES
// ==========================================

const formularioPesquisa = document.getElementById("form-pesquisa");

formularioPesquisa.addEventListener("submit", async event => {
  event.preventDefault();
  await pesquisarFilmes();
});

async function pesquisarFilmes() {
  const campo = document.getElementById("pesquisa-filme");
  const secao = document.getElementById("secao-resultados");
  const resultados = document.getElementById("resultados-pesquisa");

  const pesquisa = campo.value.trim();

  if (!pesquisa) {
    alert("Digite o nome de um filme.");
    campo.focus();
    return;
  }

  secao.hidden = false;
  resultados.innerHTML = '<p class="mensagem">Pesquisando filmes...</p>';

  secao.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

  try {
    const dados = await consultarTMDB(
      `/search/movie?query=${encodeURIComponent(pesquisa)}&include_adult=false&page=1`
    );

    mostrarFilmes(resultados, dados.results);

  } catch (erro) {
    console.error(erro);
    resultados.innerHTML =
      '<p class="mensagem">Erro ao pesquisar. Confira sua conexão e a chave da TMDB.</p>';
  }
}

// ==========================================
// ABRIR DETALHES DO FILME
// ==========================================

async function abrirFilme(filme) {
  filmeAtualDados = filme;

  const modal = document.getElementById("modal");
  const imagem = document.getElementById("imgFilme");
  const titulo = document.getElementById("tituloFilme");
  const ano = document.getElementById("anoFilme");
  const sinopse = document.getElementById("sinopseFilme");

  titulo.textContent = filme.title;
  ano.textContent = filme.release_date
    ? `Lançamento: ${filme.release_date.substring(0, 4)}`
    : "Data de lançamento indisponível";

  sinopse.textContent = filme.overview || "Sinopse indisponível.";

  imagem.src = filme.poster_path
    ? enderecoImagens + filme.poster_path
    : "";

  imagem.alt = `Pôster de ${filme.title}`;

  atualizarNotaAtual(filme.id);

  modal.classList.add("aberto");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";

  document.getElementById("fechar-modal").focus();

  // Busca informações completas do filme, incluindo gêneros.
  try {
    const detalhes = await consultarTMDB(`/movie/${filme.id}`);

    if (filmeAtualDados && filmeAtualDados.id === filme.id) {
      filmeAtualDados = {
        ...filme,
        ...detalhes
      };
    }
  } catch (erro) {
    console.error("Não foi possível carregar os detalhes:", erro);
  }
}

// ==========================================
// FECHAR MODAL
// ==========================================

function fecharModal() {
  const modal = document.getElementById("modal");

  modal.classList.remove("aberto");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";

  filmeAtualDados = null;
}

document.getElementById("fechar-modal").addEventListener("click", fecharModal);

// Fecha ao clicar fora da caixa
document.getElementById("modal").addEventListener("click", event => {
  if (event.target.id === "modal") {
    fecharModal();
  }
});

// Fecha com ESC
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    fecharModal();
  }
});

// ==========================================
// AVALIAR FILMES
// ==========================================

document.querySelectorAll(".botoes-nota button").forEach(botao => {
  botao.addEventListener("click", () => {
    const nota = Number(botao.dataset.nota);
    darNota(nota);
  });
});

function darNota(nota) {
  if (!filmeAtualDados) return;

  const filme = filmeAtualDados;

  avaliacoes[filme.id] = {
    id: filme.id,
    titulo: filme.title,
    nota: nota,
    poster_path: filme.poster_path,
    release_date: filme.release_date,
    overview: filme.overview,
    genre_ids: filme.genre_ids || [],
    genres: filme.genres || []
  };

  salvarAvaliacoes();

  atualizarNotaAtual(filme.id);
  atualizarRanking();
  carregarRecomendacoes();

  const texto = document.getElementById("nota-atual");
  texto.textContent = `Você avaliou este filme com ${nota} estrela(s)!`;
}

function atualizarNotaAtual(id) {
  const avaliacao = avaliacoes[id];
  const texto = document.getElementById("nota-atual");
  const botaoRemover = document.getElementById("remover-avaliacao");

  if (avaliacao) {
    texto.textContent = `Sua nota: ${"⭐".repeat(avaliacao.nota)}`;
    botaoRemover.hidden = false;
  } else {
    texto.textContent = "Você ainda não avaliou este filme.";
    botaoRemover.hidden = true;
  }
}

// ==========================================
// REMOVER AVALIAÇÃO
// ==========================================

document.getElementById("remover-avaliacao").addEventListener("click", () => {
  if (!filmeAtualDados) return;

  const id = filmeAtualDados.id;

  delete avaliacoes[id];

  salvarAvaliacoes();
  atualizarRanking();
  carregarRecomendacoes();
  atualizarNotaAtual(id);
});

// ==========================================
// RANKING
// ==========================================

function atualizarRanking() {
  const ranking = document.getElementById("ranking");

  const lista = Object.values(avaliacoes);

  lista.sort((a, b) => {
    return b.nota - a.nota || a.titulo.localeCompare(b.titulo);
  });

  ranking.innerHTML = "";

  if (lista.length === 0) {
    ranking.innerHTML =
      '<p class="mensagem">Você ainda não avaliou nenhum filme.</p>';
    return;
  }

  lista.forEach((filme, indice) => {
    const card = criarCardFilme(filme);

    const info = card.querySelector(".filme-info");
    const posicao = document.createElement("p");

    posicao.textContent = `#${indice + 1} • ${"⭐".repeat(filme.nota)}`;

    info.appendChild(posicao);
    ranking.appendChild(card);
  });
}

// ==========================================
// RECOMENDAÇÕES PERSONALIZADAS
// ==========================================

async function carregarRecomendacoes() {
  const area = document.getElementById("recomendacoes");
  const texto = document.getElementById("texto-recomendacoes");

  const listaAvaliacoes = Object.values(avaliacoes);

  if (listaAvaliacoes.length === 0) {
    texto.textContent =
      "Avalie alguns filmes para receber recomendações baseadas no seu gosto.";

    try {
      const dados = await consultarTMDB("/movie/popular?page=2");
      mostrarFilmes(area, dados.results.slice(0, 10));
    } catch (erro) {
      console.error(erro);
      area.innerHTML =
        '<p class="mensagem">Não foi possível carregar sugestões.</p>';
    }

    return;
  }

  // Calcula a preferência por gênero usando as notas.
  const pontuacaoGeneros = {};

  listaAvaliacoes.forEach(filme => {
    const ids = filme.genres && filme.genres.length
      ? filme.genres.map(g => g.id)
      : (filme.genre_ids || []);

    ids.forEach(id => {
      pontuacaoGeneros[id] = (pontuacaoGeneros[id] || 0) + filme.nota;
    });
  });

  const generosOrdenados = Object.entries(pontuacaoGeneros)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(item => item[0]);

  if (generosOrdenados.length === 0) {
    texto.textContent =
      "Avalie mais filmes para descobrirmos seus gêneros favoritos.";

    return;
  }

  const nomesGeneros = generosOrdenados
    .map(id => generosFilmes[id])
    .filter(Boolean);

  texto.textContent =
    `Com base nas suas avaliações, encontramos filmes de: ${nomesGeneros.join(", ")}.`;

  area.innerHTML = '<p class="mensagem">Buscando recomendações...</p>';

  try {
    const consultaGeneros = generosOrdenados.join("|");

    const dados = await consultarTMDB(
      `/discover/movie?with_genres=${consultaGeneros}&sort_by=vote_average.desc&vote_count.gte=100&page=1`
    );

    const idsAvaliados = new Set(
      listaAvaliacoes.map(filme => Number(filme.id))
    );

    const recomendados = dados.results
      .filter(filme => !idsAvaliados.has(Number(filme.id)))
      .slice(0, 12);

    mostrarFilmes(area, recomendados);

  } catch (erro) {
    console.error(erro);
    area.innerHTML =
      '<p class="mensagem">Não foi possível carregar recomendações.</p>';
  }
}

// ==========================================
// INICIALIZAÇÃO DO SITE
// ==========================================

carregarFilmesIniciais();
atualizarRanking();
carregarRecomendacoes();
