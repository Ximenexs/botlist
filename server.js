const express = require('express');
const puppeteer = require('puppeteer');

const app = express();
app.use(express.static('public'));
app.use(express.json());

let CHROME_PATH;
if (process.platform === 'win32') {
    CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
} else {
    CHROME_PATH = '/usr/bin/chromium-browser';
}

// Função para pesquisar jogos
async function pesquisarJogos(nomeJogo) {
    const browser = await puppeteer.launch({
        headless: true,
        executablePath: CHROME_PATH,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
    const page = await browser.newPage();
    const busca = encodeURIComponent(nomeJogo);
    const urlBusca = `https://www.ziongames.com.br/busca?q=${busca}`;
    await page.goto(urlBusca, { waitUntil: 'networkidle2' });

    const resultados = await page.$$eval('div.product-name.ellipsis-multiline.l2', els =>
        els.map(el => ({
            nome: el.innerText.replace(/\u00A0/g, ' ').trim(),
            url: el.closest('a')?.href
        }))
    );

    await browser.close();
    return resultados;
}

// Função para pegar informações do jogo e mídias
async function pegarInfoJogo(url) {
    const browser = await puppeteer.launch({
        headless: true,
        executablePath: CHROME_PATH,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'networkidle2' });

    // Pegar preço
    let precoBruto = await page.$eval('div.discounted-price', el => el.innerText).catch(() => null);
    let preco = 'Não encontrado';
    if (precoBruto) {
        precoBruto = precoBruto.replace(/\u00A0/g, ' ').trim();
        const match = precoBruto.match(/R\$\s*[\d.,]+/);
        preco = match ? match[0].replace(/\s+/g, '') : precoBruto;
    }

    // Pegar mídias
    const buttonsHandles = await page.$$('div.holder-variant-button button.variant-button').catch(() => []);
    let disponiveisArr = [];

    for (let i = 0; i < buttonsHandles.length; i++) {
        const handle = buttonsHandles[i];
        try {
            await handle.click();
            // Espera alternativa sem page.waitForTimeout
            await new Promise(r => setTimeout(r, 900));

            const botaoComprar = await page.$('button.loader-button.btn.btn-primary');
            const nomeBot = await page.evaluate(el => el.innerText, handle);
            const clean = (nomeBot || '').replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();

            disponiveisArr.push({ nome: clean, disponivel: !!botaoComprar });
        } catch (err) {
            console.log('Erro ao verificar mídia:', err && (err.message || err));
        }
    }

    await browser.close();
    return { preco, disponiveisArr };
}


// Rota API para pesquisar
app.get('/api/pesquisar', async (req, res) => {
    try {
        const nomeJogo = req.query.nome;
        if (!nomeJogo) return res.json({ sucesso: false, msg: 'Informe o nome do jogo 😕' });

        const resultados = await pesquisarJogos(nomeJogo);
        if (!resultados.length) return res.json({ sucesso: false, msg: 'Não encontrei nenhum jogo 😕' });

        let listaFinal = [];
        for (let i = 0; i < resultados.length; i++) {
            const info = await pegarInfoJogo(resultados[i].url);
            listaFinal.push({
                nome: resultados[i].nome,
                preco: info.preco,
                midias: info.disponiveisArr
            });
        }

        res.json({ sucesso: true, resultados: listaFinal });
    } catch (err) {
        console.log('Erro ao pesquisar:', err);
        res.json({ sucesso: false, msg: 'Erro ao pesquisar jogo 😕' });
    }
});

app.listen(3000, () => console.log('Servidor rodando em http://localhost:3000'));
