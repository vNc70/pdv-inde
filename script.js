// PDV Simples - script.js
// Dados persistidos com localStorage
// Estrutura básica: products[], people[]

// ------- Utils -------
const $ = sel => document.querySelector(sel);
const fmtBR = v => {
  // Formata número para R$ X,XX
  return "R$ " + Number(v).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
};
const nowTime = () => {
  const d = new Date();
  return d.toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'});
};

const STORAGE_KEY = "pdv_simples_v1";

// ------- Estado inicial padrão -------
const defaultProducts = [
  { id: 'p-cerveja', name: 'Cerveja', price: 10.00 },
  { id: 'p-refri',   name: 'Refri',   price: 5.00 },
  { id: 'p-agua',    name: 'Água',    price: 3.00 },
  { id: 'p-salg',    name: 'Salgadinho', price: 6.00 }
];

// Carrega do storage ou cria novo estado
function loadState(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(!raw) {
    const init = { products: defaultProducts.slice(), people: [], selectedPersonId: null };
    saveState(init);
    return init;
  }
  try {
    return JSON.parse(raw);
  } catch(e) {
    console.error("Erro lendo storage, resetando", e);
    const init = { products: defaultProducts.slice(), people: [], selectedPersonId: null };
    saveState(init);
    return init;
  }
}

