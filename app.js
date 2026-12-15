const CHAVE = "minhaFarmacinha_v1";
const $ = id => document.getElementById(id);
const form = $("formRemedio");
const lista = $("lista");
const toastEl = $("aviso-toast");
let editId = null;
let toastTimer;

function migrar(registro) {
  if (!Array.isArray(registro.doses)) {
    registro.doses = registro.ultimaDose ? [registro.ultimaDose] : [];
  }
  delete registro.ultimaDose;
  return registro;
}

function carregar() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE));
    return Array.isArray(dados) ? dados.map(migrar) : [];
  } catch (erro) {
    return [];
  }
}

let remedios = carregar();

function aviso(mensagem) {
  if (!toastEl) return;
  toastEl.textContent = mensagem;
  toastEl.classList.add("visivel");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("visivel"), 2600);
}

function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(remedios));
  } catch (erro) {
    aviso("Não foi possível salvar neste navegador. Exporte uma cópia.");
  }
  renderizar();
}

const HORA = 3600000;
const DIA = 86400000;

function dataLocal(valor) {
  return new Date(valor).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function ultimaDose(remedio) {
  return remedio.doses.length ? remedio.doses[remedio.doses.length - 1] : "";
}

function proximaDose(remedio) {
  const ultima = ultimaDose(remedio);
  return ultima
    ? new Date(new Date(ultima).getTime() + Number(remedio.intervalo) * HORA)
    : new Date(remedio.inicio);
}

function fimTratamento(remedio) {
  return remedio.duracao
    ? new Date(new Date(remedio.inicio).getTime() + Number(remedio.duracao) * DIA)
    : null;
}

function esc(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, caractere => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caractere]);
}

function renderizar() {
  if (!lista) return;
  if (!remedios.length) {
    lista.innerHTML = '<div class="lista-vazia">Nenhum medicamento cadastrado ainda. <a href="./index.html">Cadastre o primeiro medicamento</a>.</div>';
    return;
  }

  const agora = new Date();
  lista.innerHTML = remedios.map(remedio => {
    const proxima = proximaDose(remedio);
    const fim = fimTratamento(remedio);
    const encerrado = fim && agora > fim;
    const atrasado = !encerrado && proxima < agora;
    const tag = encerrado
      ? ["fim", "PRAZO FINALIZADO"]
      : atrasado
        ? ["atraso", "DOSE ATRASADA"]
        : ["", "EM ACOMPANHAMENTO"];
    const historico = remedio.doses.slice(-10).reverse()
      .map(dose => `<li>${dataLocal(dose)}</li>`)
      .join("");

    return `
      <article class="remedio${atrasado ? " atrasado" : ""}">
        <div class="remedio-topo">
          <div>
            <h3>${esc(remedio.nome)}</h3>
          </div>
          <span class="tag ${tag[0]}">${tag[1]}</span>
        </div>
        <h4 class="titulo-grupo">Informações do medicamento</h4>
        <div class="detalhes">
          <div class="detalhe"><small>Pessoa ou animal</small><strong>${remedio.paciente ? esc(remedio.paciente) : "Não informado"}</strong></div>
          <div class="detalhe"><small>Dose cadastrada</small><strong>${esc(remedio.dose)}</strong></div>
          <div class="detalhe"><small>Intervalo</small><strong>A cada ${esc(remedio.intervalo)} hrs</strong></div>
          ${fim ? `<div class="detalhe"><small>Tratamento até</small><strong>${dataLocal(fim)}</strong></div>` : ""}
          ${remedio.observacoes ? `<div class="detalhe"><small>Observações</small><strong>${esc(remedio.observacoes)}</strong></div>` : ""}
        </div>
        <h4 class="titulo-grupo">Acompanhamento de doses</h4>
        <div class="detalhes">
          <div class="detalhe"><small>${remedio.doses.length ? "Próxima dose prevista" : "Primeira dose"}</small><strong>${encerrado ? "—" : dataLocal(proxima)}</strong></div>
          <div class="detalhe"><small>Última dose registrada</small><strong>${remedio.doses.length ? dataLocal(ultimaDose(remedio)) : "Ainda não registrada"}</strong></div>
        </div>
        ${historico ? `<details><summary>Histórico de doses (${remedio.doses.length})</summary><ul>${historico}</ul></details>` : ""}
        <div class="acoes">
          <button class="secundario" data-a="dose" data-id="${esc(remedio.id)}">✓ Registrar dose tomada</button>
          <button class="secundario" data-a="editar" data-id="${esc(remedio.id)}">Editar</button>
          ${remedio.doses.length ? `<button class="secundario" data-a="desfazer" data-id="${esc(remedio.id)}">Desfazer última</button>` : ""}
          <button class="perigo" data-a="excluir" data-id="${esc(remedio.id)}">Excluir</button>
        </div>
      </article>
    `;
  }).join("");
}

