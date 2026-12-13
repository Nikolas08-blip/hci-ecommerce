// --- 1. STATE MANAGEMENT ---
let cart = JSON.parse(localStorage.getItem('kicks-cart')) || [];
let currentUser = JSON.parse(localStorage.getItem('kicks-user')) || null;
const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    if (!currentUser && currentPage !== 'login.html') {
        window.location.replace('login.html');
    }
let users = JSON.parse(localStorage.getItem('kicks-users')) || [];
let orders = JSON.parse(localStorage.getItem('kicks-orders')) || [];
let currentCategory = 'all';

const FALLBACK_IMG = "https://placehold.co/600x600/f4f4f4/333333?text=KICKS+Sneaker";

function handleImgError(img) {
    const src = img.src;
    if (src.endsWith('.jpg')) {
        img.src = src.replace('.jpg', '.avif');
    } else if (src.endsWith('.avif')) {
        img.src = src.replace('.avif', '.webp');
    } else if (src.endsWith('.webp')) {
        img.src = src.replace('.webp', '.png');
    } else {
        img.onerror = null;
        img.src = FALLBACK_IMG;
    }
}

// --- 2. NAVIGATION & MENU ---
function toggleMenu() {
    const nav = document.getElementById('nav-links');
    if (nav) nav.classList.toggle('active');
}

// --- 3. AUTHENTICATION FUNCTIONS ---
function register(name, email, pass) {
    if (users.find(u => u.email === email)) {
        showToast("Email already registered!");
        return false;
    }
    const newUser = { name, email, pass };
    users.push(newUser);
    localStorage.setItem('kicks-users', JSON.stringify(users));
    login(email, pass);
    return true;
}

function login(email, pass) {
    const user = users.find(u => u.email === email && u.pass === pass);
    if (user) {
        currentUser = user;
        localStorage.setItem('kicks-user', JSON.stringify(user));
        showToast(`Welcome back, ${user.name}!`);
        setTimeout(() => window.location.href = 'index.html', 1000);
        return true;
    } else {
        showToast("Invalid email or password");
        return false;
    }
}

function resetPassword(email, newPass) {
    const userIndex = users.findIndex(u => u.email === email);
    if (userIndex === -1) {
        showToast("No account found with that email.");
        return false;
    }
    users[userIndex].pass = newPass;
    localStorage.setItem('kicks-users', JSON.stringify(users));
    showToast("Password updated! You can now log in.");
    return true;
}

function logout() {
    currentUser = null;
    localStorage.removeItem('kicks-user');
    window.location.replace('login.html');
}

// --- 4. CART & ORDER LOGIC ---
function saveCart() {
    localStorage.setItem('kicks-cart', JSON.stringify(cart));
    updateCartCount();
}

function addToCart(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;

    const sizeSelect = document.getElementById('size-select');
    const selectedSize = sizeSelect ? sizeSelect.value : null;

    if (sizeSelect && !selectedSize) {
        showToast("Please select a size first!");
        sizeSelect.style.border = "2px solid red";
        return;
    }

    const cartItem = cart.find(item => item.id === id && item.size === selectedSize);
    if (cartItem) {
        cartItem.qty += 1;
    } else {
        cart.push({ ...product, size: selectedSize, qty: 1 });
    }

    saveCart();
    showToast(`Added ${product.name} (Size ${selectedSize}) to cart`);
    if (sizeSelect) sizeSelect.style.border = "1px solid #ddd";
}

function removeFromCart(id, size) {
    cart = cart.filter(item => !(item.id === id && String(item.size) === String(size)));
    saveCart();
    renderCart();
}

function updateQuantity(id, size, change) {
    const item = cart.find(item => item.id === id && String(item.size) === String(size));
    if (item) {
        item.qty += change;
        if (item.qty <= 0) {
            removeFromCart(id, size);
        } else {
            saveCart();
            renderCart();
        }
    }
}

function placeOrder(shippingDetails) {
    if (!currentUser) {
        showToast("Please login to place an order");
        setTimeout(() => window.location.href = 'login.html', 1500);
        return;
    }

    if (cart.length === 0) {
        showToast("Your cart is empty!");
        return;
    }

    const newOrder = {
        id: Date.now(),
        userEmail: currentUser.email,
        date: new Date().toLocaleDateString(),
        status: "Preparing Shipment",
        total: cart.reduce((sum, item) => sum + (item.price * item.qty), 0),
        items: [...cart],
        shipping: shippingDetails
    };

    orders.push(newOrder);
    localStorage.setItem('kicks-orders', JSON.stringify(orders));
    cart = [];
    saveCart();
    window.location.href = 'orders.html';
}

