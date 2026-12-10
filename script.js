const CONFIG = {
  WHATSAPP_NUMBER: '5511940205185',
  API_URL: 'https://script.google.com/macros/s/AKfycbzZNnmC0bI4y480fIM5Gl9FQTjtBxKVd48cc6ysnZv19WCMRk0fOIUTMhX9bQQqcxR7HA/exec',
  STORE_NAME: 'Skina Veículos'
};

const CATALOGO_DEMONSTRACAO = [
  {
    id: '1',
    modelo: 'Exemplo: Volkswagen Gol 1.6 MSI',
    categoria: 'Hatch',
    ano: '2021/2022',
    km: '42.000 km',
    cambio: 'Manual',
    preco: '56.900,00',
    status: 'Disponível',
    observacoes: 'Completo, ar-condicionado, direção hidráulica, revisado.',
    foto: 'assets/images/logo-cartao.webp'
  }
];

let veiculosCache = [];

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener('DOMContentLoaded', () => {
  const anoEl = document.getElementById('ano-atual');
  if (anoEl) anoEl.textContent = new Date().getFullYear();

  const btnToggleAdmin = document.getElementById('btn-toggle-admin');
  const painelLojista = document.getElementById('painel-lojista');
  if (btnToggleAdmin && painelLojista) {
    btnToggleAdmin.addEventListener('click', () => {
      painelLojista.classList.toggle('ativo');
    });
  }

  if (document.getElementById('lista-veiculos')) {
    inicializarCatalogo();
  }

  if (document.getElementById('form-veiculo')) {
    inicializarAdmin();
  }
});

async function inicializarCatalogo() {
  const statusEl = document.getElementById('status-catalogo');
  const buscaInput = document.getElementById('busca-veiculo');
  const categoriaSelect = document.getElementById('filtro-categoria');

  if (statusEl) statusEl.textContent = 'Carregando veículos disponíveis...';

  try {
    if (CONFIG.API_URL) {
      const resposta = await fetch(CONFIG.API_URL);
      const dados = await resposta.json();
      veiculosCache = Array.isArray(dados)
        ? dados.filter((v) => String(v.status || '').toLowerCase() !== 'vendido')
        : CATALOGO_DEMONSTRACAO;
    } else {
      veiculosCache = CATALOGO_DEMONSTRACAO;
    }
  } catch (erro) {
    console.error('Erro ao buscar catálogo:', erro);
    veiculosCache = CATALOGO_DEMONSTRACAO;
  }

  const filtrar = () => {
    const termo = (buscaInput?.value || '').toLowerCase().trim();
    const cat = categoriaSelect?.value || 'todos';

    const filtrados = veiculosCache.filter((v) => {
      const bateCat = cat === 'todos' || String(v.categoria || '').toLowerCase() === cat.toLowerCase();
      const texto = `${v.modelo || ''} ${v.ano || ''} ${v.categoria || ''} ${v.cambio || ''} ${v.observacoes || ''}`.toLowerCase();
      const bateTermo = !termo || texto.includes(termo);
      return bateCat && bateTermo;
    });

    if (statusEl) {
      statusEl.textContent = filtrados.length === 1
        ? '1 veículo encontrado no estoque.'
        : `${filtrados.length} veículos encontrados no estoque.`;
    }

    renderizarVeiculos(filtrados);
  };

  buscaInput?.removeEventListener('input', filtrar);
  categoriaSelect?.removeEventListener('change', filtrar);
  buscaInput?.addEventListener('input', filtrar);
  categoriaSelect?.addEventListener('change', filtrar);
  filtrar();
}

function renderizarVeiculos(lista) {
  const container = document.getElementById('lista-veiculos');
  if (!container) return;

  if (!lista.length) {
    container.innerHTML = '<p>Nenhum veículo encontrado com esse filtro. Fale conosco pelo WhatsApp para encomendar.</p>';
    return;
  }

  container.innerHTML = lista.map((v) => {
    const msgZap = encodeURIComponent(
      `Olá, vi o ${v.modelo || ''} (${v.ano || ''}) por R$ ${v.preco || ''} no site da ${CONFIG.STORE_NAME} e tenho interesse!`
    );
    const linkZap = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${msgZap}`;
    const imgSrc = escapeHTML(v.foto || 'assets/images/logo-cartao.webp');

    return `
      <article class="vehicle-card">
        <div class="vehicle-media">
          <span class="vehicle-badge">${escapeHTML(v.status || 'Disponível')}</span>
          <img
            src="${imgSrc}"
            alt="${escapeHTML(v.modelo || 'Veículo')} - ${escapeHTML(CONFIG.STORE_NAME)}"
            loading="lazy"
            onerror="this.onerror=null;this.src='assets/images/logo-cartao.webp';"
          >
        </div>
        <div class="vehicle-body">
          <div class="vehicle-meta">
            <span>${escapeHTML(v.categoria || 'Veículo')}</span>
            <span>${escapeHTML(v.ano || '')}</span>
            <span>${escapeHTML(v.km || '')}</span>
            <span>${escapeHTML(v.cambio || '')}</span>
          </div>
          <h3 class="vehicle-title">${escapeHTML(v.modelo || 'Sem título')}</h3>
          <p class="vehicle-desc">${escapeHTML(v.observacoes || '')}</p>
          <div class="vehicle-price">R$ ${escapeHTML(v.preco || 'Consulte')}</div>
          <div class="vehicle-actions">
            <a class="btn btn-primary" href="${linkZap}" target="_blank" rel="noopener noreferrer">
              Tenho Interesse (WhatsApp)
            </a>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function comprimirImagem(file, maxWidth = 1024, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/webp', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function inicializarAdmin() {
  const form = document.getElementById('form-veiculo');
  const feedback = document.getElementById('admin-feedback');
  const btnSubmit = document.getElementById('btn-salvar');

  const setFeedback = (msg, tipo = 'info') => {
    if (!feedback) return;
    feedback.textContent = msg;
    feedback.className = `feedback ${tipo}`;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const fotoInput = document.getElementById('foto');
    const arquivo = fotoInput?.files?.[0];
    if (!arquivo) {
      setFeedback('Selecione uma foto do veículo.', 'error');
      return;
    }

    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = 'Processando e enviando...';
    }
    setFeedback('Comprimindo imagem e enviando para o estoque...', 'info');

    try {
      const fotoBase64 = await comprimirImagem(arquivo);
      const payload = {
        token: document.getElementById('admin-token')?.value.trim() || '',
        modelo: document.getElementById('modelo').value.trim(),
        categoria: document.getElementById('categoria').value,
        ano: document.getElementById('ano').value.trim(),
        km: document.getElementById('km').value.trim(),
        cambio: document.getElementById('cambio').value,
        preco: document.getElementById('preco').value.trim(),
        status: document.getElementById('status')?.value || 'Disponível',
        observacoes: document.getElementById('observacoes').value.trim(),
        fotoBase64,
        nomeArquivo: `${Date.now()}.webp`
      };

      const resp = await fetch(CONFIG.API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      const resultado = await resp.json();
      if (resultado.sucesso) {
        setFeedback('Veículo publicado com sucesso no estoque!', 'success');
        form.reset();
        await inicializarCatalogo();
      } else {
        setFeedback(resultado.mensagem || 'Não foi possível publicar.', 'error');
      }
    } catch (err) {
      console.error('Erro no envio:', err);
      setFeedback('Erro ao comunicar com o servidor. Verifique a URL do Apps Script e as permissões.', 'error');
    } finally {
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = 'Publicar Veículo na Vitrine Agora';
      }
    }
  });
}
