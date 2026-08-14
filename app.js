const express = require('express');
const exphbs = require('express-handlebars');
const sequelize = require('./config/bd');
const Filme = require('./models/filme.model');
const Artista = require('./models/artista.model');
const Diretor = require('./models/diretor.model');
const methodOverride = require('method-override');

const app = express();

app.use(methodOverride('_method'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.engine('handlebars', exphbs.engine({ defaultLayout: false }));
app.set('view engine', 'handlebars');

function converterEmAtividade(valor) {
  return valor === 'true' || valor === true;
}

app.get('/', (req, res) => {
  res.render('home', { titulo: 'Página Inicial' });
});

// Filmes
app.get('/filmes', async (req, res) => {
  const filmes = await Filme.findAll({ raw: true });
  res.render('filmes', { filmes });
});

app.get('/filmes/cadastrar', (req, res) => res.render('cadastrarFilme'));

app.post('/filmes', async (req, res) => {
  await Filme.create({ nome: req.body.nome, ano: req.body.ano });
  res.redirect('/filmes');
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