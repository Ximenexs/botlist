const btnPesquisar = document.getElementById('btnPesquisar');
const inputJogo = document.getElementById('inputJogo');
const resultadosDiv = document.getElementById('resultados');
const mensagemDiv = document.getElementById('mensagem');

// Lista maior de jogos principais PS4/PS5
const sugestoes = [
    "EA FC 25",
    "EA FC 26",
    "The Last of Us",
    "God of War",
    "Red Dead",
    "Horizon Forbidden West",
    "Spider-Man",
    "Spider-Man Miles Morales",
    "Demon's Souls",
    "Final Fantasy VII Remake",
    "Resident Evil Village",
    "Ghost of Tsushima",
    "Gran Turismo 7",
    "Call of Duty Modern Warfare II",
    "FIFA 25",
    "FIFA 26",
    "NBA 2K25",
    "Assassin's Creed Valhalla",
    "Cyberpunk 2077",
    "Ratchet & Clank Rift Apart",
    "Returnal",
    "Deathloop",
    "God of War Ragnarok",
    "Bloodborne",
    "Uncharted 4",
    "Days Gone",
    "Mortal Kombat 11",
    "Tekken 7",
    "Street Fighter V",
    "Marvel's Avengers",
    "Little Nightmares II"
];

let dropdown;

// Criar dropdown de sugestões
function criarDropdown() {
    dropdown = document.createElement('div');
    dropdown.classList.add('autocomplete-items');
    dropdown.style.position = 'absolute';
    dropdown.style.background = '#1e1e1e';
    dropdown.style.color = '#fff';
    dropdown.style.border = '1px solid #333';
    dropdown.style.width = inputJogo.offsetWidth + 'px';
    dropdown.style.maxHeight = '150px';
    dropdown.style.overflowY = 'auto';
    dropdown.style.zIndex = '999';
    dropdown.style.borderRadius = '6px';
    dropdown.style.top = (inputJogo.getBoundingClientRect().bottom + window.scrollY) + 'px';
    dropdown.style.left = (inputJogo.getBoundingClientRect().left + window.scrollX) + 'px';
    document.body.appendChild(dropdown);
}

// Atualizar dropdown
function atualizarDropdown(valor) {
    if (!dropdown) criarDropdown();
    dropdown.innerHTML = '';
    if (!valor) return;

    sugestoes.forEach(item => {
        if (item.toLowerCase().includes(valor.toLowerCase())) {
            const div = document.createElement('div');
            div.textContent = item;
            div.style.padding = '8px';
            div.style.cursor = 'pointer';
            div.addEventListener('click', () => {
                inputJogo.value = item;
                dropdown.innerHTML = '';
                pesquisar();
            });
            dropdown.appendChild(div);
        }
    });
}

// Atualizar enquanto digita
inputJogo.addEventListener('input', () => {
    atualizarDropdown(inputJogo.value);
});

// Fechar dropdown ao clicar fora
document.addEventListener('click', (e) => {
    if (e.target !== inputJogo && dropdown) {
        dropdown.innerHTML = '';
    }
});

// Pesquisa ao clicar
btnPesquisar.addEventListener('click', pesquisar);

// Pesquisa ao apertar Enter
inputJogo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        pesquisar();
        if (dropdown) dropdown.innerHTML = '';
    }
});

// Função de pesquisa
async function pesquisar() {
    const nome = inputJogo.value.trim();
    if (!nome) return;

    resultadosDiv.innerHTML = `
    <div class="loader-container">
        <div class="loader"></div>
    </div>`;

    try {
        const res = await fetch(`/api/pesquisar?nome=${encodeURIComponent(nome)}`);
        const data = await res.json();

        if (!data.sucesso) {
            resultadosDiv.innerHTML = `<p class="msg-erro">${data.msg}</p>`;
            return;
        }

        resultadosDiv.innerHTML = '';
        data.resultados.forEach((jogo, index) => {
            const jogoDiv = document.createElement('div');
            jogoDiv.classList.add('jogo');

            let html = `<h3>${jogo.nome}</h3>`;
            html += `<p>Preço: ${jogo.preco}</p>`;

            if (jogo.midias.length === 1) {
                const m = jogo.midias[0];
                const status = m.disponivel ? '✅ Disponível' : '⛔ Sem Estoque';
                html += `<div class="midia">
                            <span>${m.nome} ${status}</span>
                            <button onclick="copiarParaWhatsApp('${jogo.nome}', '${jogo.preco}', '${m.nome}')">WhatsApp</button>
                         </div>`;
            } else {
                html += `<div class="selecao-midias">
                            <p>Escolha a mídia desejada:</p>`;
                jogo.midias.forEach((m, i) => {
                    const status = m.disponivel ? '✅ Disponível' : '⛔ Sem Estoque';
                    html += `<button onclick="selecionarMidia(${index}, ${i})">${m.nome} ${status}</button> `;
                });
                html += `</div>`;
            }

            jogoDiv.innerHTML = html;
            resultadosDiv.appendChild(jogoDiv);
        });

        window.resultadosJogo = data.resultados;

    } catch (err) {
        console.error(err);
        resultadosDiv.innerHTML = `<p class="msg-erro">Erro ao pesquisar 😕</p>`;
    }
}

// Seleção de mídia para múltiplas opções
function selecionarMidia(jogoIndex, midiaIndex) {
    const jogo = window.resultadosJogo[jogoIndex];
    const midia = jogo.midias[midiaIndex];

    const jogoDivs = resultadosDiv.getElementsByClassName('jogo');
    const jogoDiv = jogoDivs[jogoIndex];
    const selecaoDiv = jogoDiv.querySelector('.selecao-midias');
    if (selecaoDiv) {
        selecaoDiv.innerHTML = `<div class="midia">
                                    <span>${midia.nome} ${midia.disponivel ? '✅ Disponível' : '⛔ Sem Estoque'}</span>
                                    <button onclick="copiarParaWhatsApp('${jogo.nome}', '${jogo.preco}', '${midia.nome}')">WhatsApp</button>
                                </div>`;
    }
}

// Copiar texto e abrir WhatsApp
function copiarParaWhatsApp(nomeJogo, preco, midia) {
    const texto = `${nomeJogo} está saindo por apenas ${preco} já com o cupom incluso!\n${midia}`;
    // Copiar para área de transferência
    navigator.clipboard.writeText(texto).then(() => mostrarMensagem('Texto copiado!'));

    // Abrir WhatsApp Business com texto
    const url = `https://wa.me/?text=${encodeURIComponent(texto)}`;
    window.open(url, '_blank');
}

// Mensagem flutuante
function mostrarMensagem(msg) {
    mensagemDiv.textContent = msg;
    mensagemDiv.style.opacity = '1';
    mensagemDiv.style.transform = 'translateY(0)';
    setTimeout(() => {
        mensagemDiv.style.opacity = '0';
        mensagemDiv.style.transform = 'translateY(20px)';
    }, 2000);
}

// === Scroll fluido tipo Zen ===
let scrollVelocity = 0;

resultadosDiv.addEventListener('wheel', (e) => {
    e.preventDefault();
    scrollVelocity += e.deltaY * 0.5;
});

function animateScroll() {
    if (Math.abs(scrollVelocity) > 0.5) {
        resultadosDiv.scrollTop += scrollVelocity;
        scrollVelocity *= 0.85;
    }
    requestAnimationFrame(animateScroll);
}

animateScroll();