function saveState(state){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ------- App State -------
let state = loadState();

// ------- DOM refs -------
const peopleList = $('#peopleList');
const personNameInput = $('#personName');
const btnAddPerson = $('#btnAddPerson');
const productButtons = $('#productButtons');
const selectedPersonName = $('#selectedPersonName');
const itemsTableBody = $('#itemsTable tbody');
const personTotalEl = $('#personTotal');
const summaryTotalEl = $('#summaryTotal');
const btnAddProduct = $('#btnAddProduct');
const newProductName = $('#newProductName');
const newProductPrice = $('#newProductPrice');
const btnReset = $('#btnReset');
const btnExport = $('#btnExport');
const btnImport = $('#btnImport');
const importExportArea = $('#importExportArea');
const btnClearPerson = $('#btnClearPerson');
const btnDeletePerson = $('#btnDeletePerson');

// ------- Helpers -------
function findPerson(id){ return state.people.find(p => p.id === id); }
function calcPersonTotal(person){
  return person.items.reduce((s,it) => s + Number(it.price), 0);
}
function calcTotalAll(){
  return state.people.reduce((s,p) => s + calcPersonTotal(p), 0);
}
function persist(){ saveState(state); render(); }

// ------- Render -------
function renderPeople(){
  peopleList.innerHTML = '';
  state.people.forEach(p => {
    const li = document.createElement('li');
    li.dataset.id = p.id;

    const left = document.createElement('div');
    left.style.display = 'flex';
    left.style.flexDirection = 'column';
    const nameSpan = document.createElement('span');
    nameSpan.className = 'person-name';
    nameSpan.textContent = p.name;
    const balSpan = document.createElement('span');
    balSpan.className = 'person-balance';
    balSpan.textContent = fmtBR(calcPersonTotal(p));

    left.appendChild(nameSpan);
    left.appendChild(balSpan);

    const right = document.createElement('div');
    right.style.display = 'flex';
    right.style.gap = '8px';
    const selectBtn = document.createElement('button');
    selectBtn.textContent = (state.selectedPersonId === p.id) ? 'Selecionado' : 'Selecionar';
    selectBtn.className = (state.selectedPersonId === p.id) ? 'small-button' : '';
    selectBtn.onclick = () => {
      state.selectedPersonId = p.id;
      persist();
    };

    const quickAdd = document.createElement('button');
    quickAdd.textContent = '+1 (R$)';
    quickAdd.onclick = () => {
      // adiciona 1 cerveja por atalho (padrão)
      addItemToPerson(p.id, { name: 'Item', price: 0.00 });
    };

    right.appendChild(selectBtn);
    li.appendChild(left);
    li.appendChild(right);
    peopleList.appendChild(li);
  });
}

function renderProducts(){
  productButtons.innerHTML = '';
  state.products.forEach(prod => {
    const btn = document.createElement('button');
    btn.textContent = `${prod.name} — ${fmtBR(prod.price)}`;
    btn.onclick = () => {
      if(!state.selectedPersonId) {
        alert('Selecione uma pessoa primeiro (clique em "Selecionar").');
        return;
      }
      addItemToPerson(state.selectedPersonId, { productId: prod.id, name: prod.name, price: Number(prod.price) });
    };
    productButtons.appendChild(btn);
  });
}

function renderComanda(){
  const p = state.selectedPersonId ? findPerson(state.selectedPersonId) : null;
  selectedPersonName.textContent = p ? p.name : 'Nenhum selecionado';
  itemsTableBody.innerHTML = '';
  if(!p){
    personTotalEl.textContent = fmtBR(0);
    return;
  }

  p.items.forEach((it, idx) => {
    const tr = document.createElement('tr');
    const tdName = document.createElement('td'); tdName.textContent = it.name;
    const tdPrice = document.createElement('td'); tdPrice.textContent = fmtBR(it.price);
    const tdTime = document.createElement('td'); tdTime.textContent = it.time || '';
    const tdAct = document.createElement('td');
    const del = document.createElement('button');
    del.textContent = 'Remover';
    del.className = 'danger';
    del.onclick = () => {
      if(confirm('Remover este item?')) {
        p.items.splice(idx,1);
        persist();
      }
    };
    tdAct.appendChild(del);

    tr.appendChild(tdName);
    tr.appendChild(tdPrice);
    tr.appendChild(tdTime);
    tr.appendChild(tdAct);
    itemsTableBody.appendChild(tr);
  });

  personTotalEl.textContent = fmtBR(calcPersonTotal(p));
}

function renderSummary(){
  summaryTotalEl.textContent = fmtBR(calcTotalAll());
}

function render(){
  renderPeople();
  renderProducts();
  renderComanda();
  renderSummary();
}

// ------- Actions -------
function addPerson(name){
  name = (name || '').trim();
  if(!name) { alert('Digite um nome.'); return; }
  const id = 'u-' + Date.now();
  state.people.push({ id, name, items: [] });
  state.selectedPersonId = id;
  persist();
}

function deletePerson(id){
  const idx = state.people.findIndex(p => p.id === id);
  if(idx >= 0) {
    state.people.splice(idx,1);
    if(state.selectedPersonId === id) state.selectedPersonId = null;
    persist();
  }
}

function addItemToPerson(personId, item){
  const p = findPerson(personId);
  if(!p) return;
  const entry = {
    id: 'i-' + Date.now() + '-' + Math.floor(Math.random()*1000),
    productId: item.productId || null,
    name: item.name || 'Item',
    price: Number(item.price || 0),
    time: nowTime()
  };
  p.items.push(entry);
  persist();
}

function clearPersonItems(personId){
  const p = findPerson(personId);
  if(!p) return;
  if(confirm(`Limpar todos os itens de ${p.name}?`)){
    p.items = [];
    persist();
  }
}

// Produtos
function addOrUpdateProduct(name, price){
  name = (name||'').trim();
  price = Number(price);
  if(!name || isNaN(price) || price < 0) { alert('Nome inválido ou preço inválido.'); return; }
  // se já existir com mesmo nome, atualiza
  const existing = state.products.find(p => p.name.toLowerCase() === name.toLowerCase());
  if(existing){
    existing.price = price;
  } else {
    const id = 'p-' + Date.now();
    state.products.push({ id, name, price });
  }
  persist();
}

// Export/Import
function exportJSON(){
  const raw = JSON.stringify(state, null, 2);
  importExportArea.value = raw;
  alert('JSON gerado na área de texto abaixo. Copie para salvar externamente se desejar.');
}

function importJSONFromArea(){
  const txt = importExportArea.value.trim();
  if(!txt) { alert('Cole um JSON válido na área de texto'); return; }
  try {
    const parsed = JSON.parse(txt);
    // validações mínimas
    if(!parsed.products || !parsed.people) throw new Error('Formato inválido');
    state = parsed;
    // garantir key exist
    if(typeof state.selectedPersonId === 'undefined') state.selectedPersonId = null;
    persist();
    alert('Importado com sucesso!');
  } catch(e) {
    alert('Erro ao importar JSON: ' + e.message);
  }
}

// Reset
function resetAll(){
  if(!confirm('Zerar tudo? Isso apagará produtos e pessoas salvas localmente.')) return;
  state = { products: defaultProducts.slice(), people: [], selectedPersonId: null };
  persist();
  alert('Dados zerados.');
}
// Exportar para TXT (versão robusta que detecta vários formatos)
window.exportarParaTXT = function() {
  try {
    const raw = localStorage.getItem('pdv_simples_v1') || localStorage.getItem('pdvData') || localStorage.getItem('pdv_simples') || localStorage.getItem('pdv');
    if(!raw) {
      alert('Nenhum dado encontrado no localStorage comumente usado. Verifique a chave.');
      console.warn('localStorage keys:', Object.keys(localStorage));
      return;
    }

    const parsed = JSON.parse(raw);

    // Tentar localizar os registros de pessoas/itens em várias formas
    // 1) formato que eu forneci antes: { products: [...], people: [{ id, name, items: [...] }, ...], selectedPersonId: ... }
    // 2) formato com registros por nome: { registros: { "Joao": [{nome, preco}, ...], ... } }
    // 3) formato simples: { "Joao": [{nome, preco}, ...], ... }
    let records = null;

    if(parsed && Array.isArray(parsed.people)) {
      // converte para um mapping { nome: [items] }
      records = {};
      parsed.people.forEach(p => {
        const name = p.name || p.nome || ('user-' + (p.id||Math.random()));
        records[name] = Array.isArray(p.items) ? p.items.map(it => {
          // padroniza campos
          return {
            nome: it.name || it.nome || 'Item',
            preco: Number(it.price ?? it.preco ?? 0)
          };
        }) : [];
      });
    } else if(parsed && parsed.registros && typeof parsed.registros === 'object') {
      records = parsed.registros;
    } else if(parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      // possivelmente já é um mapeamento nome -> array de itens
      const maybe = parsed;
      // fazer uma checagem: cada propriedade é array com objetos contendo preco/nome?
      const keys = Object.keys(maybe);
      const looksLikeMap = keys.length > 0 && keys.every(k => Array.isArray(maybe[k]));
      if(looksLikeMap) {
        records = maybe;
      }
    }

    if(!records) {
      alert('Formato de dados não reconhecido. Abra o console e cole aqui o conteúdo de localStorage para eu ajudar.');
      console.log('parsed localStorage:', parsed);
      return;
    }

    // Monta texto
    let texto = "=== Registro de Consumo ===\n\n";
    const pessoas = Object.keys(records);
    if(pessoas.length === 0) texto += "(Nenhuma pessoa registrada)\n";

    pessoas.forEach(nome => {
      texto += `${nome}:\n`;
      const itens = Array.isArray(records[nome]) ? records[nome] : [];
      let total = 0;
      itens.forEach(it => {
        const itemNome = it.nome ?? it.name ?? 'Item';
        const itemPreco = Number(it.preco ?? it.price ?? 0) || 0;
        texto += `  - ${itemNome}: R$ ${itemPreco.toFixed(2)}\n`;
        total += itemPreco;
      });
      texto += `  Total: R$ ${total.toFixed(2)}\n\n`;
    });

    // Forçar download
    const blob = new Blob([texto], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'registro_pdv.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  } catch (err) {
    console.error('Erro em exportarParaTXT:', err);
    alert('Erro ao exportar (veja console para detalhes).');
  }
};



// ------- Eventos DOM -------
btnAddPerson.onclick = () => { addPerson(personNameInput.value); personNameInput.value = ''; };
btnAddProduct.onclick = () => {
  addOrUpdateProduct(newProductName.value, newProductPrice.value);
  newProductName.value = ''; newProductPrice.value = '';
};
btnReset.onclick = resetAll;
btnExport.onclick = exportJSON;
btnImport.onclick = importJSONFromArea;
btnClearPerson.onclick = () => {
  if(!state.selectedPersonId){ alert('Selecione uma pessoa.'); return; }
  clearPersonItems(state.selectedPersonId);
};
btnDeletePerson.onclick = () => {
  if(!state.selectedPersonId){ alert('Selecione uma pessoa.'); return; }
  const p = findPerson(state.selectedPersonId);
  if(!p) return;
  if(confirm('Remover pessoa ' + p.name + '? (itens também serão removidos)')) {
    deletePerson(p.id);
  }
};





// Inicializa render
render();
