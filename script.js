/**
 * Configuração Central - Skina Veículos
 * Cole a URL do seu Google Apps Script implantado em API_URL quando ativar o backend. 
 * Enquanto estiver vazio, o site exibe o catálogo inicial de demonstração.
 */
const CONFIG = {
  WHATSAPP_NUMBER: '5511940205185',
  API_URL: '', // Ex: 'https://script.google.com/macros/s/AKfycbzZNnmC0bI4y480fIM5Gl9FQTjtBxKVd48cc6ysnZv19WCMRk0fOIUTMhX9bQQqcxR7HA/exec'
  STORE_NAME: 'Skina Veículos'
};

// Catálogo inicial (fallback caso o Google Sheets ainda não esteja conectado)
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

document.addEventListener('DOMContentLoaded', () => {
  const anoEl = document.getElementById('ano-atual');
  if (anoEl) anoEl.textContent = new Date().getFullYear();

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

  try {
    if (CONFIG.API_URL) {
      const resposta = await fetch(https://script.google.com/macros/s/AKfycbzZNnmC0bI4y480fIM5Gl9FQTjtBxKVd48cc6ysnZv19WCMRk0fOIUTMhX9bQQqcxR7HA/exec);
      const dados = await resposta.json();
      veiculosCache = Array.isArray(dados) ? dados.filter(v => v.status !== 'Vendido') : CATALOGO_DEMONSTRACAO;
    } else {
      veiculosCache = CATALOGO_DEMONSTRACAO;
    }
  } catch (erro) {
    veiculosCache = CATALOGO_DEMONSTRACAO;
  }

  const filtrar = () => {
    const termo = (buscaInput?.value || '').toLowerCase().trim();
    const cat = categoriaSelect?.value || 'todos';

    const filtrados = veiculosCache.filter(v => {
      const bateTexto = `${v.modelo} ${v.ano} ${v.observacoes}`.toLowerCase().includes(termo);
      const bateCat = cat === 'todos' || v.categoria === cat;
      return bateTexto && bateCat;
    });

    renderizarVeiculos(filtrados);
    if (statusEl) {
      statusEl.textContent = filtrados.length === 1
        ? '1 veículo encontrado no estoque.'
        : `${filtrados.length} veículos encontrados no estoque.`;
    }
  };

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

  container.innerHTML = lista.map(v => {
    const msgZap = encodeURIComponent(
      `Olá, vi o ${v.modelo} (${v.ano}) por R$ ${v.preco} no site da ${CONFIG.STORE_NAME} e tenho interesse!`
    );
    const linkZap = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${msgZap}`;

    return `
      <article class="vehicle-card">
        <div class="vehicle-media">
          <span class="vehicle-badge">${escapeHTML(v.status || 'Disponível')}</span>
          <img 
            src="${escapeHTML(v.foto || 'assets/images/logo-cartao.webp')}" 
            alt="${escapeHTML(v.modelo)} - ${escapeHTML(v.ano)}" 
            width="640" 
            height="400" 
            loading="lazy" 
            decoding="async"
          >
        </div>
        <div class="vehicle-body">
          <h3 class="vehicle-title">${escapeHTML(v.modelo)}</h3>
          <p class="vehicle-specs">${escapeHTML(v.ano)} • ${escapeHTML(v.km)} • ${escapeHTML(v.cambio)}</p>
          <p class="vehicle-notes">${escapeHTML(v.observacoes || '')}</p>
          <p class="vehicle-price">R$ ${escapeHTML(v.preco)}</p>
          <a href="${linkZap}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-block">
            Tenho Interesse (WhatsApp)
          </a>
        </div>
      </article>
    `;
  }).join('');
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

/* =========================================================
   PAINEL ADMIN DO LOJISTA (Upload para Drive + Sheets)
   ========================================================= */
function inicializarAdmin() {
  const form = document.getElementById('form-veiculo');
  const feedback = document.getElementById('admin-feedback');
  const btn = document.getElementById('btn-salvar');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (https://script.google.com/macros/s/AKfycbzZNnmC0bI4y480fIM5Gl9FQTjtBxKVd48cc6ysnZv19WCMRk0fOIUTMhX9bQQqcxR7HA/exec) {
      feedback.textContent = 'Aviso: Cole a URL do Google Apps Script em CONFIG.API_URL no arquivo script.js para ativar o envio direto.';
      return;
    }

    const fileInput = document.getElementById('foto');
    const arquivo = fileInput.files[0];
    if (!arquivo) return;

    btn.disabled = true;
    feedback.textContent = 'Otimizando imagem e enviando para o Google Drive...';

    try {
      const imagemBase64 = await comprimirImagemWebP(arquivo, 1000, 0.8);

      const payload = {
        token: document.getElementById('admin-token').value,
        modelo: document.getElementById('modelo').value.trim(),
        categoria: document.getElementById('categoria').value,
        ano: document.getElementById('ano').value.trim(),
        km: document.getElementById('km').value.trim(),
        cambio: document.getElementById('cambio').value,
        preco: document.getElementById('preco').value.trim(),
        status: document.getElementById('status').value,
        observacoes: document.getElementById('observacoes').value.trim(),
        fotoBase64: imagemBase64
      };

      const res = await fetch(CONFIG.API_URL, {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      const resultado = await res.json();

      if (resultado.sucesso) {
        feedback.textContent = 'Veículo publicado com sucesso no estoque!';
        form.reset();
      } else {
        feedback.textContent = `Erro: ${resultado.erro || 'Não foi possível salvar.'}`;
      }
    } catch (err) {
      feedback.textContent = 'Falha na comunicação com o Google Apps Script. Verifique a URL e permissões.';
    } finally {
      btn.disabled = false;
    }
  });
}

// Redimensiona e converte para WebP no cliente antes de subir ao Drive
function comprimirImagemWebP(file, maxWidth, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/webp', quality));
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
