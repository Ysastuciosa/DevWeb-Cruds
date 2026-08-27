const express = require('express');
const exphbs = require('express-handlebars');
const sequelize = require('./config/bd');
const Filme = require('./models/filme.model');
const Artista = require('./models/artista.model');
const Diretor = require('./models/diretor.model');
const Categoria = require('./models/categoria.model');
const ArtistaFilme = require('./models/artista-filme.model');
const methodOverride = require('method-override');

// Relacionamento N:N entre Filme (equivalente a Livro no enunciado) e Categoria.
Filme.belongsToMany(Categoria, {
  through: 'FilmeCategorias',
  as: 'categorias',
  foreignKey: 'filmeId',
  otherKey: 'categoriaId'
});

Categoria.belongsToMany(Filme, {
  through: 'FilmeCategorias',
  as: 'filmes',
  foreignKey: 'categoriaId',
  otherKey: 'filmeId'
});

// Tabela intermediária explícita para o relacionamento N:N Artista-Filme.
Filme.belongsToMany(Artista, {
  through: ArtistaFilme,
  as: 'artistas',
  foreignKey: 'filmeId',
  otherKey: 'artistaId'
});

Artista.belongsToMany(Filme, {
  through: ArtistaFilme,
  as: 'filmes',
  foreignKey: 'artistaId',
  otherKey: 'filmeId'
});

const app = express();

