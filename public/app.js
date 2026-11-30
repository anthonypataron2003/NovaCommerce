const $ = selector => document.querySelector(selector);
const view = $('#view');
let token = '';
let user = null;
let flags = {};
let cart = new Map();
let products = [];
let activePage = 'Catálogo';

const money = amount => new Intl.NumberFormat('es-EC', {
  style: 'currency',
  currency: 'USD'
}).format(amount / 100);

const esc = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[character]));

async function api(path, method = 'GET', data) {
  const response = await fetch('/api/' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token
    },
    ...(data ? {body: JSON.stringify(data)} : {})
  });
  if (!response.ok) throw Error((await response.json()).error);
  return response.json();
}

const notice = message => {
  $('#notice').textContent = message;
};

const safe = callback => async (...args) => {
  try {
    notice('');
    await callback(...args);
  } catch (error) {
    notice(error.message);
  }
};

function nav() {
  const pages = [
    ['Catálogo', catalog],
    ['Carrito', basket],
    ...(user
      ? [['Pedidos', orders], ['Salir', logout]]
      : [['Ingresar', () => auth(false)], ['Registro', () => auth(true)]]),
    ...(user?.role === 'admin'
      ? [
          ['Inventario', inventory],
          ['Clientes', customers],
          ...(flags.reports ? [['Reportes', reports], ['Alertas', alerts]] : [])
        ]
      : [])
  ];

  $('#nav').replaceChildren(...pages.map(([name, callback]) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.className = 'nav-link';
    if (name === activePage) button.classList.add('is-active');
    if (name === 'Registro' || name === 'Ingresar') button.classList.add('nav-primary');
    button.setAttribute('aria-current', name === activePage ? 'page' : 'false');
    button.onclick = safe(async () => {
      activePage = name;
      nav();
      await callback();
    });
    return button;
  }));
}

function productIcon(product) {
  const name = product.name.toLowerCase();
  if (name.includes('audífono') || name.includes('auricular')) return '🎧';
  if (name.includes('teclado')) return '⌨️';
  if (name.includes('mouse')) return '🖱️';
  if (name.includes('mochila')) return '🎒';
  if (name.includes('lámpara')) return '💡';
  if (name.includes('botella')) return '🧴';
  if (product.category === 'Tecnología') return '🎧';
  if (product.category === 'Hogar') return '✨';
  return '🎁';
}

function categoryClass(category) {
  const value = category.toLowerCase();
  if (value.includes('tecnología')) return 'tech';
  if (value.includes('hogar')) return 'home';
  if (value.includes('accesorio')) return 'accessories';
  return 'default';
}