// --- 5. FILTERING & SEARCH LOGIC ---
function setCategory(category) {
    // If not on products.html, redirect there with the category query param
    if (!document.getElementById('product-grid')) {
        window.location.href = `products.html?category=${encodeURIComponent(category)}`;
        return;
    }

    currentCategory = category;
    const brandDropdown = document.getElementById('brand-filter');
    if (brandDropdown) brandDropdown.value = 'all';

    const titleEl = document.querySelector('.page-title');
    if (titleEl) {
        titleEl.textContent = category === 'all' ? 'Shop All Sneakers' : `Shop ${category}'s Sneakers`;
    }

    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.textContent.trim().toLowerCase() === category.toLowerCase()) {
            link.classList.add('active');
        }
    });

    applyFilters();
}

function applyFilters() {
    const brandDropdown = document.getElementById('brand-filter');
    const selectedBrand = brandDropdown ? brandDropdown.value : 'all';

    const filtered = products.filter(p => {
        const matchesBrand = (selectedBrand === "all" || p.brand === selectedBrand);
        const matchesCategory = (currentCategory === "all" || p.category === currentCategory);
        return matchesBrand && matchesCategory;
    });

    renderProductGrid(filtered);
}

// --- 6. UI RENDERING FUNCTIONS ---
function showToast(message) {
    const toast = document.getElementById('toast');
    if (toast) {
        toast.textContent = message;
        toast.className = "show";
        setTimeout(() => { toast.className = ""; }, 3000);
    }
}

function updateCartCount() {
    const count = cart.reduce((total, item) => total + item.qty, 0);
    document.querySelectorAll('.cart-count').forEach(el => el.textContent = `(${count})`);
}

function updateAuthUI() {
    const authLink = document.getElementById('auth-link');
    if (authLink && currentUser) {
        authLink.textContent = "My Orders";
        authLink.href = "orders.html";

        // Add a Log Out link right next to My Orders if not already there
        if (!document.getElementById('nav-logout')) {
            const logoutLink = document.createElement('a');
            logoutLink.id = 'nav-logout';
            logoutLink.href = '#';
            logoutLink.textContent = `Log Out (${currentUser.name.split(' ')[0]})`;
            logoutLink.style.color = 'var(--gold)';
            logoutLink.onclick = (e) => {
                e.preventDefault();
                logout();
            };
            authLink.parentNode.appendChild(logoutLink);
        }
    }
}

function renderProductGrid(itemsToDisplay) {
    const grid = document.getElementById('product-grid');
    if (!grid) return;

    const resultsCount = document.getElementById('results-count');
    if (resultsCount) {
        resultsCount.textContent = `Showing ${itemsToDisplay.length} product${itemsToDisplay.length === 1 ? '' : 's'}`;
    }

    if (itemsToDisplay.length === 0) {
        grid.innerHTML = "<p>No sneakers found matching your filters.</p>";
        return;
    }

    grid.innerHTML = itemsToDisplay.map(product => `
        <div class="product-card">
            <img src="${product.image}" alt="${product.name}" onerror="handleImgError(this)">
            <h3>${product.name}</h3>
            <p>${product.brand} - ${product.category}</p>
            <p>$${product.price}</p>
            <a href="product.html?id=${product.id}" class="btn">View Details</a>
        </div>
    `).join('');
}

function renderCart() {
    const container = document.getElementById('cart-items');
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = "<p>Your cart is empty.</p>";
        document.getElementById('cart-total').textContent = "0.00";
        return;
    }

    container.innerHTML = cart.map(item => `
        <div class="cart-item" style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid #eee; padding:1rem 0; gap:1rem;">
            <img src="${item.image}" alt="${item.name}" onerror="handleImgError(this)" style="width:80px; height:80px; object-fit:cover; border-radius:6px;">
            <div class="cart-info" style="flex:1;">
                <h3>${item.name}</h3>
                <p>Size: <strong>${item.size}</strong></p>
                <p>$${item.price} x ${item.qty} = <strong>$${(item.price * item.qty).toFixed(2)}</strong></p>
            </div>
            <div class="cart-controls" style="display:flex; align-items:center; gap:8px;">
                <button class="btn btn-outline" onclick="updateQuantity(${item.id}, '${item.size}', -1)">-</button>
                <span>${item.qty}</span>
                <button class="btn btn-outline" onclick="updateQuantity(${item.id}, '${item.size}', 1)">+</button>
                <button class="btn" style="color:red;" onclick="removeFromCart(${item.id}, '${item.size}')">Remove</button>
            </div>
        </div>
    `).join('');

    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    document.getElementById('cart-total').textContent = total.toFixed(2);
}