app.use(methodOverride('_method'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.engine('handlebars', exphbs.engine({ defaultLayout: false }));
app.set('view engine', 'handlebars');

function converterEmAtividade(valor) {
  return valor === 'true' || valor === true;
}

function normalizarCategorias(valor) {
  const valores = Array.isArray(valor) ? valor : [valor];

  return [...new Set(
    valores
      .flatMap((item) => String(item || '').split(','))
      .map((nome) => nome.trim())
      .filter(Boolean)
  )];
}

function normalizarIds(valor) {
  const valores = Array.isArray(valor) ? valor : [valor];

  return [...new Set(
    valores
      .map((item) => Number(item))
      .filter((id) => Number.isInteger(id) && id > 0)
  )];
}

app.get('/', (req, res) => {
  res.render('home', { titulo: 'Página Inicial' });
});

// Filmes
app.get('/filmes', async (req, res) => {
  const filmes = await Filme.findAll({ raw: true });
  res.render('filmes', { filmes });
});

app.get('/filmes/cadastrar', async (req, res) => {
  const artistas = await Artista.findAll({
    raw: true,
    order: [['nome', 'ASC']]
  });

  res.render('cadastrarFilme', { artistas });
});

// Exercício 8: cadastra um filme e associa duas ou mais categorias.
app.post('/filmes', async (req, res) => {
  try {
    const nomesCategorias = normalizarCategorias(req.body.categorias);
    const idsArtistas = normalizarIds(req.body.artistas);

    if (nomesCategorias.length < 2) {
      return res.status(400).send('Informe pelo menos duas categorias.');
    }

    if (idsArtistas.length < 1) {
      return res.status(400).send('Selecione pelo menos um artista.');
    }

    const artistas = await Artista.findAll({
      where: { id: idsArtistas }
    });

    if (artistas.length !== idsArtistas.length) {
      return res.status(400).send('Um ou mais artistas selecionados não existem.');
    }

    const filme = await Filme.create({
      nome: req.body.nome,
      ano: req.body.ano
    });

    // No SQLite, faça os findOrCreate em sequência para evitar SQLITE_BUSY
    // quando duas transações tentam gravar categorias ao mesmo tempo.
    const categorias = [];
    for (const nome of nomesCategorias) {
      const [categoria] = await Categoria.findOrCreate({ where: { nome } });
      categorias.push(categoria);
    }

    // Método mágico gerado pelo belongsToMany acima.
    await filme.setCategorias(categorias);
    await filme.setArtistas(artistas);

    res.redirect(`/filmes/${filme.id}`);
  } catch (erro) {
    console.error('Erro ao cadastrar filme com categorias:', erro);
    res.status(500).send('Não foi possível cadastrar o filme.');
  }
});

// Exercício 9: busca um filme pelo ID, incluindo e exibindo as categorias no terminal.
app.get('/filmes/:id', async (req, res) => {
  try {
    const filme = await Filme.findByPk(req.params.id, {
      include: [
        {
          model: Categoria,
          as: 'categorias',
          through: { attributes: [] }
        },
        {
          model: Artista,
          as: 'artistas',
          through: { attributes: [] }
        }
      ]
    });

    if (!filme) {
      return res.status(404).send('Filme não encontrado.');
    }

    console.log('Filme encontrado com categorias:');
    console.log(filme.toJSON());

    // O objeto continua sendo exibido no terminal para a atividade 9.
    // No navegador, renderizamos uma tela visual em vez de mostrar JSON puro.
    res.render('detalharFilme', { filme: filme.toJSON() });
  } catch (erro) {
    console.error('Erro ao buscar filme com categorias:', erro);
    res.status(500).send('Não foi possível consultar o filme.');
  }
});

app.get('/filmes/:id/editar', async (req, res) => {
  const filme = await Filme.findByPk(req.params.id, { raw: true });
  if (!filme) return res.status(404).send('Filme não encontrado.');
  res.render('editarFilme', { filme });
});

app.put('/filmes/:id', async (req, res) => {
  const filme = await Filme.findByPk(req.params.id);
  if (!filme) return res.status(404).send('Filme não encontrado.');
  await filme.update({ nome: req.body.nome, ano: req.body.ano });
  res.redirect('/filmes');
});

app.delete('/filmes/:id', async (req, res) => {
  const filme = await Filme.findByPk(req.params.id);
  if (!filme) return res.status(404).send('Filme não encontrado.');
  await filme.destroy();
  res.redirect('/filmes');
});

// Artistas
app.get('/artistas', async (req, res) => {
  const artistas = await Artista.findAll({ raw: true, order: [['nome', 'ASC']] });
  res.render('artistas', { artistas });
});

app.get('/artistas/cadastrar', (req, res) => res.render('cadastrarArtista'));

app.post('/artistas', async (req, res) => {
  await Artista.create({
    nome: req.body.nome,
    anoNascimento: req.body.anoNascimento,
    foto: req.body.foto,
    nomeArtistico: req.body.nomeArtistico,
    tecnicasAtuacao: req.body.tecnicasAtuacao,
    emAtividade: converterEmAtividade(req.body.emAtividade)
  });
  res.redirect('/artistas');
});

app.get('/artistas/:id/editar', async (req, res) => {
  const artista = await Artista.findByPk(req.params.id, { raw: true });
  if (!artista) return res.status(404).send('Artista não encontrado.');
  res.render('editarArtista', { artista });
});

app.get('/artistas/:id', async (req, res) => {
  const artista = await Artista.findByPk(req.params.id, { raw: true });
  if (!artista) return res.status(404).send('Artista não encontrado.');
  res.render('detalharArtista', { artista });
});

app.put('/artistas/:id', async (req, res) => {
  const artista = await Artista.findByPk(req.params.id);
  if (!artista) return res.status(404).send('Artista não encontrado.');
  await artista.update({
    nome: req.body.nome,
    anoNascimento: req.body.anoNascimento,
    foto: req.body.foto,
    nomeArtistico: req.body.nomeArtistico,
    tecnicasAtuacao: req.body.tecnicasAtuacao,
    emAtividade: converterEmAtividade(req.body.emAtividade)
  });
  res.redirect(`/artistas/${artista.id}`);
});

app.delete('/artistas/:id', async (req, res) => {
  const artista = await Artista.findByPk(req.params.id);
  if (!artista) return res.status(404).send('Artista não encontrado.');
  await artista.destroy();
  res.redirect('/artistas');
});

// Diretores
app.get('/diretores', async (req, res) => {
  const diretores = await Diretor.findAll({ raw: true, order: [['nome', 'ASC']] });
  res.render('diretores', { diretores });
});

app.get('/diretores/cadastrar', (req, res) => res.render('cadastrarDiretor'));

app.post('/diretores', async (req, res) => {
  await Diretor.create({
    nome: req.body.nome,
    anoNascimento: req.body.anoNascimento,
    emAtividade: converterEmAtividade(req.body.emAtividade)
  });
  res.redirect('/diretores');
});

app.get('/diretores/:id/editar', async (req, res) => {
  const diretor = await Diretor.findByPk(req.params.id, { raw: true });
  if (!diretor) return res.status(404).send('Diretor não encontrado.');
  res.render('editarDiretor', { diretor });
});

app.get('/diretores/:id', async (req, res) => {
  const diretor = await Diretor.findByPk(req.params.id, { raw: true });
  if (!diretor) return res.status(404).send('Diretor não encontrado.');
  res.render('detalharDiretor', { diretor });
});

app.put('/diretores/:id', async (req, res) => {
  const diretor = await Diretor.findByPk(req.params.id);
  if (!diretor) return res.status(404).send('Diretor não encontrado.');
  await diretor.update({
    nome: req.body.nome,
    anoNascimento: req.body.anoNascimento,
    emAtividade: converterEmAtividade(req.body.emAtividade)
  });
  res.redirect(`/diretores/${diretor.id}`);
});

app.delete('/diretores/:id', async (req, res) => {
  const diretor = await Diretor.findByPk(req.params.id);
  if (!diretor) return res.status(404).send('Diretor não encontrado.');
  await diretor.destroy();
  res.redirect('/diretores');
});

async function conectarBD() {
  try {
    await sequelize.sync();
    console.log('Conexão com o banco de dados estabelecida com sucesso!');
  } catch (erro) {
    console.error('Erro ao conectar:', erro);
  }
}

conectarBD();

app.listen(3000, () => {
  console.log('Servidor executando em http://localhost:3000');
});

module.exports = app;