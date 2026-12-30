const formularioProduto = document.getElementById('formProduto');
const tabela = document.getElementById('tabelaProdutos');
let produtos = [];
let indiceEmEdicao = null;
let idEmEdicao = null;
const produtosjson = localStorage.getItem('produtos');
const supabaseUrl = 'https://yzalpiayqvujyezuwuot.supabase.co';
const key = 'sb_publishable_88kOKzgZCdI9A6OA0JXHnw_TzEImfUG';
const db = supabase.createClient(supabaseUrl, key);

if (produtosjson) {
    produtos = JSON.parse(produtosjson);
    atualizarTabela();
}

window.addEventListener('beforeunload', async function () {
    await salvarDados();
});

formularioProduto.addEventListener('submit', async function (event) {
    event.preventDefault();

    if (document.getElementById('indiceEdicao').value !== '') {
        alert('Você está editando um produto. Use o botão Salvar Edição.');
        return;
    }

    const precoInput = parseFloat(document.getElementById('preco').value);

    const produto = {
        codigo: document.getElementById('codigo').value,
        nome: document.getElementById('nome').value,
        categoria: document.getElementById('categoria').value,
        preco: parseFloat(document.getElementById('preco').value).toFixed(2),
        quantidade: document.getElementById('quantidade').value,
        fornecedor: document.getElementById('fornecedor').value,
        validade: document.getElementById('validade').value,
        descricao: document.getElementById('descricao').value
    };

    if (isNaN(precoInput) || precoInput < 0) {
        alert('Por favor, insira um preço válido (número positivo).');
        return;
    }
    if (isNaN(produto.quantidade) || produto.quantidade < 0) {
        alert('Por favor, insira uma quantidade válida (número positivo).');
        return;
    }
    if (produtos.some(function (item) { return item.codigo === produto.codigo; })) {
        alert('Por favor, insira um código único.');
        return;
    }
    produtos.push(produto);
    localStorage.setItem('produtos', JSON.stringify(produtos));
    formularioProduto.reset();
    atualizarTabela();
    verificarErro(await db.from('produtos').insert(paraBanco(produto)));
});

function limparFormulario() {
    formularioProduto.reset();
    document.getElementById('indiceEdicao').value = '';
}

document.getElementById('btnCancelar')?.addEventListener('click', limparFormulario);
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
}

function excluirProduto(index) {
    const codigo = produtos[index].codigo;
    produtos.splice(index, 1);
    document.getElementById('indiceEdicao').value = '';
    db.from('produtos').delete().eq('codigo', codigo).then(verificarErro);
    salvarDados();
    atualizarTabela();
}

function salvarDados() {
    localStorage.setItem('produtos', JSON.stringify(produtos));
}

function lerProdutoDoFormulario() {
    return {
        codigo: document.getElementById('codigo').value,
        nome: document.getElementById('nome').value,
        categoria: document.getElementById('categoria').value,
        preco: parseFloat(document.getElementById('preco').value).toFixed(2),
        quantidade: document.getElementById('quantidade').value,
        fornecedor: document.getElementById('fornecedor').value,
        validade: document.getElementById('validade').value,
        descricao: document.getElementById('descricao').value
    };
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

    const precoInput = parseFloat(document.getElementById('preco').value);
    const produtoEditado = lerProdutoDoFormulario();

    if (isNaN(precoInput) || precoInput < 0) {
        alert('Por favor, insira um preço válido (número positivo).');
        return;
    }
    if (isNaN(produtoEditado.quantidade) || produtoEditado.quantidade < 0) {
        alert('Por favor, insira uma quantidade válida (número positivo).');
        return;
    }
    if (produtos.some(function (item, index) { return item.codigo === produtoEditado.codigo && String(index) !== indiceEdicao; })) {
        alert('Por favor, insira um código único.');
        return;
    }

    const codigoAntigo = produtos[indiceEdicao].codigo;
    produtos[indiceEdicao] = produtoEditado;
    salvarDados();
    atualizarTabela();
    limparFormulario();
    verificarErro(await db.from('produtos').update(paraBanco(produtoEditado)).eq('codigo', codigoAntigo));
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