async function catalog() {
  products = await api('products');
  let selectedCategory = 'Todos';

  view.innerHTML = `
    <div class="section-heading">
      <div>
        <span class="section-kicker">ENCUENTRA TU PRÓXIMO FAVORITO</span>
        <h2>Explora el catálogo</h2>
        <p>Una selección pensada para acompañar cada momento.</p>
      </div>
      <span class="result-count" id="result-count"></span>
    </div>
    <div class="catalog-toolbar">
      <label class="search-box">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" stroke-width="1.7"/>
          <path d="m16 16 4.2 4.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
        </svg>
        <input id="search" type="search" placeholder="¿Qué estás buscando?" aria-label="Buscar productos">
      </label>
      <label>
        <span class="visually-hidden">Ordenar productos</span>
        <select id="sort-products" class="sort-select" aria-label="Ordenar productos">
          <option value="featured">Orden recomendado</option>
          <option value="price-low">Precio: menor a mayor</option>
          <option value="price-high">Precio: mayor a menor</option>
          <option value="name">Nombre: A a Z</option>
        </select>
      </label>
    </div>
    <div id="category-tabs" class="category-tabs" aria-label="Filtrar por categoría"></div>
    <div class="product-grid" id="cards"></div>`;

  const categories = ['Todos', ...new Set(products.map(product => product.category))];
  const tabs = $('#category-tabs');
  tabs.innerHTML = categories.map(category => `
    <button class="category-tab${category === selectedCategory ? ' is-active' : ''}"
      type="button" data-category="${esc(category)}">${esc(category)}</button>`).join('');

  function render() {
    const query = $('#search').value.trim().toLocaleLowerCase('es');
    const sort = $('#sort-products').value;
    let filtered = products.filter(product => {
      const matchesQuery = (product.name + ' ' + product.category)
        .toLocaleLowerCase('es')
        .includes(query);
      return matchesQuery && (selectedCategory === 'Todos' || product.category === selectedCategory);
    });

    if (sort === 'price-low') filtered = filtered.slice().sort((a, b) => a.price - b.price);
    if (sort === 'price-high') filtered = filtered.slice().sort((a, b) => b.price - a.price);
    if (sort === 'name') filtered = filtered.slice().sort((a, b) => a.name.localeCompare(b.name, 'es'));

    $('#result-count').textContent = `${filtered.length} ${filtered.length === 1 ? 'producto' : 'productos'}`;
    $('#cards').innerHTML = filtered.length
      ? filtered.map(product => `
          <article class="product-card">
            <div class="product-art product-art--${categoryClass(product.category)}">
              <span class="product-art__shine" aria-hidden="true">✦</span>
              <span class="product-art__icon" role="img" aria-label="${esc(product.category)}">${productIcon(product)}</span>
            </div>
            <div class="product-details">
              <p class="product-category">${esc(product.category)}</p>
              <h3 class="product-name">${esc(product.name)}</h3>
              <div class="product-meta">
                <span class="price">${money(product.price)}</span>
                <span class="stock-note${product.stock > 0 && product.stock <= 5 ? ' is-low' : ''}">
                  ${product.stock === 0 ? 'Agotado' : `${product.stock} disponibles`}
                </span>
              </div>
              <button class="button button--full" type="button" data-add="${product.id}" ${product.stock === 0 ? 'disabled' : ''}>
                <span aria-hidden="true">＋</span> Añadir al carrito
              </button>
            </div>
          </article>`).join('')
      : '<div class="empty-results">No encontramos productos con esos filtros. Prueba otra búsqueda.</div>';

    document.querySelectorAll('[data-add]').forEach(button => {
      button.onclick = () => {
        const id = Number(button.dataset.add);
        const product = products.find(item => item.id === id);
        const quantity = cart.get(id) || 0;
        if (quantity >= product.stock) return notice('No hay más stock disponible para este producto.');
        cart.set(id, quantity + 1);
        notice(`${product.name} se añadió al carrito.`);
      };
    });
  }

  tabs.onclick = event => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    selectedCategory = button.dataset.category;
    tabs.querySelectorAll('[data-category]').forEach(tab => {
      const isActive = tab === button;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-pressed', String(isActive));
    });
    render();
  };
  $('#search').oninput = render;
  $('#sort-products').onchange = render;
  render();
}

async function basket() {
  products = await api('products');
  const rows = [...cart]
    .map(([id, quantity]) => [products.find(product => product.id === id), quantity])
    .filter(([product]) => product);
  const subtotal = rows.reduce((sum, [product, quantity]) => sum + product.price * quantity, 0);

  view.innerHTML = `
    <div class="page-heading">
      <div>
        <span class="section-kicker">TU SELECCIÓN</span>
        <h2 class="page-title">Tu carrito</h2>
        <p class="page-subtitle">${rows.length ? 'Revisa tus productos antes de confirmar.' : 'Tus favoritos estarán aquí cuando los encuentres.'}</p>
      </div>
      ${rows.length ? `<span class="result-count">${rows.length} ${rows.length === 1 ? 'artículo' : 'artículos'}</span>` : ''}
    </div>
    ${rows.length ? `
      <div class="cart-layout">
        <div class="cart-list">
          ${rows.map(([product, quantity]) => `
            <article class="cart-row">
              <div class="cart-thumb" aria-hidden="true">${productIcon(product)}</div>
              <div class="cart-row-info">
                <strong>${esc(product.name)}</strong>
                <span>${esc(product.category)} · ${quantity} × ${money(product.price)}</span>
              </div>
              <div class="cart-row-total">
                <strong>${money(product.price * quantity)}</strong>
                <button class="text-button" type="button" data-remove="${product.id}">Quitar</button>
              </div>
            </article>`).join('')}
        </div>
        <aside class="panel summary-panel">
          <h3>Resumen del pedido</h3>
          <div class="summary-line"><span>Subtotal</span><strong>${money(subtotal)}</strong></div>
          <div class="summary-line"><span>Envío</span><strong>Se coordina al entregar</strong></div>
          ${flags.coupons ? '<label class="field coupon-field"><span>Cupón de descuento</span><input id="coupon" class="form-control" placeholder="Ingresa tu cupón"></label><div class="summary-line" id="discount-line" hidden><span>Descuento NOVA10</span><strong id="discount-amount"></strong></div>' : ''}
          <div class="summary-line summary-line--total"><span>Total</span><strong id="order-total">${money(subtotal)}</strong></div>
          <button class="button button--full" id="checkout" type="button">Continuar con el pedido <span aria-hidden="true">→</span></button>
          <p class="security-note"><span aria-hidden="true">◇</span> Pago simulado · Compra segura</p>
        </aside>
      </div>` : `
      <div class="empty-state">
        <div class="empty-state__icon" aria-hidden="true">♡</div>
        <h3>Tu carrito está esperando</h3>
        <p>Descubre algo que te encante y aparecerá aquí.</p>
        <button class="button" id="back-to-catalog" type="button">Explorar el catálogo</button>
      </div>`}`;

  document.querySelectorAll('[data-remove]').forEach(button => {
    button.onclick = safe(async () => {
      cart.delete(Number(button.dataset.remove));
      await basket();
    });
  });
  $('#back-to-catalog')?.addEventListener('click', safe(async () => {
    activePage = 'Catálogo';
    nav();
    await catalog();
  }));
  $('#checkout')?.addEventListener('click', safe(async () => {
    if (!user) return auth(false);
    const result = await api('orders', 'POST', {
      items: rows.map(([product, quantity]) => ({id: product.id, quantity})),
      coupon: $('#coupon')?.value || ''
    });
    cart.clear();
    notice(`Pedido #${result.id} confirmado: ${money(result.total)}`);
    activePage = 'Pedidos';
    nav();
    await orders();
  }));

  $('#coupon')?.addEventListener('input', event => {
    const discountLine = $('#discount-line');
    const hasDiscount = event.target.value.trim() === 'NOVA10';
    const discountedAmount = Math.round(subtotal * 0.9);
    discountLine.hidden = !hasDiscount;
    $('#discount-amount').textContent = `−${money(subtotal - discountedAmount)}`;
    $('#order-total').textContent = money(hasDiscount ? discountedAmount : subtotal);
  });
}