// --- 7. INITIALIZATION & EVENT LISTENERS ---
document.addEventListener('DOMContentLoaded', () => {
    updateCartCount();
    updateAuthUI();

    const params = new URLSearchParams(window.location.search);

    // 1. Product Grid Page
    if (document.getElementById('product-grid')) {
        const urlCategory = params.get('category');
        if (urlCategory) {
            setCategory(urlCategory);
        } else {
            setCategory('all');
        }
    }

    // 2. Product Detail Page
    const detailContainer = document.getElementById('product-detail');
    if (detailContainer) {
        const id = parseInt(params.get('id'));
        const product = products.find(p => p.id === id);
        if (product) {
            const imgEl = document.getElementById('detail-img');
            imgEl.onerror = () => handleImgError(imgEl);
            imgEl.src = product.image;
            document.getElementById('detail-name').textContent = product.name;
            document.getElementById('detail-price').textContent = `$${product.price}`;
            document.getElementById('detail-desc').textContent = product.desc;
            document.getElementById('add-btn').onclick = () => addToCart(product.id);
        }
    }

    // 3. Checkout Page
    const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
        const itemsList = document.getElementById('checkout-items-list');
        if (itemsList) {
            itemsList.innerHTML = cart.length
                ? cart.map(item => `
                    <div style="display:flex; justify-content:space-between; margin-bottom:0.5rem;">
                        <span>${item.name} (Size ${item.size}) x${item.qty}</span>
                        <span>$${(item.price * item.qty).toFixed(2)}</span>
                    </div>
                `).join('')
                : "<p>No items in cart.</p>";
        }

        const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
        document.getElementById('checkout-total').textContent = `$${total.toFixed(2)}`;

        // Pre-fill user details if logged in
        if (currentUser) {
            const nameInput = document.getElementById('name');
            const emailInput = document.getElementById('email');
            if (nameInput && !nameInput.value) nameInput.value = currentUser.name;
            if (emailInput && !emailInput.value) emailInput.value = currentUser.email;
        }

        checkoutForm.addEventListener('submit', (e) => {
            e.preventDefault();
            placeOrder({
                name: document.getElementById('name').value,
                email: document.getElementById('email').value,
                address: document.getElementById('address').value
            });
        });
    }

    // 4. Cart Page
    if (document.getElementById('cart-items')) renderCart();

    // 5. Auth Forms (Login, Sign Up, Password Reset)
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            login(
                document.getElementById('login-email').value.trim(),
                document.getElementById('login-pass').value
            );
        });
    }

    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
        signupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            register(
                document.getElementById('signup-name').value.trim(),
                document.getElementById('signup-email').value.trim(),
                document.getElementById('signup-pass').value
            );
        });
    }

    const resetForm = document.getElementById('reset-form');
    if (resetForm) {
        resetForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const success = resetPassword(
                document.getElementById('reset-email').value.trim(),
                document.getElementById('reset-pass').value
            );
            if (success && typeof switchAuth === 'function') {
                switchAuth('login');
            }
        });
    }

    // 6. Orders Page
    const ordersList = document.getElementById('orders-list');
    if (ordersList && currentUser) {
        const myOrders = orders.filter(o => o.userEmail === currentUser.email).reverse();
        ordersList.innerHTML = myOrders.length ? myOrders.map(order => `
            <div class="order-card">
                <div class="order-header">
                    <div><strong>Order #${order.id}</strong><br>${order.date}</div>
                    <div style="text-align:right;">
                        <div class="order-status">${order.status}</div>
                        <strong>$${order.total.toFixed(2)}</strong>
                    </div>
                </div>
                <div class="order-items">
                    ${order.items.map(item => `<img src="${item.image}" onerror="handleImgError(this)" title="${item.name} (Size ${item.size}) x${item.qty}">`).join('')}
                </div>
            </div>
        `).join('') : "<p>No orders found.</p>";
    } else if (ordersList && !currentUser) {
        window.location.href = 'login.html';
    }
});