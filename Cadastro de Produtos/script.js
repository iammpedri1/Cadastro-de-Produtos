const formularioProduto = document.getElementById('formProduto');
const tabela = document.getElementById('tabelaProdutos');
let produtos = [];
const produtosjson = localStorage.getItem('produtos');
const supabaseUrl = 'https://yzalpiayqvujyezuwuot.supabase.co';
const key = 'sb_publishable_88kOKzgZCdI9A6OA0JXHnw_TzEImfUG';
// Se o script do banco não carregar, a página continua funcionando só com o que está salvo no navegador.
const db = window.supabase ? supabase.createClient(supabaseUrl, key) : null;

if (produtosjson) {
    try {
        produtos = JSON.parse(produtosjson);
    } catch (erro) {
        produtos = [];
    }
    if (!Array.isArray(produtos)) {
        produtos = [];
    }
    atualizarTabela();
}

formularioProduto.addEventListener('submit', async function (event) {
    event.preventDefault();

    if (document.getElementById('indiceEdicao').value !== '') {
        alert('Você está editando um produto. Use o botão Salvar Edição.');
        return;
    }

    const produto = lerProdutoDoFormulario();

    if (!validarProduto(produto, null)) {
        return;
    }
    produtos.push(produto);
    salvarDados();
    formularioProduto.reset();
    atualizarTabela();
    if (db) verificarErro(await db.from('produtos').insert(paraBanco(produto)));
});

function limparFormulario() {
    formularioProduto.reset();
    document.getElementById('indiceEdicao').value = '';
}

document.getElementById('btnEditar').addEventListener('click', salvarEdicao);

function atualizarTabela() {
    tabela.innerHTML = '';

    produtos.forEach(function (item, index) {
        const precoFormatado = Number(item.preco).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        });

        const linha = `
            <tr>
                <td>${escaparHtml(item.codigo)}</td>
                <td>${escaparHtml(item.nome)}</td>
                <td>${escaparHtml(item.categoria)}</td>
                <td>${precoFormatado}</td>
                <td>${escaparHtml(item.quantidade)}</td>
                <td>${escaparHtml(item.fornecedor)}</td>
                <td>${escaparHtml(item.validade)}</td>
                <td>
                    <button class="btn-editar" data-index="${index}">Editar</button>
                    <button class="btn-excluir" data-index="${index}">Excluir</button>
                </td>
            </tr>
        `;
        tabela.insertAdjacentHTML('beforeend', linha);
    });

    atribuirEventosBotoes();
}

function escaparHtml(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, function (caractere) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[caractere];
    });
}

function atribuirEventosBotoes() {
    document.querySelectorAll('.btn-editar').forEach(function (botao) {
        botao.addEventListener('click', function () {
            const index = this.getAttribute('data-index');
            editarProduto(index);
        });
    });

    document.querySelectorAll('.btn-excluir').forEach(function (botao) {
        botao.addEventListener('click', function () {
            const index = this.getAttribute('data-index');
            excluirProduto(index);
        });
    });
}

function editarProduto(index) {
    const item = produtos[index];

    document.getElementById('codigo').value = item.codigo;
    document.getElementById('nome').value = item.nome;
    document.getElementById('categoria').value = item.categoria;
    document.getElementById('preco').value = item.preco;
    document.getElementById('quantidade').value = item.quantidade;
    document.getElementById('fornecedor').value = item.fornecedor;
    document.getElementById('validade').value = item.validade;
    document.getElementById('descricao').value = item.descricao;
    document.getElementById('indiceEdicao').value = index;
    formularioProduto.scrollIntoView({ behavior: 'smooth' });
    document.getElementById('nome').focus();
}

function excluirProduto(index) {
    if (!confirm('Excluir o produto "' + produtos[index].nome + '"?')) {
        return;
    }
    const codigo = produtos[index].codigo;
    produtos.splice(index, 1);
    const indiceEdicao = document.getElementById('indiceEdicao').value;
    if (indiceEdicao === String(index)) {
        limparFormulario();
    } else if (indiceEdicao !== '' && Number(indiceEdicao) > index) {
        document.getElementById('indiceEdicao').value = Number(indiceEdicao) - 1;
    }
    if (db) db.from('produtos').delete().eq('codigo', codigo).then(verificarErro);
    salvarDados();
    atualizarTabela();
}

function salvarDados() {
    localStorage.setItem('produtos', JSON.stringify(produtos));
}

function lerProdutoDoFormulario() {
    return {
        codigo: document.getElementById('codigo').value.trim(),
        nome: document.getElementById('nome').value.trim(),
        categoria: document.getElementById('categoria').value,
        preco: parseFloat(document.getElementById('preco').value).toFixed(2),
        quantidade: document.getElementById('quantidade').value,
        fornecedor: document.getElementById('fornecedor').value.trim(),
        validade: document.getElementById('validade').value,
        descricao: document.getElementById('descricao').value.trim()
    };
}

function validarProduto(produto, indiceIgnorado) {
    if (!produto.codigo || !produto.nome) {
        alert('Por favor, preencha o código e o nome do produto.');
        return false;
    }
    if (isNaN(produto.preco) || produto.preco < 0) {
        alert('Por favor, insira um preço válido (número positivo).');
        return false;
    }
    if (String(produto.quantidade).trim() === '' || !Number.isInteger(Number(produto.quantidade)) || produto.quantidade < 0) {
        alert('Por favor, insira uma quantidade válida (número inteiro positivo).');
        return false;
    }
    if (produtos.some(function (item, index) { return item.codigo === produto.codigo && String(index) !== indiceIgnorado; })) {
        alert('Por favor, insira um código único.');
        return false;
    }
    return true;
}

async function salvarEdicao() {
    const indiceEdicao = document.getElementById('indiceEdicao').value;
    if (indiceEdicao === '') {
        alert('Selecione um produto na tabela clicando em "Editar" primeiro.');
        return;
    }
    if (!formularioProduto.reportValidity()) {
        return;
    }

    const produtoEditado = lerProdutoDoFormulario();

    if (!validarProduto(produtoEditado, indiceEdicao)) {
        return;
    }

    const codigoAntigo = produtos[indiceEdicao].codigo;
    produtos[indiceEdicao] = produtoEditado;
    salvarDados();
    atualizarTabela();
    limparFormulario();
    if (db) verificarErro(await db.from('produtos').update(paraBanco(produtoEditado)).eq('codigo', codigoAntigo));
}

function paraBanco(produto) {
    return { ...produto, validade: produto.validade || null };
}

function verificarErro(resposta) {
    if (resposta.error) {
        console.error(resposta.error);
        alert('Erro ao salvar no Supabase: ' + resposta.error.message);
    }
}