function auth(register) {
  view.innerHTML = `
    <div class="page-heading">
      <div>
        <span class="section-kicker">${register ? 'ÚNETE A NOVACOMMERCE' : 'QUÉ BUENO TENERTE DE VUELTA'}</span>
        <h2 class="page-title">${register ? 'Crea tu cuenta' : 'Inicia sesión'}</h2>
        <p class="page-subtitle">${register ? 'Regístrate y empieza a descubrir tus próximos favoritos.' : 'Ingresa a tu cuenta para continuar con tu compra.'}</p>
      </div>
    </div>
    <div class="auth-layout">
      <aside class="auth-aside">
        <span class="auth-aside-mark" aria-hidden="true">✦</span>
        <h3>Un lugar para encontrar eso que te encanta.</h3>
        <p>Explora nuestra selección, guarda tus favoritos y sigue tus pedidos desde un solo lugar.</p>
      </aside>
      <div class="auth-form-wrap">
        <h2>${register ? 'Empieza aquí' : 'Bienvenido de nuevo'}</h2>
        <p>${register ? 'Solo necesitas un correo y una contraseña.' : 'Ingresa tus datos para acceder a tu cuenta.'}</p>
        <form id="auth" class="form-stack">
          <div class="field">
            <label for="auth-email">Correo electrónico</label>
            <input id="auth-email" name="email" type="email" autocomplete="email" required placeholder="tu@correo.com">
          </div>
          <div class="field">
            <label for="auth-password">Contraseña</label>
            <input id="auth-password" name="password" type="password" minlength="8" autocomplete="${register ? 'new-password' : 'current-password'}" required placeholder="Mínimo 8 caracteres">
          </div>
          ${register ? '<p class="form-hint">Usa al menos 8 caracteres para proteger tu cuenta.</p>' : ''}
          <button class="button button--full" type="submit">${register ? 'Crear cuenta' : 'Ingresar'} <span aria-hidden="true">→</span></button>
        </form>
        <p class="auth-switch">
          ${register ? '¿Ya tienes una cuenta?' : '¿Todavía no tienes cuenta?'}
          <button id="switch-auth" type="button">${register ? 'Inicia sesión' : 'Regístrate'}</button>
        </p>
      </div>
    </div>`;

  $('#switch-auth').onclick = () => auth(!register);
  $('#auth').onsubmit = safe(async event => {
    event.preventDefault();
    const credentials = Object.fromEntries(new FormData(event.target));
    if (register) {
      await api('register', 'POST', credentials);
      notice('Tu cuenta está lista. Ahora puedes iniciar sesión.');
      return auth(false);
    }
    const result = await api('login', 'POST', credentials);
    token = result.token;
    user = result.user;
    activePage = 'Catálogo';
    nav();
    await catalog();
  });
}