function dataAgoraInput() {
  const data = new Date();
  data.setMinutes(data.getMinutes() - data.getTimezoneOffset());
  return data.toISOString().slice(0, 16);
}

function limparForm() {
  if (!form) return;
  form.reset();
  editId = null;
  $("inicio").value = dataAgoraInput();
  $("tituloForm").textContent = "Novo medicamento";
  $("btnSalvar").textContent = "＋ Salvar medicamento";
  $("btnCancelar").hidden = true;
  history.replaceState(null, "", location.pathname);
}

function editarMedicamento(registro) {
  editId = registro.id;
  $("nome").value = registro.nome;
  $("paciente").value = registro.paciente || "";
  $("dose").value = registro.dose;
  $("intervalo").value = registro.intervalo;
  $("inicio").value = registro.inicio;
  $("duracao").value = registro.duracao || "";
  $("observacoes").value = registro.observacoes || "";
  $("tituloForm").textContent = "Editar medicamento";
  $("btnSalvar").textContent = "Salvar alterações";
  $("btnCancelar").hidden = false;
  $("nome").focus();
}

if (form) form.addEventListener("submit", evento => {
  evento.preventDefault();
  const dados = {
    nome: $("nome").value.trim(),
    paciente: $("paciente").value.trim(),
    dose: $("dose").value.trim(),
    intervalo: Number($("intervalo").value),
    inicio: $("inicio").value,
    duracao: $("duracao").value,
    observacoes: $("observacoes").value.trim()
  };

  if (!dados.nome || !dados.dose || !dados.inicio ||
      !Number.isInteger(dados.intervalo) || dados.intervalo < 1 ||
      dados.intervalo > 720) {
    aviso("Confira os campos obrigatórios.");
    return;
  }

  if (editId) {
    const registro = remedios.find(item => item.id === editId);
    if (registro) Object.assign(registro, dados);
    aviso("Alterações salvas.");
  } else {
    const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random();
    remedios.unshift({ id, ...dados, doses: [] });
    aviso("Medicamento cadastrado!");
  }

  salvar();
  limparForm();
});

if ($("btnCancelar")) $("btnCancelar").addEventListener("click", limparForm);

if (lista) lista.addEventListener("click", evento => {
  const botao = evento.target.closest("button[data-a]");
  if (!botao) return;
  const registro = remedios.find(item => item.id === botao.dataset.id);
  if (!registro) return;
  const acao = botao.dataset.a;

  if (acao === "dose") {
    if (!confirm("Confirma que a dose foi realmente administrada agora?")) return;
    registro.doses.push(new Date().toISOString());
    salvar();
  } else if (acao === "desfazer") {
    if (!confirm("Remover o último registro de dose?")) return;
    registro.doses.pop();
    salvar();
  } else if (acao === "excluir") {
    if (!confirm("Deseja excluir este cadastro e o histórico dele?")) return;
    remedios = remedios.filter(item => item.id !== registro.id);
    salvar();
  } else if (acao === "editar") {
    window.location.href = `./index.html?editar=${encodeURIComponent(registro.id)}`;
  }
});

if ($("btnExportar")) $("btnExportar").addEventListener("click", () => {
  if (!remedios.length) {
    aviso("Não há cadastros para exportar.");
    return;
  }
  const blob = new Blob([JSON.stringify(remedios, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "farmacinha-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

if ($("btnImportar")) $("btnImportar").addEventListener("click", () => $("arquivoImportar").click());

if ($("arquivoImportar")) $("arquivoImportar").addEventListener("change", async evento => {
  const arquivo = evento.target.files[0];
  evento.target.value = "";
  if (!arquivo) return;

  try {
    const dados = JSON.parse(await arquivo.text());
    const valido = Array.isArray(dados) && dados.every(registro =>
      registro &&
      registro.id &&
      registro.nome &&
      registro.dose &&
      Number.isInteger(Number(registro.intervalo)) &&
      Number(registro.intervalo) >= 1 &&
      Number(registro.intervalo) <= 720 &&
      registro.inicio
    );
    if (!valido) throw new Error("Formato inválido");

    if (!confirm(`Importar ${dados.length} cadastro(s)? Os que tiverem o mesmo identificador serão substituídos.`)) return;
    dados.map(migrar).forEach(novo => {
      const indice = remedios.findIndex(item => item.id === novo.id);
      if (indice >= 0) remedios[indice] = novo;
      else remedios.push(novo);
    });
    salvar();
    aviso("Cópia importada.");
  } catch (erro) {
    aviso("Arquivo inválido. Use um backup exportado por este app.");
  }
});

if (form) {
  const idEdicao = new URLSearchParams(location.search).get("editar");
  const remedioEdicao = remedios.find(item => item.id === idEdicao);
  if (remedioEdicao) editarMedicamento(remedioEdicao);
  else limparForm();
}
renderizar();
if (lista) setInterval(renderizar, 60000);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