async function logout() {
  await api('logout', 'POST');
  token = '';
  user = null;
  cart.clear();
  activePage = 'Catálogo';
  nav();
  await catalog();
}

async function orders() {
  const rows = await api('orders');
  view.innerHTML = `
    <div class="page-heading">
      <div>
        <span class="section-kicker">TODO EN UN SOLO LUGAR</span>
        <h2 class="page-title">Tus pedidos</h2>
        <p class="page-subtitle">${user.role === 'admin' ? 'Consulta y actualiza el estado de cada pedido.' : 'Consulta los detalles y el estado de tus compras.'}</p>
      </div>
    </div>
    ${rows.length ? rows.map(order => `
      <article class="panel order-card">
        <div class="order-topline">
          <div>
            <h3 class="order-id">Pedido #${order.id}${order.email ? ` · ${esc(order.email)}` : ''}</h3>
            <p class="order-date">${esc(order.created.slice(0, 10))}</p>
          </div>
          ${user.role === 'admin'
            ? `<label><span class="visually-hidden">Estado del pedido ${order.id}</span><select class="order-status-select" data-order="${order.id}">${['Pendiente', 'Enviado', 'Entregado'].map(status => `<option ${status === order.status ? 'selected' : ''}>${status}</option>`).join('')}</select></label>`
            : `<span class="status-pill status--${order.status.toLowerCase()}">${esc(order.status)}</span>`}
        </div>
        <div class="order-items">${order.items.map(item => `
          <div class="order-item"><span>${esc(item.name)} × ${item.quantity}</span><span>${money(item.price * item.quantity)}</span></div>`).join('')}
        </div>
        <div class="order-bottom"><span class="order-total">Total <strong>${money(order.total)}</strong></span></div>
      </article>`).join('') : `
      <div class="empty-state">
        <div class="empty-state__icon" aria-hidden="true">▤</div>
        <h3>Aún no tienes pedidos</h3>
        <p>Cuando hagas tu primera compra, podrás seguirla desde aquí.</p>
        <button class="button" id="browse-products" type="button">Ver catálogo</button>
      </div>`}`;

  $('#browse-products')?.addEventListener('click', async () => {
    activePage = 'Catálogo';
    nav();
    await catalog();
  });
  document.querySelectorAll('[data-order]').forEach(select => {
    select.onchange = safe(async () => {
      await api('orders/' + select.dataset.order, 'PUT', {status: select.value});
      await orders();
    });
  });
}

async function inventory() {
  const rows = await api('products');
  view.innerHTML = `
    <div class="page-heading">
      <div>
        <span class="section-kicker">PANEL DE ADMINISTRACIÓN</span>
        <h2 class="page-title">Inventario</h2>
        <p class="page-subtitle">Mantén tu catálogo actualizado y controla las existencias.</p>
      </div>
      <span class="result-count">${rows.length} productos</span>
    </div>
    <section class="panel form-panel">
      <h3 id="product-form-title">Añadir un producto</h3>
      <form id="product" class="product-form">
        <label class="field"><span>Nombre</span><input name="name" required placeholder="Nombre del producto"></label>
        <label class="field"><span>Categoría</span><input name="category" required placeholder="Ej. Tecnología"></label>
        <label class="field"><span>Precio (centavos)</span><input name="price" type="number" min="1" required placeholder="3999"></label>
        <label class="field"><span>Unidades</span><input name="stock" type="number" min="0" required placeholder="10"></label>
        <button class="button" id="save-product" type="submit">Guardar producto</button>
      </form>
    </section>
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Existencias</th><th>Acciones</th></tr></thead>
        <tbody>${rows.length ? rows.map(product => `
          <tr>
            <td><span class="table-product">${esc(product.name)}</span></td>
            <td>${esc(product.category)}</td>
            <td>${money(product.price)}</td>
            <td>${product.stock}</td>
            <td><div class="table-actions">
              <button class="table-button" type="button" data-edit="${product.id}">Editar</button>
              <button class="table-button table-button--danger" type="button" data-delete="${product.id}">Eliminar</button>
            </div></td>
          </tr>`).join('') : '<tr><td colspan="5">No hay productos para mostrar.</td></tr>'}</tbody>
      </table>
    </div>`;

  let editingId = null;
  const form = $('#product');
  form.onsubmit = safe(async event => {
    event.preventDefault();
    const product = Object.fromEntries(new FormData(form));
    product.price = Number(product.price);
    product.stock = Number(product.stock);
    await api('products' + (editingId ? '/' + editingId : ''), editingId ? 'PUT' : 'POST', product);
    await inventory();
  });
  document.querySelectorAll('[data-edit]').forEach(button => {
    button.onclick = () => {
      editingId = Number(button.dataset.edit);
      const product = rows.find(item => item.id === editingId);
      for (const key of ['name', 'category', 'price', 'stock']) form.elements[key].value = product[key];
      $('#product-form-title').textContent = 'Editar producto';
      $('#save-product').textContent = 'Guardar cambios';
      form.elements.name.focus();
    };
  });
  document.querySelectorAll('[data-delete]').forEach(button => {
    button.onclick = safe(async () => {
      if (!confirm('¿Eliminar este producto del catálogo?')) return;
      await api('products/' + button.dataset.delete, 'DELETE');
      await inventory();
    });
  });
}

async function customers() {
  const rows = await api('customers');
  view.innerHTML = `
    <div class="page-heading">
      <div>
        <span class="section-kicker">COMUNIDAD NOVACOMMERCE</span>
        <h2 class="page-title">Clientes</h2>
        <p class="page-subtitle">Personas registradas en tu tienda.</p>
      </div>
      <span class="result-count">${rows.length} ${rows.length === 1 ? 'cliente' : 'clientes'}</span>
    </div>
    ${rows.length ? rows.map(customer => `
      <article class="panel customer-card">
        <span class="avatar" aria-hidden="true">${esc(customer.email.charAt(0).toUpperCase())}</span>
        <div class="customer-info"><strong>${esc(customer.email)}</strong><span>Cliente · Cuenta #${customer.id}</span></div>
      </article>`).join('') : `
      <div class="empty-state">
        <div class="empty-state__icon" aria-hidden="true">♡</div>
        <h3>Tu comunidad está creciendo</h3>
        <p>Los nuevos clientes aparecerán aquí al registrarse.</p>
      </div>`}`;
}

async function reports() {
  const report = await api('reports');
  view.innerHTML = `
    <div class="page-heading">
      <div>
        <span class="section-kicker">RESUMEN DE TU TIENDA</span>
        <h2 class="page-title">Reportes</h2>
        <p class="page-subtitle">Una vista general de la actividad de ventas.</p>
      </div>
    </div>
    <div class="stats-grid">
      <article class="stat-card"><span class="stat-symbol" aria-hidden="true">▤</span><span class="stat-label">Pedidos recibidos</span><p class="stat-value">${report.orders}</p></article>
      <article class="stat-card stat-card--mint"><span class="stat-symbol" aria-hidden="true">↗</span><span class="stat-label">Total de pedidos</span><p class="stat-value">${money(report.revenue)}</p></article>
    </div>
    <div class="panel report-actions">
      <p>Descarga un resumen de tus ventas en formato CSV.</p>
      <button class="button" id="export" type="button"><span aria-hidden="true">↓</span> Exportar reporte</button>
    </div>`;

  $('#export').onclick = safe(async () => {
    const response = await fetch('/api/export', {headers: {Authorization: 'Bearer ' + token}});
    if (!response.ok) throw Error('No se pudo exportar el reporte.');
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ventas.csv';
    link.click();
    URL.revokeObjectURL(url);
  });
}

async function alerts() {
  const rows = await api('alerts');
  view.innerHTML = `
    <div class="page-heading">
      <div>
        <span class="section-kicker">CONTROL DE EXISTENCIAS</span>
        <h2 class="page-title">Alertas de inventario</h2>
        <p class="page-subtitle">Productos con cinco unidades o menos en stock.</p>
      </div>
      <span class="result-count">${rows.length} ${rows.length === 1 ? 'alerta' : 'alertas'}</span>
    </div>
    ${rows.length ? rows.map(product => `
      <article class="panel alert-card">
        <span class="avatar" aria-hidden="true">${productIcon(product)}</span>
        <div class="alert-info"><strong>${esc(product.name)}</strong><span>${esc(product.category)}</span></div>
        <span class="alert-stock">${product.stock === 0 ? 'Agotado' : `${product.stock} unidades`}</span>
      </article>`).join('') : `
      <div class="empty-state">
        <div class="empty-state__icon" aria-hidden="true">✓</div>
        <h3>Todo en orden</h3>
        <p>No hay productos con existencias bajas.</p>
      </div>`}`;
}

safe(async () => {
  flags = await api('config');
  $('#variant').textContent = flags.variant.toUpperCase();
  nav();
  await catalog();
})();
